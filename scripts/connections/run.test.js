// scripts/connections/run.test.js
//
// Connections, first build: the run. A real run is refused without the founder's go before a key is read; a dry run goes
// through all 85 pairs the list looks up and all 28 places with no request sent; a pair whose answer a check refuses is
// asked once more and never a third time; a whole run ends by itself when the first ten lookups give too few rows; the
// cap ends a run before the send that does not fit; the price vendor's text and the market values stay in the run's own
// place files; no key's value reaches a line or a page.

import { afterAll, afterEach, beforeAll, describe, it, expect, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MODEL_PRICES, runTurn } from '../../api/_utils/sharedResearch/modelTurn.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { evenShown } from './checks.mjs';
import {
  DRY_KINDS, DRY_SECOND_TRIES, MADE_UP_EXTRACT, MADE_UP_FACT, MADE_UP_NOWHERE_FACT, MADE_UP_OTHER_FACT, MADE_UP_QUOTE, MADE_UP_SOURCE, dryKindOf, madeUpAnswerOf,
  madeUpCompanyAnswerOf, madeUpModel, madeUpSearch, madeUpVendor,
} from './fakes.mjs';
import { BIG_MAX, FIRST_LOOKUPS, LIST_FILE, SMALLER_MAX, companiesOf, lookUpsOf, pairsOf, readList, runOrderOf, sideOf } from './list.mjs';
import { CAP_USD, SEARCH_LARGEST_USD, largestModelUsdOf } from './money.mjs';
import { CONNECTION_SCHEMA, CONNECTION_SYSTEM, SECOND_TRY_MARK, searchBodyOf, secondTryOf } from './prompts.mjs';
import { linkKeyOf, loadRunOver } from './record.mjs';
import { KEY_NAMES, LEDGER_FILE, LOCK_FILE, VENDOR_ADDRESS_WORDS, takeRunLock } from './runtime.mjs';
import {
  FIRST_PASS_MIN, MODEL_TIMEOUT_MS, PARTS, TRIAL_RUNS, askedOf, capLineOf, capOf, centralDayOf, clientSettingsOf, extraOf, main, partsFor, refusedFromOf, runConnections,
  vendorFactsOf, vendorReadOf,
} from './run.mjs';

// The rows that run a whole dry run take about a second alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const list = readList();
const { places, names } = list;
const placeOf = (id) => places.find((p) => p.id === id);
// the pairs a whole run looks up, in its order: the 14 that live after run 1b are not among them
const order = runOrderOf(lookUpsOf(pairsOf(places)));
const LIVING_PAIR = 'chip-factories__chips';
// noon in US Central on 30 Dec 2026
const NOW = Date.UTC(2026, 11, 30, 18, 0, 0);
const TODAY = '2026-12-30';

const made = [];
const tempParent = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'cn-run-test-')); made.push(d); return d; };
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

// no request may leave the process in any row of this file: the process's own fetch is a spy that answers nothing
const fetchSpy = vi.fn(async () => { throw new Error('a request reached the process\'s own fetch'); });
beforeAll(() => { vi.stubGlobal('fetch', fetchSpy); });
afterAll(() => { vi.unstubAllGlobals(); });
afterEach(() => { expect(fetchSpy).not.toHaveBeenCalled(); });

/** One dry run in a folder of its own. */
async function dryRun(opts = {}) {
  const lines = [];
  const parent = opts.parent ?? tempParent();
  const out = await runConnections({ runTurn, prices: MODEL_PRICES, list, now: () => NOW }, { mode: 'dry', parent, name: 'dry-1', log: (line) => lines.push(line), ...opts });
  return { out, lines, parent };
}

/** Every file under a run's folder, by its path from there, with its text. */
function filesOf(dir, under = '') {
  return readdirSync(path.join(dir, under), { withFileTypes: true }).flatMap((entry) => {
    const rel = under ? `${under}/${entry.name}` : entry.name;
    return entry.isDirectory() ? filesOf(dir, rel) : [{ rel, text: readFileSync(path.join(dir, rel), 'utf8') }];
  });
}

const answerOf = (json, usage = { input_tokens: 0, output_tokens: 0 }) => ({ content: [{ type: 'text', text: JSON.stringify(json) }], usage, stop_reason: 'end_turn' });
const NO = Object.freeze({ shown: false, item: null, quote: null, fact: null, source: null });
/** A good made-up answer, and one that a check refuses on every try (a name the page does not hold). */
const GOOD = madeUpAnswerOf(5);
const NEVER_GOOD = Object.freeze({ ...GOOD, fact: MADE_UP_NOWHERE_FACT });
const isSecondTry = (body) => String(body.messages[0].content).split('\n').includes(SECOND_TRY_MARK);
const isCompaniesTurn = (body) => Boolean(body?.output_config?.format?.schema?.properties?.companies);
const pairAsked = (body) => {
  const user = String(body.messages[0].content);
  const first = /^First area: .* \(called "(.+)"\)$/m.exec(user)[1];
  const second = /^Second area: .* \(called "(.+)"\)$/m.exec(user)[1];
  return order.find((p) => placeOf(p.first).name === first && placeOf(p.second).name === second);
};
/** A made-up model that gives a good answer to its first `passes` pairs and the model's own no to the rest. */
const modelPassing = (passes) => {
  const base = madeUpModel({ places });
  let asked = 0;
  return async (body) => {
    if (isCompaniesTurn(body)) return base(body);
    asked += 1;
    return answerOf(asked <= passes ? GOOD : NO);
  };
};

describe('the run\'s settings', () => {
  it('a run with nothing set is a dry run of both parts, under the build\'s own cap', () => {
    expect(askedOf({})).toEqual({ mode: 'dry', capUsd: 6, name: undefined, founderSaidGo: false, parts: 'both', pairIds: null, placeIds: null, refusedFrom: null, extraFile: null });
    expect(PARTS).toEqual(['pairs', 'places', 'both']);
  });

  it('a real run without the founder\'s go is refused, and only the exact word counts', () => {
    expect(() => askedOf({ CN_MODE: 'real' })).toThrow(/a real run needs the founder's own typed "go"/);
    for (const word of ['YES', 'Yes', 'true', '1', 'go', ' yes', 'yes ', 'y', '']) expect(() => askedOf({ CN_MODE: 'real', CN_FOUNDER_SAID_GO: word })).toThrow(/founder's own typed "go"/);
    expect(askedOf({ CN_MODE: 'real', CN_FOUNDER_SAID_GO: 'yes', CN_OUT: 'run-9', CN_REFUSED_FROM: 'none' })).toMatchObject({ mode: 'real', founderSaidGo: true, name: 'run-9' });
    // the go is asked for before any other setting of a real run is read: without it, that is the refusal
    expect(() => askedOf({ CN_MODE: 'real', CN_OUT: 'run-9', CN_REFUSED_FROM: 'run-1' })).toThrow(/founder's own typed "go"/);
    // the go does nothing to a dry run
    expect(askedOf({ CN_FOUNDER_SAID_GO: 'yes' })).toMatchObject({ mode: 'dry', founderSaidGo: false });
    expect(() => askedOf({ CN_MODE: 'live' })).toThrow(/CN_MODE must be dry or real/);
  });

  it('the cap may be lowered and never raised', () => {
    expect(capOf(undefined)).toBe(CAP_USD);
    expect(capOf('')).toBe(CAP_USD);
    expect(capOf('2.5')).toBe(2.5);
    expect(capOf('6')).toBe(6);
    for (const more of ['6.01', '60', 7]) expect(() => capOf(more)).toThrow(/never raised above \$6/);
    for (const none of ['0', '-1', 'six', 'NaN']) expect(() => capOf(none)).toThrow(/a dollar figure above 0/);
    expect(() => askedOf({ CN_CAP_USD: '9' })).toThrow(/never raised/);
    expect(capLineOf(6, 'dry')).toMatch(/^connections run: THE CAP is \$6\.00, over every real run of this build together\. A dry run: no request leaves this machine/);
    expect(capLineOf(2.5, 'real')).toMatch(/THE CAP is \$2\.50.* A real run: before every send/);
  });

  it('reads the parts and the ids for a run for the gaps', () => {
    expect(askedOf({ CN_PARTS: 'both', CN_PAIRS: 'chips__memory, water__cooling', CN_PLACES: 'water', CN_EXTRA: 'extra.json' })).toMatchObject({
      parts: 'both', pairIds: ['chips__memory', 'water__cooling'], placeIds: ['water'], extraFile: 'extra.json',
    });
    expect(() => askedOf({ CN_PARTS: 'all' })).toThrow(/CN_PARTS must be pairs, places or both/);
    expect(() => askedOf({ CN_PAIRS: 'a__b,a__b' })).toThrow(/CN_PAIRS names at least one id, each once/);
    expect(() => askedOf({ CN_PLACES: ' , ' })).toThrow(/CN_PLACES names at least one id/);
  });

  it('PLANTED: CN_WORDING is no setting any more: a run that sets it is refused, whatever it says', () => {
    for (const wording of ['1', '2', '3', 'other']) expect(() => askedOf({ CN_WORDING: wording }), wording).toThrow(/CN_WORDING is no setting any more: each pair's question for the search is the list's own/);
    expect(askedOf({ CN_WORDING: '' })).toMatchObject({ mode: 'dry' });
    expect(Object.hasOwn(askedOf({}), 'wording')).toBe(false);
  });

  it('PLANTED: CN_REFUSED_FROM names the earlier runs whose refused links are left out, by their folders\' names; the trial folder run-1 is never read', () => {
    expect(TRIAL_RUNS).toEqual(['run-1']);
    expect(refusedFromOf(undefined)).toBe(null);
    expect(refusedFromOf('')).toBe(null);
    expect(refusedFromOf('none')).toEqual([]);
    expect(refusedFromOf('run-1b')).toEqual(['run-1b']);
    expect(refusedFromOf(' run-1b , run-2 ')).toEqual(['run-1b', 'run-2']);
    expect(askedOf({ CN_REFUSED_FROM: 'run-1b' })).toMatchObject({ refusedFrom: ['run-1b'] });
    for (const trial of ['run-1', 'run-1b,run-1', 'run-1 , run-1b']) expect(() => refusedFromOf(trial), trial).toThrow(/the folder run-1 is the trial run's and is never read/);
    // however it is spelt (the one reader's look of 31 Dec 2026, LA-2): Windows opens each of these as the folder run-1
    for (const spelt of ['Run-1', 'RUN-1', 'run-1.', 'rUn-1', 'run-1b,RUN-1.']) expect(() => refusedFromOf(spelt), spelt).toThrow(/is the trial run's and is never read/);
    // the control: a run whose name only begins so is no trial run
    expect(refusedFromOf('Run-1b,run-10,run-1-b')).toEqual(['Run-1b', 'run-10', 'run-1-b']);
    expect(() => askedOf({ CN_REFUSED_FROM: 'run-1' })).toThrow(/the folder run-1 is the trial run's and is never read/);
    for (const noName of ['../run-1b', 'a/b', 'C:\\runs\\run-1b', '/run-1b', 'run 1b', '.', '..', 'run-1b/..', '-x']) expect(() => refusedFromOf(noName), noName).toThrow(/by their own names, never by a path/);
    expect(() => refusedFromOf('run-1b,run-1b')).toThrow(/names at least one id, each once/);
    // a real run that looks up pairs must say it, one way or the other; a real run of places alone need not
    const real = { CN_MODE: 'real', CN_FOUNDER_SAID_GO: 'yes', CN_OUT: 'run-9' };
    expect(() => askedOf(real)).toThrow(/a real run that looks up pairs says CN_REFUSED_FROM/);
    expect(() => askedOf({ ...real, CN_PAIRS: 'chips__memory' })).toThrow(/a real run that looks up pairs says CN_REFUSED_FROM/);
    expect(askedOf({ ...real, CN_REFUSED_FROM: 'run-1b' })).toMatchObject({ mode: 'real', refusedFrom: ['run-1b'] });
    expect(askedOf({ ...real, CN_REFUSED_FROM: 'none' })).toMatchObject({ mode: 'real', refusedFrom: [] });
    expect(askedOf({ ...real, CN_PLACES: 'water' })).toMatchObject({ mode: 'real', parts: 'places', refusedFrom: null });
  });

  it('the run\'s day is the day in US Central time', () => {
    expect(centralDayOf(Date.UTC(2027, 0, 1, 5, 59, 0))).toBe('2026-12-31');
    expect(centralDayOf(Date.UTC(2027, 0, 1, 6, 0, 0))).toBe('2027-01-01');
    expect(centralDayOf(Date.UTC(2027, 6, 1, 4, 59, 0))).toBe('2027-06-30'); // summer time: five hours
    expect(centralDayOf(NOW)).toBe(TODAY);
  });
});

describe('a real run and the founder\'s go', () => {
  it('without the go the command stops before the env file is read, before a line is printed and before anything is made', async () => {
    const readEnvFile = vi.fn(() => 'CLAUDE_API_KEY=never-read');
    const log = vi.fn();
    const parent = tempParent();
    await expect(main({ CN_MODE: 'real', CN_OUT: 'run-1' }, log, { readEnvFile, parent })).rejects.toThrow(/a real run needs the founder's own typed "go"/);
    expect(readEnvFile).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(readdirSync(parent)).toEqual([]);
  });

  it('PLANTED: with the go and a key missing it prints "present" or "missing" by name, never a value, and sends nothing', async () => {
    const values = { CLAUDE_API_KEY: 'planted-model-key-0123456789', EODHD_API_KEY: 'planted.vendor.key.42' };
    const readEnvFile = vi.fn(() => `CLAUDE_API_KEY=${values.CLAUDE_API_KEY}\nEODHD_API_KEY=${values.EODHD_API_KEY}\nEXA_API_KEY=\n`);
    const lines = [];
    const parent = tempParent();
    const env = { CN_MODE: 'real', CN_FOUNDER_SAID_GO: 'yes', CN_OUT: 'run-9', CN_REFUSED_FROM: 'none' };
    await expect(main(env, (line) => lines.push(line), { readEnvFile, parent })).rejects.toThrow(/a key is missing, so nothing was sent/);
    expect(readEnvFile).toHaveBeenCalledTimes(1);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('connections run: keys: CLAUDE_API_KEY present, EXA_API_KEY missing, EODHD_API_KEY present');
    for (const value of Object.values(values)) expect(lines.join('\n')).not.toContain(value);
    expect(readdirSync(parent)).toEqual([]);
    for (const name of KEY_NAMES) expect(Object.hasOwn(process.env, name) ? process.env[name] : undefined).not.toBe(values[name] ?? 'never');
  });

  it('the run itself refuses a real run that does not carry the go, whoever calls it', async () => {
    const queryExa = vi.fn();
    const modelCreate = vi.fn();
    const vendorRead = vi.fn();
    const parent = tempParent();
    const deps = { runTurn, prices: MODEL_PRICES, list, queryExa, modelCreate, vendorRead, now: () => NOW };
    for (const founderSaidGo of [undefined, false, 'yes', 1]) {
      await expect(runConnections(deps, { mode: 'real', parent, name: 'run-1', founderSaidGo, log: () => {} })).rejects.toThrow(/a real run needs the founder's own typed "go"/);
    }
    // and with the go, a real run is made only under the one runs' folder, so the cap counts every real run
    await expect(runConnections(deps, { mode: 'real', parent, name: 'run-1', founderSaidGo: true, log: () => {} })).rejects.toThrow(/under the one runs' folder/);
    for (const spy of [queryExa, modelCreate, vendorRead]) expect(spy).not.toHaveBeenCalled();
    expect(readdirSync(parent)).toEqual([]);
  });

  it('refuses a mode, a cap or a part it does not know, a pair the list does not look up, and a run of nothing', async () => {
    const deps = { runTurn, prices: MODEL_PRICES, list, now: () => NOW };
    const parent = tempParent();
    await expect(runConnections(deps, { mode: 'live', parent, name: 'x' })).rejects.toThrow(/the mode must be dry or real/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', capUsd: 7 })).rejects.toThrow(/never raised/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', parts: 'none' })).rejects.toThrow(/the parts must be/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', pairIds: ['no__such'] })).rejects.toThrow(/no pair no__such/);
    // PLANTED: a pair that lives after run 1b has no question, and is not looked up again, by name either; nor is one the list left out
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', pairIds: [LIVING_PAIR] })).rejects.toThrow(/the list has no question for chip-factories__chips: a pair that lives after an earlier run is not looked up again/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', pairIds: [order[0].id, LIVING_PAIR, 'power-plants__nuclear-fuel'] })).rejects.toThrow(/no question for chip-factories__chips, power-plants__nuclear-fuel/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', pairIds: [list.leftOut[0]] })).rejects.toThrow(/no pair chips__power-plants/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', placeIds: ['nowhere'] })).rejects.toThrow(/no place nowhere/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: '../x' })).rejects.toThrow(/CN_OUT must name the run's folder/);
    expect(readdirSync(parent)).toEqual([]);
  });
});

describe('a dry run, whole', () => {
  let run;
  beforeAll(async () => { run = await dryRun(); }, 60_000);

  it('goes through all 85 pairs the list looks up and all 28 places, and no request is sent', () => {
    const { out } = run;
    expect(out.ended).toBe('to_the_end');
    expect(out.halt).toBe(null);
    expect(out.pairRecords).toHaveLength(85);
    // none of the 14 pairs that live after run 1b, and none the list left out
    expect(out.pairRecords.filter((r) => !pairsOf(places).find((p) => p.id === r.id)?.ask)).toEqual([]);
    expect(out.placeRecords).toHaveLength(28);
    expect(out.pairRecords.map((r) => r.id)).toEqual(order.map((p) => p.id));
    expect(out.placeRecords.map((r) => r.id)).toEqual(places.map((p) => p.id));
    expect(out.guard).toEqual({ allowed: 0, refused: [], hosts: {} });
    expect(out.summary.pairs.notRun).toEqual([]);
    expect(out.summary.places.notRun).toEqual([]);
  });

  it('spends nothing, and counts every made-up search, model turn and read', () => {
    const { out } = run;
    const companies = places.reduce((n, p) => n + p.smaller.length + p.big.length, 0);
    expect(companies).toBe(152);
    const placesAsked = out.placeRecords.filter((p) => p.turn !== null).length;
    // a model turn for each pair, one more for each pair a check refused at first, and one for each place
    const secondTries = order.filter((_, i) => Object.hasOwn(DRY_SECOND_TRIES, dryKindOf(i))).length;
    expect(secondTries).toBe(36);
    expect(out.ledger).toMatchObject({ capUsd: 6, spentBeforeMicros: 0, spentMicros: 0, reservedMicros: 0, searches: 85, calls: 85 + secondTries + placesAsked, vendorReads: companies, notSent: [] });
    expect(placesAsked).toBe(28);
  });

  it('gives each pair the outcome its made-up answer must have, after its second try where a check refused the first', () => {
    const FIRST_FAILS = { quote_changed: ['quote_not_in_source'], fact_will: ['fact_word:will'], name_nowhere: ['fact_name_not_in_source:Nowhere'], fact_long: ['fact_too_long'] };
    const expected = order.map((_, i) => {
      const kind = dryKindOf(i);
      return kind === 'no' ? 'not_shown' : DRY_SECOND_TRIES[kind] ?? 'row';
    });
    expect(run.out.pairRecords.map((r) => r.outcome)).toEqual(expected);
    run.out.pairRecords.forEach((record, i) => {
      const kind = dryKindOf(i);
      if (Object.hasOwn(DRY_SECOND_TRIES, kind)) {
        expect(record.tries.map((t) => t.outcome), record.id).toEqual(['refused', DRY_SECOND_TRIES[kind]]);
        expect(record.tries[0].fails, record.id).toEqual(FIRST_FAILS[kind]);
        // refused again: for the same reason; passed, or the model's own no: no reason is left
        expect(record.tries[1].fails, record.id).toEqual(kind === 'name_nowhere' ? FIRST_FAILS[kind] : []);
      } else {
        expect(record.tries.map((t) => t.outcome), record.id).toEqual([kind === 'no' ? 'not_shown' : 'row']);
        expect(record.fails, record.id).toEqual([]);
      }
      // the pair ends as its last try ended
      expect([record.outcome, record.fails, record.answer], record.id).toEqual([record.tries.at(-1).outcome, record.tries.at(-1).fails, record.tries.at(-1).answer]);
    });
    expect(DRY_KINDS).toEqual(['no', 'quote_changed', 'fact_will', 'name_nowhere', 'fact_long', 'good', 'good', 'good', 'good', 'good_other_extract']);
    expect(expected.filter((o) => o === 'row')).toHaveLength(58);
    expect(run.out.summary.secondTries).toEqual({
      asked: 36, passed: 18, saidNo: 9, refusedAgain: 9, notSentOrFailed: 0, notAsked: [],
      firstFails: { quote_not_in_source: 9, fact_word: 9, fact_name_not_in_source: 9, fact_too_long: 9 },
    });
  });

  it('PLANTED: a row whose fact names something that stands in the page\'s second extract alone lives', () => {
    const records = run.out.pairRecords.filter((_, i) => dryKindOf(i) === 'good_other_extract');
    expect(records).toHaveLength(8);
    for (const record of records) {
      expect(record.outcome, record.id).toBe('row');
      expect(record.row.fact).toBe(MADE_UP_OTHER_FACT);
      // the control: the name stands in the second extract, and neither in the quote nor in the title
      const shown = record.results.find((r) => r.n === record.row.item);
      expect(shown.extracts[1]).toContain('plant');
      expect(`${record.row.quote} ${record.row.title}`.toLowerCase()).not.toContain('plant');
    }
  });

  it('starts with ten pairs from different places, and goes on because five of them gave a row', () => {
    const first = order.slice(0, FIRST_LOOKUPS);
    expect(new Set(first.flatMap((p) => [p.first, p.second])).size).toBe(2 * FIRST_LOOKUPS);
    expect(run.out.summary.pairs.firstLookups).toEqual({ of: 10, passed: run.out.pairRecords.slice(0, 10).filter((r) => r.outcome === 'row').length, needed: FIRST_PASS_MIN });
    expect(run.out.summary.pairs.firstLookups.passed).toBeGreaterThanOrEqual(FIRST_PASS_MIN);
  });

  it('keeps a living row whole: the sentence, the fact, the quote, the source, the page\'s day and its link', () => {
    const record = run.out.pairRecords.find((r, i) => r.outcome === 'row' && dryKindOf(i) === 'good');
    const pair = order.find((p) => p.id === record.id);
    // the sentence and who uses whom are the list's, set beside the model's answer by code; the model wrote neither
    expect(record.row).toMatchObject({
      first: pair.first, second: pair.second, buys: pair.uses, say: evenShown(pair.say), fact: MADE_UP_FACT, quote: MADE_UP_QUOTE, source: MADE_UP_SOURCE,
      day: '2026-04-30', item: 1, where: 'extract', extract: 0,
    });
    expect([record.say, record.uses, record.query]).toEqual([pair.say, pair.uses, pair.ask]);
    expect(Object.keys(record.answer)).toEqual(['shown', 'item', 'quote', 'fact', 'source']);
    expect(record.row.url).toMatch(/^https:\/\/made-up-times\.example\/deals\/[0-9a-f]{8}$/);
    expect(record.maps.map((m) => `${m.place}.${m.group} > ${m.to}`)).toEqual(pair.rows.map((r) => `${r.place}.${r.group} > ${r.to}`));
    expect(record.maps.some((m) => m.fits)).toBe(true);
    expect(record.results.map((r) => r.host)).toEqual(['made-up-times.example', 'sample-daily.example']);
  });

  it('PLANTED: a result with no day never reaches the model, nor an old one, nor one from a tip page, a forum, a social site or a video site', () => {
    for (const record of run.out.pairRecords) {
      expect(record.returned).toBe(8);
      expect(record.results).toHaveLength(2);
      expect(record.dropped).toEqual([
        { host: 'no-day.example', why: 'no_day' },
        { host: 'old-page.example', why: 'too_old' },
        { host: 'reddit.com', why: 'site_forum' },
        { host: 'youtube.com', why: 'site_video' },
        { host: 'fool.com', why: 'site_stock_tip' },
        { host: 'x.com', why: 'site_social' },
      ]);
    }
    expect(run.out.summary.results).toEqual({ returned: 680, shown: 170, dropped: { no_day: 85, too_old: 85, site_forum: 85, site_video: 85, site_stock_tip: 85, site_social: 85 } });
    expect(run.out.summary.leftOutLinks).toEqual({ pairs: 0, links: 0 });
  });

  it('PLANTED: asks the search each pair\'s own question, as the list writes it', () => {
    for (const record of run.out.pairRecords) expect(record.query, record.id).toBe(order.find((p) => p.id === record.id).ask);
    expect(new Set(run.out.pairRecords.map((r) => r.query)).size).toBe(85);
  });

  it('leaves each company in or out as its made-up description and answer say, and orders the ones left by market value', async () => {
    const vendor = madeUpVendor();
    for (const record of run.out.placeRecords) {
      const place = placeOf(record.id);
      const expected = [];
      for (const c of companiesOf(place, names)) {
        const facts = vendorFactsOf(await vendor(c.symbol));
        const answer = madeUpCompanyAnswerOf(c.symbol);
        const why = facts.description === null ? 'no_description' : facts.value === null ? 'no_market_value' : !answer.belongs ? 'not_belonging' : answer.words.includes('another run') ? 'refused' : null;
        expected.push([c.symbol, why === null ? 'belongs' : 'left_out', why]);
      }
      expect(record.companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual(expected);
      const left = record.companies.filter((c) => c.outcome === 'belongs');
      const valueOf = (symbol) => left.find((c) => c.symbol === symbol).value;
      const { smaller, big, spare, tooBig, moved } = record.order;
      expect([...smaller, ...big, ...spare, ...tooBig].sort()).toEqual(left.map((c) => c.symbol).sort());
      expect(smaller.length).toBeLessThanOrEqual(SMALLER_MAX);
      expect(big.length).toBeLessThanOrEqual(BIG_MAX);
      expect(smaller.map(valueOf)).toEqual([...smaller.map(valueOf)].sort((a, b) => a - b)); // the smallest first
      expect(big.map(valueOf)).toEqual([...big.map(valueOf)].sort((a, b) => b - a)); // the biggest first
      // each on the side the list has it on; no company changes sides
      for (const s of [...smaller, ...tooBig]) expect(sideOf(place, s), `${record.id} ${s}`).toBe('smaller');
      for (const b of big) expect(sideOf(place, b), `${record.id} ${b}`).toBe('big');
      expect(moved).toEqual([]);
      // a smaller one is never bigger than a big one of the file; one that is, is named as too big
      for (const s of smaller) for (const b of big) expect(valueOf(s)).toBeLessThanOrEqual(valueOf(b));
      for (const s of tooBig) expect(valueOf(s)).toBeGreaterThan(Math.min(...big.map(valueOf)));
      // each company that is left has the list's own line
      for (const c of left) expect(c.does, `${record.id} ${c.symbol}`).toBe(evenShown(place.does[c.symbol]));
    }
    // the made-up vendor gives a few smaller companies a value above the big ones': the dry run walks "too big" too
    expect(run.out.summary.places.tooBig.length).toBeGreaterThan(0);
    expect(run.out.summary.places.moved).toEqual([]);
    expect(run.out.summary.places.companies.read).toBe(152);
    expect(run.out.summary.places.companies.left).toBe(run.out.placeRecords.flatMap((p) => p.companies).filter((c) => c.outcome === 'belongs').length);
  });

  it('leaves these pages in its folder and no other: one a pair, one a place, the ledger, the summary and the counts', () => {
    const files = filesOf(run.out.dir).map((f) => f.rel).sort();
    expect(files).toEqual([
      'counts.md', LEDGER_FILE,
      ...order.map((p) => `pairs/${p.id}.json`),
      ...places.map((p) => `places/${p.id}.json`),
      'summary.json',
    ].sort());
    expect(JSON.parse(readFileSync(path.join(run.out.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'dry', name: 'dry-1', spentMicros: 0, spentUsd: 0, searches: 85 });
    expect(readFileSync(path.join(run.out.dir, 'counts.md'), 'utf8')).toBe(run.out.counts);
    expect(existsSync(path.join(run.parent, LOCK_FILE))).toBe(false); // the run gave the runs' folder back when it ended
  });

  it('keeps the price vendor\'s text and the market values in the place pages alone: in no other page and in no printed line', () => {
    const files = filesOf(run.out.dir);
    const placeFiles = files.filter((f) => f.rel.startsWith('places/'));
    const others = [...files.filter((f) => !f.rel.startsWith('places/')).map((f) => f.text), ...run.lines, run.out.counts, JSON.stringify(run.out.summary)];
    const vendorWords = 'made-up company for the dry run';
    const values = [...new Set(run.out.placeRecords.flatMap((p) => p.companies).map((c) => c.value).filter((v) => v !== null).map(String))];
    expect(values.length).toBeGreaterThan(50);
    // the control: the place pages do hold them
    expect(placeFiles.every((f) => f.text.includes(vendorWords))).toBe(true);
    expect(values.every((v) => placeFiles.some((f) => f.text.includes(v)))).toBe(true);
    for (const text of others) {
      expect(text).not.toContain(vendorWords);
      for (const v of values) expect(text.includes(v), `a market value in a page that is no place page: ${text.slice(0, 80)}`).toBe(false);
    }
  });

  it('prints ids, outcomes, the names of failed checks, tickers and counts: no sentence of the model\'s and no text of a page', () => {
    const printed = [...run.lines, run.out.counts].join('\n');
    for (const words of [MADE_UP_QUOTE, MADE_UP_FACT, MADE_UP_EXTRACT, 'made-up line', 'Made Up Co', 'sample parts', MADE_UP_SOURCE]) expect(printed).not.toContain(words);
    expect(run.lines).toHaveLength(1 + 85 + 28);
    expect(run.lines[0]).toBe('connections run: real runs before this one: 0, which spent $0.0000 of the cap; left for this run: $6.0000');
    expect(run.lines[1]).toMatch(/^connections run: pair 1\/85 [a-z-]+__[a-z-]+: not_shown; shown 2 of 8 results; spent by this run \$0\.0000$/);
    // a second try is printed by its outcome and by the names of the checks that refused the first answer, and no more
    expect(run.lines[2]).toMatch(/^connections run: pair 2\/85 [a-z-]+__[a-z-]+: row; after a second try \(the first: quote_not_in_source\); shown 2 of 8 results; spent by this run \$0\.0000$/);
    expect(run.lines[4]).toMatch(/: refused \(fact_name_not_in_source\); after a second try \(the first: fact_name_not_in_source\); shown 2 of 8 results/);
    expect(run.lines[86]).toMatch(/^connections run: place 1\/28 chips: \d of 6 companies left; smaller \d, big \d, spare (?:[A-Z ]+|none); too big for the smaller side (?:[A-Z ]+|none); left out /);
  });

  it('says the plain facts on its counts page', () => {
    const { counts, summary } = run.out;
    expect(counts).toMatch(/^# Connections run "dry-1": a DRY run, every answer made up, nothing sent\n/);
    expect(counts).toContain(`- The run's day: ${TODAY}. It ended: at its end.`);
    expect(counts).toContain('- Pairs looked up: 85 of 85, each with the list\'s own question. A row that passed code\'s checks: 58. The model\'s own no: 18. Refused by a check: 9.');
    expect(counts).toContain('- Second tries: 36 pairs were asked once more after a check refused their first answer. After it: 18 passed, the model said no to 9, 9 were refused again, 0 were not sent or failed. Refused with no second try (a reason that is none of the model\'s): 0.');
    expect(counts).toContain('- The checks that refused a first answer which then got a second try, by name: fact_name_not_in_source 9, fact_too_long 9, fact_word 9, quote_not_in_source 9.');
    expect(counts).toContain('- Checks that refused in the end, by name: fact_name_not_in_source 9.');
    expect(counts).toContain('- Places run: 28 of 28. Companies asked for: 152; read from the price vendor: 152;');
    expect(counts).toContain('- Companies that changed sides: none (no company changes sides by itself any more).');
    expect(counts).toContain('- Requests that left this machine: 0. Refused by the guard: 0.');
    expect(counts).toContain('this run spent $0.0000');
    expect(counts).not.toContain('wording');
    expect(Object.hasOwn(summary, 'wording')).toBe(false);
    expect(summary.pairs.outcomes).toEqual({ not_shown: 18, row: 58, refused: 9 });
    expect(summary.pairs.outcomes.row + summary.pairs.outcomes.refused + summary.pairs.outcomes.not_shown).toBe(85);
    expect(summary.maps.fit + summary.maps.leftOut.length).toBe(order.filter((p) => summary.pairs.rows.includes(p.id)).reduce((n, p) => n + p.rows.length, 0));
  });

  it('never writes over another run: the same name again is refused, and the first run\'s pages are as they were', async () => {
    const before = filesOf(run.out.dir);
    await expect(dryRun({ parent: run.parent })).rejects.toThrow(/the run's folder exists already; a run never writes over another/);
    expect(filesOf(run.out.dir)).toEqual(before);
  });
});

describe('a whole run ends by itself when the first ten lookups give too few rows', () => {
  it(`with ${FIRST_PASS_MIN - 1} of the ten it ends: no other pair and no place is run`, async () => {
    const { out, lines } = await dryRun({ dryModel: modelPassing(FIRST_PASS_MIN - 1) });
    expect(out.ended).toBe('first_lookups');
    expect(out.pairRecords).toHaveLength(FIRST_LOOKUPS);
    expect(out.placeRecords).toHaveLength(0);
    expect(out.ledger).toMatchObject({ searches: 10, calls: 10, vendorReads: 0 });
    expect(out.summary.pairs.firstLookups).toEqual({ of: 10, passed: 4, needed: 5 });
    expect(out.summary.pairs.notRun).toHaveLength(75);
    expect(out.summary.places.notRun).toHaveLength(28);
    expect(out.counts).toContain('It ended: by itself after the first lookups.');
    expect(out.counts).toContain('- The first lookups: 4 of 10 gave a row that passed, counted after their second try (5 are needed to go on).');
    expect(out.counts).toContain('- Not run: pairs 75, places 28.');
    expect(lines).toHaveLength(1 + 10);
    expect(filesOf(out.dir).filter((f) => f.rel.startsWith('places/'))).toEqual([]);
  });

  it(`with ${FIRST_PASS_MIN} of the ten it goes on to the end`, async () => {
    const { out } = await dryRun({ dryModel: modelPassing(FIRST_PASS_MIN) });
    expect(out.ended).toBe('to_the_end');
    expect(out.pairRecords).toHaveLength(85);
    expect(out.placeRecords).toHaveLength(28);
    expect(out.summary.pairs.outcomes).toEqual({ row: 5, not_shown: 80 });
  }, 30_000);

  /** A made-up model that answers each of the first ten pairs by its place among them, on its first and on its second try. */
  const modelByPlace = (answerAt) => {
    const base = madeUpModel({ places });
    return async (body) => {
      if (isCompaniesTurn(body)) return base(body);
      const at = order.indexOf(pairAsked(body));
      return answerOf(at < FIRST_LOOKUPS ? answerAt(at, isSecondTry(body)) : NO);
    };
  };

  it('a row a check refused on both its tries does not count as one that passed', async () => {
    // four good answers, and a fifth that a check refuses on its first try and again on its second
    const { out } = await dryRun({ dryModel: modelByPlace((at) => (at < 4 ? GOOD : at === 4 ? NEVER_GOOD : NO)) });
    expect(out.pairRecords.slice(0, 5).map((r) => r.outcome)).toEqual(['row', 'row', 'row', 'row', 'refused']);
    expect(out.pairRecords[4].tries.map((t) => t.outcome)).toEqual(['refused', 'refused']);
    expect(out.summary.pairs.firstLookups).toEqual({ of: 10, passed: 4, needed: 5 });
    expect(out.ended).toBe('first_lookups');
  });

  it('PLANTED: the first ten are counted after their second try: a pair that passes on its second try is one that passed', async () => {
    // every one of the first five is refused at first and passes on its second try; the other five say no
    const mended = await dryRun({ dryModel: modelByPlace((at, second) => (at < 5 ? (second ? GOOD : NEVER_GOOD) : NO)) });
    expect(mended.out.pairRecords.slice(0, 10).map((r) => r.tries[0].outcome)).toEqual(['refused', 'refused', 'refused', 'refused', 'refused', 'not_shown', 'not_shown', 'not_shown', 'not_shown', 'not_shown']);
    expect(mended.out.summary.pairs.firstLookups).toEqual({ of: 10, passed: 5, needed: 5 });
    expect(mended.out.ended).toBe('to_the_end');
    expect(mended.out.pairRecords).toHaveLength(85);
    // counted before the second try they would have been none of ten, and the run would have ended; it did not
    expect(mended.out.pairRecords.slice(0, 10).filter((r) => r.tries[0].outcome === 'row')).toHaveLength(0);
    // and a pair whose second try is the model's own no, or a second refusal, is not one that passed: four of ten end the run
    const short = await dryRun({ dryModel: modelByPlace((at, second) => (at < 4 ? (second ? GOOD : NEVER_GOOD) : at === 4 ? (second ? NO : NEVER_GOOD) : at === 5 ? NEVER_GOOD : NO)) });
    expect(short.out.pairRecords.slice(0, 6).map((r) => r.outcome)).toEqual(['row', 'row', 'row', 'row', 'not_shown', 'refused']);
    expect(short.out.summary.pairs.firstLookups).toEqual({ of: 10, passed: 4, needed: 5 });
    expect(short.out.ended).toBe('first_lookups');
    expect(short.out.pairRecords).toHaveLength(10);
    expect(short.out.ledger).toMatchObject({ searches: 10, calls: 16 });
  }, 30_000);

  it('a run for named pairs has no such rule, and a run of one part leaves the other alone', async () => {
    const pairIds = order.slice(20, 23).map((p) => p.id);
    const { out } = await dryRun({ pairIds, parts: 'pairs', dryModel: modelPassing(0) });
    expect(out.ended).toBe('to_the_end');
    expect(out.pairRecords.map((r) => [r.id, r.outcome])).toEqual(pairIds.map((id) => [id, 'not_shown']));
    expect(out.placeRecords).toEqual([]);
    expect(out.summary.pairs.firstLookups).toBe(null);
    expect(out.pairRecords[0].query).toBe(order[20].ask);
    const places2 = await dryRun({ parts: 'places', placeIds: ['water', 'chips'] });
    expect(places2.out.pairRecords).toEqual([]);
    expect(places2.out.placeRecords.map((p) => p.id)).toEqual(['water', 'chips']);
    expect(places2.out.ledger).toMatchObject({ searches: 0, vendorReads: 5 + 6 });
  });
});

describe('the cap in a run', () => {
  const ledgerIn = (parent, name, ledger) => {
    mkdirSync(path.join(parent, name));
    writeFileSync(path.join(parent, name, LEDGER_FILE), JSON.stringify(ledger));
  };

  it('counts what every earlier real run spent: a run that starts with too little room sends nothing', async () => {
    const parent = tempParent();
    ledgerIn(parent, 'run-1', { mode: 'real', spentMicros: 5_900_000, reservedMicros: 50_000 });
    ledgerIn(parent, 'dry-0', { mode: 'dry', spentMicros: 4_000_000, reservedMicros: 0 });
    const drySearch = vi.fn(madeUpSearch({ today: TODAY }));
    const { out, lines } = await dryRun({ parent, name: 'dry-2', drySearch });
    expect(lines[0]).toBe('connections run: real runs before this one: 1, which spent $5.9500 of the cap; left for this run: $0.0500');
    expect(drySearch).not.toHaveBeenCalled();
    expect(out.ended).toBe('halted: cap_usd');
    expect(out.pairRecords.map((r) => r.outcome)).toEqual(['not_sent']);
    expect(out.placeRecords).toEqual([]);
    expect(out.ledger).toMatchObject({ spentBeforeMicros: 5_950_000, spentMicros: 0, searches: 0, calls: 0 });
    expect(out.ledger.notSent).toHaveLength(1);
    expect(out.counts).toContain('It ended: halted: cap_usd.');
    expect(out.counts).toContain('earlier real runs spent $5.9500; the cap is $6.00. Calls not sent: 1.');
  });

  it('with one cent more room the same run sends its first search', async () => {
    const parent = tempParent();
    ledgerIn(parent, 'run-1', { mode: 'real', spentMicros: 5_940_000, reservedMicros: 0 });
    const drySearch = vi.fn(madeUpSearch({ today: TODAY }));
    const { out } = await dryRun({ parent, name: 'dry-2', drySearch, pairIds: [order[5].id], parts: 'pairs' });
    expect(drySearch).toHaveBeenCalledTimes(1);
    expect(out.pairRecords.map((r) => r.outcome)).toEqual(['row']);
  });

  it('PLANTED: ends the run before the send that does not fit, and sends nothing after it', async () => {
    const base = madeUpSearch({ today: TODAY });
    const drySearch = vi.fn(async (body) => ({ ...(await base(body)), costDollars: { total: 0.03 } }));
    const dryVendor = vi.fn(madeUpVendor());
    const { out } = await dryRun({ capUsd: 0.1, drySearch, dryVendor });
    // 3 cents a search: the third search would need 6 + 6 cents of a 10 cent cap
    expect(drySearch).toHaveBeenCalledTimes(2);
    expect(out.pairRecords.map((r) => r.outcome)).toEqual([expect.any(String), expect.any(String), 'not_sent']);
    expect(out.pairRecords[2].results).toEqual([]);
    expect(out.ended).toBe('halted: cap_usd');
    // three model calls: the first pair's turn, and the second pair's two tries
    expect(out.ledger).toMatchObject({ capUsd: 0.1, spentMicros: 60_000, searchMicros: 60_000, searches: 2, calls: 3, vendorReads: 0 });
    expect(out.ledger.notSent.map((n) => [n.what, n.why])).toEqual([['search', 'cap_usd']]);
    expect(dryVendor).not.toHaveBeenCalled();
    expect(out.placeRecords).toEqual([]);
    expect(SEARCH_LARGEST_USD).toBe(0.06);
  });

  it('ends the run when a model answer cost more than the largest its send was checked with', async () => {
    const base = madeUpModel({ places });
    const dryModel = async (body) => ({ ...(await base(body)), usage: { input_tokens: 2_000_000, output_tokens: 10 } });
    const { out } = await dryRun({ dryModel, pairIds: order.slice(0, 3).map((p) => p.id), parts: 'pairs' });
    expect(out.ended).toBe('halted: model_over_largest');
    expect(out.pairRecords).toHaveLength(1);
    expect(out.ledger.spentMicros).toBeGreaterThan(3_900_000);
  });

  it('does not start over a folder whose spend it cannot know, and makes nothing', async () => {
    const parent = tempParent();
    mkdirSync(path.join(parent, 'run-1')); // no ledger in it
    await expect(dryRun({ parent, name: 'dry-2' })).rejects.toThrow(/holds no ledger that can be read \(run-1\), so what was spent before is not known; nothing was sent/);
    expect(readdirSync(parent)).toEqual(['run-1']);
  });
});

describe('what a failed lookup leaves', () => {
  it('a search that failed, a model that failed and a search with nothing to show are each one outcome, and the run goes on', async () => {
    const ids = order.slice(30, 34).map((p) => p.id);
    const baseSearch = madeUpSearch({ today: TODAY });
    let searches = 0;
    const drySearch = async (body) => {
      searches += 1;
      if (searches === 1) throw new Error('Exa API error 500: {"error":"something of the vendor\'s own"}');
      const out = await baseSearch(body);
      return searches === 2 ? { ...out, results: out.results.filter((r) => !/made-up-times|sample-daily/.test(r.url)) } : out;
    };
    let turns = 0;
    const dryModel = async () => {
      turns += 1;
      if (turns <= 2) throw new Error('socket hang up');
      return answerOf(GOOD);
    };
    const { out } = await dryRun({ pairIds: ids, parts: 'pairs', drySearch, dryModel });
    expect(out.pairRecords.map((r) => r.outcome)).toEqual(['search_failed', 'no_usable_result', 'model_failed', 'row']);
    expect(out.pairRecords[0].why).toBe('Exa API error 500'); // the vendor's own answer is left out
    expect(out.pairRecords[1].turn).toBe(null); // nothing to show: the model was not asked
    expect(out.pairRecords[2].turn).toMatchObject({ ok: false, reason: 'model_error_network', attempts: 2 });
    // a call that ended with no answer may still be billed: both tries are charged their largest
    expect(out.ledger.calls).toBe(3);
    expect(out.ledger.modelMicros).toBeGreaterThan(0);
    expect(out.ended).toBe('to_the_end');
    expect(out.summary.pairs.outcomes).toEqual({ search_failed: 1, no_usable_result: 1, model_failed: 1, row: 1 });
  });

  it('a model answer that is cut off or cannot be read is no row', async () => {
    const dryModel = async () => ({ content: [{ type: 'text', text: '{"shown": tr' }], usage: { input_tokens: 0, output_tokens: 0 }, stop_reason: 'max_tokens' });
    const { out } = await dryRun({ pairIds: [order[40].id], parts: 'pairs', dryModel });
    expect(out.pairRecords[0]).toMatchObject({ outcome: 'model_failed', row: null, answer: null });
    expect(out.pairRecords[0].turn.reason).toBe('output_cut_off');
  });

  it('a place whose turn failed leaves every company out, and one the model answered twice or not at all is left out by name', async () => {
    // the water place of the list: three smaller companies and two big ones
    expect(companiesOf(placeOf('water'), names).map((c) => `${c.symbol} ${c.side}`)).toEqual(['BMI smaller', 'MWA smaller', 'AWR smaller', 'XYL big', 'ECL big']);
    const dryVendor = async (symbol) => ({ General: { Description: `${symbol} makes sample parts for the dry run.` }, Highlights: { MarketCapitalization: 1e9 } });
    const failing = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor, dryModel: async () => { throw Object.assign(new Error('bad request'), { status: 400 }); } });
    expect(failing.out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual(['BMI', 'MWA', 'AWR', 'XYL', 'ECL'].map((symbol) => [symbol, 'left_out', 'model_failed']));
    expect(failing.out.ended).toBe('halted: model_400');
    const good = (symbol) => ({ symbol, belongs: true, words: 'makes sample parts for the dry run' });
    const odd = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor, dryModel: async () => answerOf({ companies: [good('BMI'), good('BMI'), good('AWR'), good('ECL'), good('ZZZZ')] }) });
    expect(odd.out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual([
      ['BMI', 'left_out', 'answered_twice'], ['MWA', 'left_out', 'not_answered'], ['AWR', 'belongs', null], ['XYL', 'left_out', 'not_answered'], ['ECL', 'belongs', null],
    ]);
    expect(odd.out.placeRecords[0].order).toMatchObject({ smaller: ['AWR'], big: ['ECL'], spare: [], tooBig: [] });
  });
});

describe('the companies of a place', () => {
  // the building crews of the list: three smaller companies and four big ones (the fourth big one is the company that
  // changed sides by itself in run 1b)
  const crews = placeOf('building-crews');
  const VALUES = { MYRG: 3e9, PRIM: 7e9, IESC: 5e9, STRL: 9e9, PWR: 60e9, MTZ: 11e9, EME: 30e9, XTRA: 8e9 };
  const vendorOf = (values) => async (symbol) => ({ General: { Description: `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: values[symbol] } });
  const dryVendor = vendorOf(VALUES);
  const WORDS = 'builds made-up power lines for the dry run';
  const symbolsAsked = (body) => String(body.messages[0].content).split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l).symbol);
  const dryModel = async (body) => answerOf({ companies: symbolsAsked(body).map((symbol) => ({ symbol, belongs: true, words: WORDS })) });

  it('puts the list\'s smaller ones under smaller, the smallest first, and its big ones under big, the biggest first', async () => {
    expect([crews.smaller, crews.big]).toEqual([['MYRG', 'PRIM', 'IESC'], ['PWR', 'MTZ', 'EME', 'STRL']]);
    const { out, lines } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor, dryModel });
    const record = out.placeRecords[0];
    expect(record.order).toEqual({ smaller: ['MYRG', 'IESC', 'PRIM'], big: ['PWR', 'EME', 'MTZ', 'STRL'], spare: [], tooBig: [], moved: [] });
    expect(record.companies.find((c) => c.symbol === 'MYRG')).toMatchObject({ outcome: 'belongs', does: evenShown(crews.does.MYRG), side: 'smaller' });
    expect(lines.at(-1)).toBe('connections run: place 1/1 building-crews: 7 of 7 companies left; smaller 3, big 4, spare none; too big for the smaller side none; left out none');
    expect(out.counts).toContain('- Spares (left in between, not in the file): none.');
    expect(out.summary.places.order).toEqual({ 'building-crews': { smaller: ['MYRG', 'IESC', 'PRIM'], big: ['PWR', 'EME', 'MTZ', 'STRL'] } });
  });

  it('PLANTED: no company changes sides by itself: a big one worth little stays big, and a smaller one worth more than the smallest big one is left out and printed', async () => {
    // the smallest big one is worth 6: of the three smaller ones, one is worth less and two are worth more
    const swapped = vendorOf({ ...VALUES, PWR: 6e9, MYRG: 70e9 });
    const { out, lines } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor: swapped, dryModel });
    expect(out.placeRecords[0].order).toEqual({ smaller: ['IESC'], big: ['EME', 'MTZ', 'STRL', 'PWR'], spare: [], tooBig: ['PRIM', 'MYRG'], moved: [] });
    expect(lines.at(-1)).toBe('connections run: place 1/1 building-crews: 7 of 7 companies left; smaller 1, big 4, spare none; too big for the smaller side PRIM MYRG; left out none');
    expect(out.counts).toContain('- Too big for the smaller side (bigger than the place\'s smallest big company; left out of the file): PRIM in building-crews; MYRG in building-crews.');
    expect(out.counts).toContain('- Companies that changed sides: none (no company changes sides by itself any more).');
    expect(out.summary.places).toMatchObject({ tooBig: [{ place: 'building-crews', symbol: 'PRIM' }, { place: 'building-crews', symbol: 'MYRG' }], moved: [], order: { 'building-crews': { smaller: ['IESC'], big: ['EME', 'MTZ', 'STRL', 'PWR'] } } });
    // the company still belongs, and its page says so: the readers read it, and the order leaves it out of the file
    expect(out.placeRecords[0].companies.find((c) => c.symbol === 'MYRG')).toMatchObject({ outcome: 'belongs', side: 'smaller' });
  });

  it('PLANTED (STRL in run 1b): a fourth smaller company of a place, with a big one fallen out, is a spare and never a big one', async () => {
    // run 1b: four smaller companies named for a side that holds three, all four belonged, and a big one had fallen out
    const extra = { 'building-crews': [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', does: 'Made-up crews', extra: true }] };
    const model = async (body) => answerOf({ companies: symbolsAsked(body).map((symbol) => ({ symbol, belongs: symbol !== 'EME', words: symbol === 'EME' ? null : WORDS })) });
    const { out } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor, dryModel: model, extra });
    const { order: places1 } = out.placeRecords[0];
    expect(places1).toEqual({ smaller: ['MYRG', 'IESC', 'PRIM'], big: ['PWR', 'MTZ', 'STRL'], spare: ['XTRA'], tooBig: [], moved: [] });
    expect(places1.big).not.toContain('XTRA');
    expect(out.counts).toContain('- Spares (left in between, not in the file): XTRA in building-crews.');
  });

  it('reads a company a later run adds to a place beside the list\'s own, with the line it was given', async () => {
    const extra = extraOf({ water: [{ symbol: 'XTRA', name: ' Extra Co ', does: ' Made-up pumps ' }] }, { places, onLists: (s) => s === 'XTRA' });
    expect(extra).toEqual({ water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', does: 'Made-up pumps', extra: true }] });
    const vendor = vendorOf({ BMI: 8e9, MWA: 4e9, AWR: 3e9, XYL: 30e9, ECL: 70e9, XTRA: 1e9 });
    const { out } = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor: vendor, dryModel, extra });
    expect(out.placeRecords[0].companies.map((c) => c.symbol)).toEqual(['BMI', 'MWA', 'AWR', 'XYL', 'ECL', 'XTRA']);
    expect(out.placeRecords[0].order).toEqual({ smaller: ['XTRA', 'AWR', 'MWA'], big: ['ECL', 'XYL'], spare: ['BMI'], tooBig: [], moved: [] });
    expect(out.placeRecords[0].companies.find((c) => c.symbol === 'XTRA')).toMatchObject({ outcome: 'belongs', does: 'Made-up pumps', side: 'smaller', extra: true });
  });

  it('holds an added company to its shape: a place of the list, a ticker on our lists, a name, a line, and not one the place has', () => {
    const onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
    expect(extraOf(null, { places, onLists })).toEqual({});
    expect(extraOf({ water: [{ symbol: 'WTRG', name: 'Essential Utilities', does: 'Made-up water pipes' }] }, { places, onLists: () => true })).toEqual({ water: [{ symbol: 'WTRG', name: 'Essential Utilities', side: 'smaller', does: 'Made-up water pipes', extra: true }] });
    expect(() => extraOf([], { places, onLists })).toThrow(/must be given by place/);
    expect(() => extraOf({ nowhere: [] }, { places, onLists })).toThrow(/no place of the list/);
    expect(() => extraOf({ water: 'XYL' }, { places, onLists })).toThrow(/no place of the list/);
    expect(() => extraOf({ water: [{ symbol: 'NOSUCHTICKER', name: 'No Such', does: 'A line' }] }, { places, onLists })).toThrow(/not on our lists, or has no name/);
    expect(() => extraOf({ water: [{ symbol: 'NVDA', name: ' ', does: 'A line' }] }, { places, onLists })).toThrow(/not on our lists, or has no name/);
    expect(() => extraOf({ water: [{ symbol: 'XYL', name: 'Xylem', does: 'A line' }] }, { places, onLists })).toThrow(/XYL is in water already/);
    // PLANTED: a company's line is given, never written by the model: an added company with no line, or a line too long, is refused
    for (const does of [undefined, null, '', '   ', 7, 'x'.repeat(41)]) expect(() => extraOf({ water: [{ symbol: 'NVDA', name: 'Nvidia', does }] }, { places, onLists }), String(does)).toThrow(/the extra company NVDA of water has no line of at most 40 letters/);
    expect(extraOf({ water: [{ symbol: 'NVDA', name: 'Nvidia', does: 'x'.repeat(40) }] }, { places, onLists }).water[0].does).toHaveLength(40);
    expect(onLists('NVDA')).toBe(true);
  });

  it('PLANTED: asks the model the list\'s own question for the place, and takes the company\'s line from the list, whatever the model writes', async () => {
    const bodies = [];
    const model = async (body) => { bodies.push(body); return answerOf({ companies: symbolsAsked(body).map((symbol) => ({ symbol, belongs: true, words: WORDS, does: 'The model wrote this line' })) }); };
    const { out } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor, dryModel: model });
    const user = String(bodies[0].messages[0].content);
    expect(user.split('\n').slice(0, 2)).toEqual(['Area: "Building crews"', `A company of this area: ${crews.belongs}`]);
    expect(user).not.toContain(crews.direction);
    // the fixed form the model is sent has no line in it
    expect(Object.keys(bodies[0].output_config.format.schema.properties.companies.items.properties)).toEqual(['symbol', 'belongs', 'words']);
    for (const c of out.placeRecords[0].companies) expect(c.does, c.symbol).toBe(evenShown(crews.does[c.symbol]));
    expect(JSON.stringify(out.placeRecords[0].companies.map((c) => c.does))).not.toContain('The model wrote');
  });

  it('reads the vendor\'s answer: a description and a market value, or none', () => {
    expect(vendorFactsOf({ General: { Description: '  Makes pumps.  ' }, Highlights: { MarketCapitalization: 8.5e9 } })).toEqual({ description: 'Makes pumps.', value: 8.5e9 });
    expect(vendorFactsOf({ General: { Description: 'Makes pumps.' }, Highlights: { MarketCapitalization: '8500000000' } }).value).toBe(8.5e9);
    for (const none of [null, undefined, '', '   ', 'NA', 'N/A', 'n/a', 'null', 'None', 42]) expect(vendorFactsOf({ General: { Description: none }, Highlights: { MarketCapitalization: 1 } }).description).toBe(null);
    for (const none of [null, undefined, 0, -5, 'abc', NaN, '']) expect(vendorFactsOf({ General: { Description: 'x' }, Highlights: { MarketCapitalization: none } }).value).toBe(null);
    expect(vendorFactsOf(null)).toEqual({ description: null, value: null });
    expect(vendorFactsOf({})).toEqual({ description: null, value: null });
  });

  it('a company with no description or no market value is left out and the model is not asked about it', async () => {
    const bodies = [];
    const vendor = async (symbol) => ({ General: { Description: symbol === 'BMI' ? null : `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: symbol === 'XYL' ? null : 70e9 } });
    const model = async (body) => { bodies.push(body); return dryModel(body); };
    const { out } = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor: vendor, dryModel: model });
    expect(out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual([['BMI', 'left_out', 'no_description'], ['MWA', 'belongs', null], ['AWR', 'belongs', null], ['XYL', 'left_out', 'no_market_value'], ['ECL', 'belongs', null]]);
    expect(bodies).toHaveLength(1);
    expect(String(bodies[0].messages[0].content)).not.toMatch(/"symbol":"(BMI|XYL)"/);
    // and the market value is never shown to the model
    expect(String(bodies[0].messages[0].content)).not.toContain('70000000000');
  });
});

describe('a key\'s value never reaches a line or a page', () => {
  const KEY = 'planted-search-key-0123456789';
  let before;
  beforeAll(() => { before = process.env.EXA_API_KEY; process.env.EXA_API_KEY = KEY; });
  afterAll(() => { if (before === undefined) delete process.env.EXA_API_KEY; else process.env.EXA_API_KEY = before; });

  it('PLANTED: a key\'s value in a page\'s title, in a client\'s own printed line and in an error\'s words is taken out of all of them', async () => {
    const printed = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((...args) => { printed.push(args.join(' ')); });
    try {
      const base = madeUpSearch({ today: TODAY });
      const drySearch = async (body) => {
        console.log(`[a client's own line] sent with ${KEY}`);
        const out = await base(body);
        return { ...out, results: out.results.map((r, i) => (i === 0 ? { ...r, title: `${r.title} ${KEY}` } : r)) };
      };
      let turns = 0;
      const dryModel = async () => {
        turns += 1;
        if (turns === 1) throw Object.assign(new Error(`invalid key ${KEY}`), { status: 500 });
        return answerOf(GOOD);
      };
      const { out, lines } = await dryRun({ pairIds: order.slice(50, 52).map((p) => p.id), parts: 'pairs', drySearch, dryModel });
      expect(out.pairRecords.map((r) => r.outcome)).toEqual(['model_failed', 'row']);
      const everything = [...filesOf(out.dir).map((f) => f.text), ...lines, ...printed, out.counts].join('\n');
      expect(everything).not.toContain(KEY);
      expect(everything).not.toContain(KEY.slice(0, 16));
      expect(printed).toEqual(['[a client\'s own line] sent with (EXA_API_KEY, taken out)', '[a client\'s own line] sent with (EXA_API_KEY, taken out)']);
      // the control: the title's own words are in the pair's page, with the key's name where its value stood
      expect(readFileSync(path.join(out.dir, 'pairs', `${order[50].id}.json`), 'utf8')).toContain('| Made Up Times (EXA_API_KEY, taken out)');
    } finally {
      spy.mockRestore();
    }
  });

  it('PLANTED: an error the run throws on has the value taken out of its words, and the pages of what ran are still written', async () => {
    const parent = tempParent();
    const log = (line) => { if (/pair 2\/3/.test(line)) throw new Error(`the terminal broke at ${KEY}`); };
    const err = await runConnections({ runTurn, prices: MODEL_PRICES, list, now: () => NOW }, { mode: 'dry', parent, name: 'dry-1', log, pairIds: order.slice(60, 63).map((p) => p.id), parts: 'pairs' }).catch((e) => e);
    expect(err.message).toBe('the terminal broke at (EXA_API_KEY, taken out)');
    expect(String(err.stack)).not.toContain(KEY);
    const dir = path.join(parent, 'dry-1');
    const summary = JSON.parse(readFileSync(path.join(dir, 'summary.json'), 'utf8'));
    expect(summary.crashed).toBe('the terminal broke at (EXA_API_KEY, taken out)');
    expect(summary.pairs.run).toBe(2);
    expect(readFileSync(path.join(dir, 'counts.md'), 'utf8')).toContain('It stopped on an error of its own: the terminal broke at (EXA_API_KEY, taken out)');
    expect(console.log.name).not.toBe(''); // the console is the process's own again
  });
});

describe('a dry run reaches no host', () => {
  it('PLANTED: a made-up part that tries to send a request is refused by the guard, and the run ends', async () => {
    const reached = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', reached);
    try {
      const base = madeUpSearch({ today: TODAY });
      const drySearch = async (body) => { await fetch('https://api.exa.ai/search', { method: 'POST' }); return base(body); };
      const { out } = await dryRun({ drySearch });
      expect(reached).not.toHaveBeenCalled();
      expect(out.guard).toEqual({ allowed: 0, refused: ['api.exa.ai'], hosts: { 'api.exa.ai': 1 } });
      expect(out.ended).toBe('halted: guard_refused');
      expect(out.pairRecords.map((r) => r.outcome)).toEqual(['search_failed']);
      expect(out.placeRecords).toEqual([]);
      expect(out.counts).toContain('- Requests that left this machine: 0. Refused by the guard: 1.');
      expect(globalThis.fetch).toBe(reached); // the guard is gone when the run is over
    } finally {
      vi.stubGlobal('fetch', fetchSpy);
    }
  });
});

describe('mended after the first review: the run', () => {
  const firstPair = order[0].id;

  it('PLANTED (review T-1): a run holds the runs\' folder while it is under way and gives it back, and a run that finds it held makes nothing', async () => {
    const parent = tempParent();
    const base = madeUpSearch({ today: TODAY });
    const seen = [];
    const drySearch = async (...args) => { seen.push(existsSync(path.join(parent, LOCK_FILE))); return base(...args); };
    const { out } = await dryRun({ parent, pairIds: [firstPair], drySearch });
    expect(seen).toEqual([true]);
    expect(out.ended).toBe('to_the_end');
    expect(existsSync(path.join(parent, LOCK_FILE))).toBe(false);
    const release = takeRunLock(parent, 'another-run');
    await expect(dryRun({ parent, name: 'dry-2', pairIds: [firstPair] })).rejects.toThrow(/holds the runs' folder/);
    expect(existsSync(path.join(parent, 'dry-2'))).toBe(false);
    release();
    expect(existsSync(path.join(parent, LOCK_FILE))).toBe(false);
  });

  it('PLANTED (review T-2): a dry run from the command reads no key file', async () => {
    const readEnvFile = vi.fn(() => 'CLAUDE_API_KEY=never-read-0123456789');
    const lines = [];
    const parent = tempParent();
    const out = await main({ CN_OUT: 'dry-1', CN_PAIRS: firstPair }, (line) => lines.push(line), { readEnvFile, parent });
    expect(readEnvFile).not.toHaveBeenCalled();
    for (const name of KEY_NAMES) expect(lines[1]).toContain(`${name} not read (dry run)`);
    expect(lines.join('\n')).not.toContain('never-read');
    expect(out.summary).toMatchObject({ mode: 'dry', pairs: { asked: 1, run: 1 }, places: { asked: 0, run: 0 } });
  });

  it('PLANTED (review R-2): a run that names only pairs runs no place, and one that names only places runs no pair', async () => {
    expect(askedOf({ CN_OUT: 'x', CN_PAIRS: firstPair })).toMatchObject({ parts: 'pairs', pairIds: [firstPair], placeIds: null });
    expect(askedOf({ CN_OUT: 'x', CN_PLACES: 'water' })).toMatchObject({ parts: 'places', pairIds: null, placeIds: ['water'] });
    expect(askedOf({ CN_OUT: 'x' })).toMatchObject({ parts: 'both' });
    expect(askedOf({ CN_OUT: 'x', CN_PAIRS: firstPair, CN_PLACES: 'water' })).toMatchObject({ parts: 'both' });
    expect(askedOf({ CN_OUT: 'x', CN_PAIRS: firstPair, CN_PARTS: 'both' })).toMatchObject({ parts: 'both' });
    expect([partsFor(null, null), partsFor(['a'], null), partsFor(null, ['a']), partsFor(['a'], ['b'])]).toEqual(['both', 'pairs', 'places', 'both']);
    const onlyPlace = await dryRun({ placeIds: ['water'] });
    expect(onlyPlace.out.summary).toMatchObject({ pairs: { asked: 0, run: 0 }, places: { asked: 1, run: 1 } });
    expect(onlyPlace.out.ledger).toMatchObject({ searches: 0, calls: 1 });
    const onlyPair = await dryRun({ pairIds: [firstPair] });
    expect(onlyPair.out.summary).toMatchObject({ pairs: { asked: 1, run: 1 }, places: { asked: 0, run: 0 } });
    expect(onlyPair.out.ledger).toMatchObject({ searches: 1, vendorReads: 0 });
  });

  it('PLANTED (review R-3): a call that was sent and then failed is a failed call, never "not sent"', async () => {
    const ids = order.slice(30, 35).map((p) => p.id);
    let turns = 0;
    // three answers of 500, then a network error: that fourth call was sent, and the halt refuses only its second try
    const dryModel = async () => { turns += 1; if (turns <= 3) throw Object.assign(new Error('server error'), { status: 500 }); throw new Error('socket hang up'); };
    const { out } = await dryRun({ pairIds: ids, dryModel });
    expect(out.pairRecords.map((r) => r.outcome)).toEqual(['model_failed', 'model_failed', 'model_failed', 'model_failed']);
    expect(out.pairRecords[3].turn).toMatchObject({ ok: false, reason: 'model_error_499', attempts: 2 });
    expect(out.ledger.calls).toBe(4);
    expect(out.summary.pairs.outcomes).toEqual({ model_failed: 4 });
    expect(out.counts).toContain('Model failed: 4.');
  });

  it('PLANTED (review R-4): the counts page tells the companies asked for apart from the ones the price vendor read', async () => {
    const dryVendor = async () => { throw Object.assign(new Error('the price vendor refused'), { status: 403 }); };
    const { out } = await dryRun({ placeIds: ['chips', 'water'], dryVendor });
    expect(out.summary.places.companies.read).toBe(0);
    expect(out.summary.places.companies.asked).toBe(out.placeRecords.reduce((n, p) => n + p.companies.length, 0));
    expect(out.summary.places.companies.asked).toBeGreaterThan(0);
    expect(out.counts).toContain(`Companies asked for: ${out.summary.places.companies.asked}; read from the price vendor: 0; left in their place: 0;`);
    expect(out.counts).not.toContain('Companies read:');
    expect(out.counts).not.toContain('Places read:');
  });

  it('PLANTED (review R-5): the same extra company named twice for a place is refused', () => {
    const onLists = () => true;
    const one = { symbol: 'XTRA', name: 'Extra Co', does: 'Made-up pumps' };
    expect(extraOf({ water: [one] }, { places, onLists })).toEqual({ water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', does: 'Made-up pumps', extra: true }] });
    expect(() => extraOf({ water: [one, { ...one }] }, { places, onLists })).toThrow(/XTRA is named twice for water/);
  });

  it('PLANTED (review M-1): a page whose text quotes the price vendor\'s address is still a page that can be read back', async () => {
    const base = madeUpSearch({ today: TODAY });
    const drySearch = async (...args) => {
      const out = await base(...args);
      return { ...out, results: out.results.map((r) => ({ ...r, title: `${r.title} "https://eodhd.com/api/x" and api_token=demo"`, highlights: (r.highlights ?? []).map((h) => `${h} See "https://eodhd.com/api/fundamentals/X?api_token=abc" here.`) })) };
    };
    const { out } = await dryRun({ pairIds: [firstPair], drySearch });
    const text = readFileSync(path.join(out.dir, 'pairs', `${firstPair}.json`), 'utf8');
    const page = JSON.parse(text);
    expect(page.id).toBe(firstPair);
    expect(page.results.length).toBeGreaterThan(0);
    expect(text).not.toContain('eodhd.com');
    expect(text).not.toContain('api_token=demo');
    expect(text).not.toContain('api_token=abc');
    expect(text).toContain(VENDOR_ADDRESS_WORDS);
    expect(loadRunOver(out.dir, list).pairRecords).toHaveLength(1);
    for (const file of filesOf(out.dir).filter((f) => f.rel.endsWith('.json'))) expect(() => JSON.parse(file.text), file.rel).not.toThrow();
  });

  it('PLANTED (review T-5): the price vendor\'s read keeps nothing of its address, in an answer or in an error, and the model client retries nothing by itself', async () => {
    const env = { EODHD_API_KEY: 'planted.vendor.key.42', CLAUDE_API_KEY: 'planted-model-key-0123456789' };
    const read = vendorReadOf(env);
    const calls = [];
    try {
      fetchSpy.mockImplementationOnce(async (address, init) => { calls.push([String(address), init?.method]); return new Response(JSON.stringify({ General: { Description: 'A made-up company.' }, Highlights: { MarketCapitalization: 5 } }), { status: 200 }); });
      expect(vendorFactsOf(await read('MADE'))).toEqual({ description: 'A made-up company.', value: 5 });
      expect(calls).toEqual([['https://eodhd.com/api/fundamentals/MADE.US?api_token=planted.vendor.key.42&fmt=json&filter=General%2CHighlights', 'GET']]);
      fetchSpy.mockImplementationOnce(async () => new Response('the vendor\'s own words', { status: 403 }));
      await expect(read('MADE')).rejects.toMatchObject({ message: 'the price vendor refused', status: 403 });
      fetchSpy.mockImplementationOnce(async (address) => { throw new Error(`no answer from ${address}`); });
      const err = await read('MADE').catch((e) => e);
      expect(err).toMatchObject({ message: 'the price vendor gave no answer', status: null });
      expect(`${err.message} ${err.stack ?? ''} ${String(err.cause ?? '')}`).not.toContain('planted.vendor.key.42');
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    } finally {
      fetchSpy.mockClear();
    }
    const settings = clientSettingsOf(env);
    expect(settings).toMatchObject({ apiKey: env.CLAUDE_API_KEY, maxRetries: 0 });
    expect(Object.keys(settings).sort()).toEqual(['apiKey', 'fetch', 'maxRetries']);
  });

  it('PLANTED (review T-9): the message the model is sent holds the results that are kept, and nothing of a dropped one', async () => {
    const sent = [];
    const base = madeUpModel({ places });
    const dryModel = async (body) => { sent.push(String(body.messages[0].content)); return base(body); };
    const { out } = await dryRun({ pairIds: [firstPair], dryModel });
    const [record] = out.pairRecords;
    expect(sent).toHaveLength(1);
    expect(record.dropped).toHaveLength(6);
    expect(record.results).toHaveLength(2);
    for (const d of record.dropped) expect(sent[0], d.host).not.toContain(d.host);
    const shown = sent[0].split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
    expect(shown).toHaveLength(record.results.length);
    expect(shown.map((r) => r.title)).toEqual(record.results.map((r) => r.title));
  });
});

describe('mended after the second review: the run', () => {
  const firstPair = order[0].id;

  it('PLANTED (review NB-1): a run that reads places alone has no first lookups, and its counts name none', async () => {
    const { out } = await dryRun({ placeIds: ['water'] });
    expect(out.summary.whole).toBe(false);
    expect(out.summary.pairs.firstLookups).toBe(null);
    expect(out.summary).toMatchObject({ ended: 'to_the_end', pairs: { asked: 0, run: 0 }, places: { asked: 1, run: 1 } });
    expect(out.counts).not.toContain('The first lookups');
    expect(out.counts).toContain('Pairs looked up: 0 of 0');
  });

  it('PLANTED (review NB-2): extra companies for a place the run does not read are refused before the run starts, never passed over', async () => {
    const extra = { water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', does: 'Made-up pumps', extra: true }] };
    const parent = tempParent();
    await expect(dryRun({ parent, pairIds: [firstPair], extra })).rejects.toThrow(/extra companies are named for water, and this run does not read that place: name it in CN_PLACES too/);
    await expect(dryRun({ parent, placeIds: ['chips'], extra })).rejects.toThrow(/extra companies are named for water/);
    await expect(dryRun({ parent, pairIds: [firstPair], extra: { water: extra.water, chips: extra.water } })).rejects.toThrow(/named for water, chips, and this run does not read those places: name them in CN_PLACES too/);
    expect(existsSync(path.join(parent, 'dry-1'))).toBe(false);
    expect(existsSync(path.join(parent, LOCK_FILE))).toBe(false);
    // a place with no company added is no place the run must read
    const none = await dryRun({ parent, name: 'dry-none', pairIds: [firstPair], extra: { water: [] } });
    expect(none.out.summary.places.run).toBe(0);
    // with the place read, the added company is asked for
    const { out } = await dryRun({ parent, placeIds: ['water'], extra });
    expect(out.placeRecords[0].companies.map((c) => c.symbol)).toContain('XTRA');
  });

  it('PLANTED (review NB-3): a place whose model call was sent and then failed is "model_failed", never "not sent"', async () => {
    let turns = 0;
    // three answers of 500, then a network error: that fourth call was sent, and the halt refuses only its second try
    const dryModel = async () => { turns += 1; if (turns <= 3) throw Object.assign(new Error('server error'), { status: 500 }); throw new Error('socket hang up'); };
    const { out } = await dryRun({ placeIds: ['chips', 'water', 'memory', 'copper'], dryModel });
    expect(out.placeRecords).toHaveLength(4);
    expect(out.placeRecords[3].turn).toMatchObject({ ok: false, reason: 'model_error_499', attempts: 2 });
    for (const p of out.placeRecords) {
      const asked = p.companies.filter((c) => c.read === 'ok');
      expect(asked.length, p.id).toBeGreaterThan(0);
      for (const c of asked) expect(c.why, `${p.id} ${c.symbol}`).toBe('model_failed');
    }
    expect(out.ledger.calls).toBe(4);
  });
});

describe('mended after the third review: the run', () => {
  const firstPair = order[0].id;

  it('PLANTED (review PB-3): settings that say two things are refused before anything is made: places named for a run of pairs alone, pairs named for a run of places alone', async () => {
    expect(() => askedOf({ CN_OUT: 'x', CN_PARTS: 'pairs', CN_PLACES: 'water' })).toThrow(/places are named, and the parts are pairs alone: no place would be read/);
    expect(() => askedOf({ CN_OUT: 'x', CN_PARTS: 'pairs', CN_PAIRS: firstPair, CN_PLACES: 'water' })).toThrow(/places are named, and the parts are pairs alone/);
    expect(() => askedOf({ CN_OUT: 'x', CN_PARTS: 'pairs', CN_PLACES: 'no-such-place' })).toThrow(/places are named, and the parts are pairs alone/);
    expect(() => askedOf({ CN_OUT: 'x', CN_PARTS: 'places', CN_PAIRS: firstPair })).toThrow(/pairs are named, and the parts are places alone: no pair would be looked up/);
    expect(() => askedOf({ CN_OUT: 'x', CN_PARTS: 'places', CN_PAIRS: firstPair, CN_PLACES: 'water' })).toThrow(/pairs are named, and the parts are places alone/);
    // what says one thing is taken as before
    expect(askedOf({ CN_OUT: 'x', CN_PARTS: 'both', CN_PAIRS: firstPair, CN_PLACES: 'water' })).toMatchObject({ parts: 'both', pairIds: [firstPair], placeIds: ['water'] });
    expect(askedOf({ CN_OUT: 'x', CN_PAIRS: firstPair, CN_PLACES: 'water' })).toMatchObject({ parts: 'both' });
    expect(askedOf({ CN_OUT: 'x', CN_PARTS: 'pairs', CN_PAIRS: firstPair })).toMatchObject({ parts: 'pairs', placeIds: null });
    expect(askedOf({ CN_OUT: 'x', CN_PARTS: 'pairs' })).toMatchObject({ parts: 'pairs', pairIds: null, placeIds: null });
    expect(askedOf({ CN_OUT: 'x', CN_PARTS: 'places' })).toMatchObject({ parts: 'places', pairIds: null });
    // the run itself refuses them too, whoever calls it, and makes no folder: not one pair is looked up
    const parent = tempParent();
    await expect(dryRun({ parent, name: 'clash-1', parts: 'pairs', placeIds: ['water'] })).rejects.toThrow(/places are named, and the parts are pairs alone/);
    await expect(dryRun({ parent, name: 'clash-2', parts: 'places', pairIds: [firstPair] })).rejects.toThrow(/pairs are named, and the parts are places alone/);
    expect(readdirSync(parent)).toEqual([]);
  });
});

describe('held after the lens that plants faults: the run', () => {
  it('PLANTED (lens X-11): every model call is given a time limit of its own, ninety seconds', async () => {
    const spy = vi.spyOn(AbortSignal, 'timeout');
    try {
      const base = madeUpModel({ places });
      const seen = [];
      const dryModel = async (body, options) => { seen.push(options?.signal); return base(body); };
      await dryRun({ dryModel, pairIds: order.slice(0, 2).map((p) => p.id), placeIds: ['water'], parts: 'both' });
      expect(MODEL_TIMEOUT_MS).toBe(90_000);
      expect(seen).toHaveLength(4); // two pairs, the second pair's second try, and one place
      const limits = spy.mock.calls.map((call, i) => ({ ms: call[0], signal: spy.mock.results[i].value }));
      for (const signal of seen) {
        expect(signal).toBeInstanceOf(AbortSignal);
        expect(limits.find((l) => l.signal === signal)?.ms).toBe(MODEL_TIMEOUT_MS);
      }
      expect(new Set(seen).size).toBe(seen.length); // a limit for each call, not one clock for the whole run
    } finally {
      spy.mockRestore();
    }
  });
});


describe('the list of 31 Dec 2026: one second try for a pair (the plan thread\'s page of that day, change A)', () => {
  const pair = order[5]; // a pair whose made-up answer is a good one
  /** One pair run with a model that answers by the try, and every body it was sent. */
  const runPair = async (answerAt, opts = {}) => {
    const bodies = [];
    const dryModel = async (body) => { bodies.push(body); return answerOf(answerAt(bodies.length, body)); };
    const { out, lines, parent } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel, ...opts });
    return { out, lines, parent, bodies, record: out.pairRecords[0] };
  };

  it('PLANTED: asks once more where a check refused the answer: the same words, the same results, and a block with code\'s reasons', async () => {
    const { bodies, record, out } = await runPair((n) => (n === 1 ? NEVER_GOOD : GOOD));
    expect(bodies).toHaveLength(2);
    const [one, two] = bodies.map((b) => String(b.messages[0].content));
    // the second message is the first, whole, and the block under it
    expect(two).toBe(`${one}\n\n${secondTryOf(NEVER_GOOD, ['fact_name_not_in_source:Nowhere'])}`);
    expect(two.split('\n').filter((line) => line.startsWith('{"n":'))).toEqual(one.split('\n').filter((line) => line.startsWith('{"n":')));
    expect(one).not.toContain(SECOND_TRY_MARK);
    // sent the way the first is: the same words for the model, the same fixed form, the same allowance, the same model
    expect(bodies[1].system).toEqual(bodies[0].system);
    expect(JSON.stringify(bodies[0].system)).toContain(CONNECTION_SYSTEM.slice(0, 80));
    expect(bodies[1].output_config).toEqual(bodies[0].output_config);
    expect(bodies[1].output_config.format.schema).toEqual(CONNECTION_SCHEMA);
    expect([bodies[1].model, bodies[1].max_tokens]).toEqual([bodies[0].model, bodies[0].max_tokens]);
    expect(Object.keys(bodies[1]).sort()).toEqual(Object.keys(bodies[0]).sort());
    // the second answer went through the same checks, and the pair is a row
    expect(record.outcome).toBe('row');
    expect(record.row).toMatchObject({ fact: MADE_UP_FACT, say: evenShown(pair.say), buys: pair.uses });
    // the page keeps both answers and both lists of reasons
    expect(record.tries.map((t) => [t.outcome, t.fails, t.answer])).toEqual([
      ['refused', ['fact_name_not_in_source:Nowhere'], NEVER_GOOD],
      ['row', [], GOOD],
    ]);
    expect(record.tries.every((t) => t.turn.ok === true)).toBe(true);
    expect([record.answer, record.fails]).toEqual([GOOD, []]);
    expect(JSON.parse(readFileSync(path.join(out.dir, 'pairs', `${pair.id}.json`), 'utf8')).tries).toHaveLength(2);
    // through the same ledger: one search, and two model calls counted
    expect(out.ledger).toMatchObject({ searches: 1, calls: 2, notSent: [] });
    expect(out.summary.secondTries).toMatchObject({ asked: 1, passed: 1, saidNo: 0, refusedAgain: 0, notSentOrFailed: 0 });
  });

  it('PLANTED: never a third try: refused again, the pair is refused, with the second answer and its reasons', async () => {
    const { bodies, record, out } = await runPair((n) => (n === 1 ? NEVER_GOOD : { ...GOOD, fact: 'Made Up Co will buy sample parts from Sample Corp.' }));
    expect(bodies).toHaveLength(2);
    expect(record.outcome).toBe('refused');
    expect(record.fails).toEqual(['fact_word:will']);
    expect(record.tries.map((t) => t.fails)).toEqual([['fact_name_not_in_source:Nowhere'], ['fact_word:will']]);
    expect(record.row).toBe(null);
    expect(out.ledger).toMatchObject({ searches: 1, calls: 2 });
    expect(out.summary.secondTries).toMatchObject({ asked: 1, passed: 0, refusedAgain: 1 });
    // and a model that would be wrong for ever is asked twice, not for ever
    const always = await runPair(() => NEVER_GOOD);
    expect(always.bodies).toHaveLength(2);
    expect(always.record.tries).toHaveLength(2);
  });

  it('takes the second try\'s "no" as the model\'s own no, and asks no second time where the first answer passed or was a no', async () => {
    const saidNo = await runPair((n) => (n === 1 ? NEVER_GOOD : NO));
    expect(saidNo.record.outcome).toBe('not_shown');
    expect(saidNo.record.tries.map((t) => t.outcome)).toEqual(['refused', 'not_shown']);
    expect(saidNo.out.summary.secondTries).toMatchObject({ asked: 1, saidNo: 1 });
    const passed = await runPair(() => GOOD);
    expect(passed.bodies).toHaveLength(1);
    expect(passed.record.tries.map((t) => t.outcome)).toEqual(['row']);
    const no = await runPair(() => NO);
    expect(no.bodies).toHaveLength(1);
    expect(no.record.tries.map((t) => t.outcome)).toEqual(['not_shown']);
    expect(no.out.summary.secondTries).toMatchObject({ asked: 0 });
  });

  it('PLANTED: the block holds the reasons by name with the model\'s own word, and no text of a page the turn does not hold', async () => {
    const wrong = { ...GOOD, quote: MADE_UP_QUOTE.replace('deal', 'seal'), fact: 'Made Up Co will buy 40 sample parts from Nowhere Corp.', source: 'Nowhere Daily' };
    const { bodies, record } = await runPair((n) => (n === 1 ? wrong : NO));
    const [one, two] = bodies.map((b) => String(b.messages[0].content));
    const block = two.slice(one.length + 2);
    const reasons = block.split('\n').filter((line) => line.startsWith('- '));
    expect(record.tries[0].fails).toEqual(['quote_not_in_source', 'fact_word:will', 'fact_number_not_in_source:40', 'fact_name_not_in_source:Nowhere', 'source_word_nowhere:Nowhere', 'source_word_nowhere:Daily']);
    expect(reasons.map((line) => line.slice(2, line.indexOf(' (')))).toEqual(['quote_not_in_source', 'fact_word: "will"', 'fact_number_not_in_source: "40"', 'fact_name_not_in_source: "Nowhere"', 'source_word_nowhere: "Nowhere"', 'source_word_nowhere: "Daily"']);
    // every word of the block that is not the block's own stands in the model's own first answer
    expect(JSON.parse(block.split('\n')[2])).toEqual(wrong);
    // the page's second extract is in the turn above, and not a word of it is in the block
    expect(one).toContain('shipped from a made-up plant');
    expect(block).not.toContain('made-up plant');
    expect(block).not.toContain('made-up-times.example');
  });

  it('PLANTED: every second try goes through the ledger: one that does not fit under the cap is not sent, and the pair stays refused', async () => {
    // the largest charge of each of the two sends, as the ledger reckons it from the very bodies
    const seen = await runPair((n) => (n === 1 ? NEVER_GOOD : GOOD));
    const [firstLargest, secondLargest] = seen.bodies.map((body) => largestModelUsdOf(body, MODEL_PRICES));
    expect(secondLargest).toBeGreaterThan(firstLargest);
    // a cap with room for the search, for the first try, and for less than the second
    const parent = tempParent();
    const room = SEARCH_LARGEST_USD + (firstLargest + secondLargest) / 2;
    mkdirSync(path.join(parent, 'run-0'));
    writeFileSync(path.join(parent, 'run-0', LEDGER_FILE), JSON.stringify({ mode: 'real', spentMicros: Math.round((CAP_USD - room) * 1e6), reservedMicros: 0 }));
    const base = madeUpSearch({ today: TODAY });
    const drySearch = async (body) => ({ ...(await base(body)), costDollars: { total: SEARCH_LARGEST_USD } });
    const { bodies, record, out } = await runPair(() => NEVER_GOOD, { parent, drySearch });
    expect(bodies).toHaveLength(1); // the second try never reached the model
    expect(record.tries.map((t) => t.outcome)).toEqual(['refused', 'not_sent']);
    expect([record.outcome, record.fails]).toEqual(['refused', ['fact_name_not_in_source:Nowhere']]);
    expect(out.ledger).toMatchObject({ searches: 1, calls: 1 });
    expect(out.ledger.notSent.map((n) => n.why)).toEqual(['cap_usd']);
    expect(out.ended).toBe('halted: cap_usd');
    expect(out.summary.secondTries).toMatchObject({ asked: 1, passed: 0, notSentOrFailed: 1 });
    // the control: with room for both, the same pair is asked twice
    const parent2 = tempParent();
    mkdirSync(path.join(parent2, 'run-0'));
    writeFileSync(path.join(parent2, 'run-0', LEDGER_FILE), JSON.stringify({ mode: 'real', spentMicros: Math.round((CAP_USD - SEARCH_LARGEST_USD - secondLargest * 1.01) * 1e6), reservedMicros: 0 }));
    const both = await runPair(() => NEVER_GOOD, { parent: parent2, drySearch });
    expect(both.bodies).toHaveLength(2);
    expect(both.out.ledger.notSent).toEqual([]);
  });

  it('a second try that fails leaves the pair refused for the first answer\'s reasons, and is counted as a call', async () => {
    let n = 0;
    const dryModel = async () => { n += 1; if (n === 1) return answerOf(NEVER_GOOD); throw new Error('socket hang up'); };
    const { out } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel });
    const [record] = out.pairRecords;
    expect(record.tries.map((t) => t.outcome)).toEqual(['refused', 'model_failed']);
    expect([record.outcome, record.fails]).toEqual(['refused', ['fact_name_not_in_source:Nowhere']]);
    expect(record.turn.ok).toBe(true); // the pair's turn is the one whose answer stands
    expect(out.summary.secondTries).toMatchObject({ asked: 1, notSentOrFailed: 1 });
    expect(out.ledger.calls).toBeGreaterThanOrEqual(2);
  });

  it('PLANTED: asks no second time once the run is halted: a first answer that cost more than its send was checked with ends the pair there', async () => {
    // a check refuses the first answer, and its cost halts the run (money.mjs: model_over_largest)
    const bodies = [];
    const dryModel = async (body) => { bodies.push(body); return answerOf(NEVER_GOOD, { input_tokens: 2_000_000, output_tokens: 10 }); };
    const { out } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel });
    const [record] = out.pairRecords;
    expect(out.ended).toBe('halted: model_over_largest');
    expect(bodies).toHaveLength(1);
    // no second try is asked: none is written down as "not sent", and none is counted
    expect(record.tries.map((t) => t.outcome)).toEqual(['refused']);
    expect([record.outcome, record.fails]).toEqual(['refused', ['fact_name_not_in_source:Nowhere']]);
    expect(out.ledger.notSent).toEqual([]);
    expect(out.summary.secondTries).toMatchObject({ asked: 0, passed: 0, notSentOrFailed: 0 });
    // the control: the same answer at a usual cost is asked about once more
    const usual = await runPair(() => NEVER_GOOD);
    expect(usual.bodies).toHaveLength(2);
    expect(usual.out.summary.secondTries).toMatchObject({ asked: 1 });
  });
});

describe('the list of 31 Dec 2026: the sentence and the reading are the list\'s, and a link refused before is not shown again', () => {
  const pair = order[5];
  const today = TODAY;
  const linkOf = async (p) => linkKeyOf((await madeUpSearch({ today })(searchBodyOf(p.ask, { today }))).results[0].url);

  it('PLANTED: a sentence of the list that fails a check of its own stops the run before anything is sent or made', async () => {
    const json = JSON.parse(readFileSync(LIST_FILE, 'utf8'));
    json.pairs.find((p) => p.id === pair.id).say = 'Nvidia chips fill data centers.';
    const broken = readList(JSON.stringify(json));
    const parent = tempParent();
    const drySearch = vi.fn(madeUpSearch({ today }));
    await expect(runConnections({ runTurn, prices: MODEL_PRICES, list: broken, now: () => NOW }, { mode: 'dry', parent, name: 'dry-1', log: () => {}, drySearch }))
      .rejects.toThrow(new RegExp(`the list's sentence for ${pair.id} fails say_names_company:NVDA; nothing was sent`));
    expect(drySearch).not.toHaveBeenCalled();
    expect(readdirSync(parent)).toEqual([]);
    // every sentence of the list as it stands passes: a whole run starts
    expect(run85).toBe(85);
  });
  const run85 = lookUpsOf(pairsOf(places)).length;

  it('PLANTED: the model is given the pair\'s sentence, and nothing of who uses whom', async () => {
    const bodies = [];
    const dryModel = async (body) => { bodies.push(body); return answerOf(GOOD); };
    const { out } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel });
    const user = String(bodies[0].messages[0].content);
    expect(user.split('\n')[2]).toBe(`The sentence: ${pair.say}`);
    expect(Object.keys(bodies[0].output_config.format.schema.properties)).toEqual(['shown', 'item', 'quote', 'fact', 'source']);
    // an answer that tries to write a sentence or a buyer of its own changes neither
    const pushy = async () => answerOf({ ...GOOD, say: 'The model wrote this.', buys: pair.uses === 'first' ? 'second' : 'first' });
    const again = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel: pushy });
    expect(again.out.pairRecords[0].row).toMatchObject({ say: evenShown(pair.say), buys: pair.uses });
    expect(out.pairRecords[0].row).toMatchObject({ say: evenShown(pair.say), buys: pair.uses });
    expect(again.out.pairRecords[0].maps.every((m) => m.fits)).toBe(true);
  });

  it('PLANTED: a link held out for a pair is dropped before the results are numbered: the model never sees it', async () => {
    const key = await linkOf(pair);
    expect(key).toMatch(/^made-up-times\.example\/deals\/[0-9a-f]{8}$/);
    const bodies = [];
    const dryModel = async (body) => { bodies.push(body); return answerOf(NO); };
    const { out } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel, leftOutLinks: { [pair.id]: [key] } });
    const [record] = out.pairRecords;
    expect(record.returned).toBe(8);
    expect(record.results.map((r) => [r.n, r.host])).toEqual([[1, 'sample-daily.example']]);
    expect(record.dropped[0]).toEqual({ host: 'made-up-times.example', why: 'refused_in_an_earlier_run' });
    expect(record.dropped).toHaveLength(7);
    const user = String(bodies[0].messages[0].content);
    expect(user).not.toContain('made-up-times');
    expect(user).not.toContain('Made Up Co buys sample parts');
    expect(user.split('\n').filter((line) => line.startsWith('{"n":'))).toHaveLength(1);
    expect(out.summary.leftOutLinks).toEqual({ pairs: 1, links: 1 });
    expect(out.summary.results.dropped.refused_in_an_earlier_run).toBe(1);
    expect(out.counts).toContain('Links held out because a reader of an earlier run refused them: 1, for 1 pairs.');
    // the control: without it the same pair is shown both pages
    const plain = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel: async () => answerOf(NO) });
    expect(plain.out.pairRecords[0].results.map((r) => r.host)).toEqual(['made-up-times.example', 'sample-daily.example']);
  });

  it('holds a link out for its own pair alone, and whatever its www, its last slash, its query or its mark', async () => {
    const other = order[6];
    const key = await linkOf(pair);
    // the link is held out for another pair: this pair is shown it
    const { out } = await dryRun({ pairIds: [pair.id], parts: 'pairs', dryModel: async () => answerOf(NO), leftOutLinks: { [other.id]: [key] } });
    expect(out.pairRecords[0].results.map((r) => r.host)).toEqual(['made-up-times.example', 'sample-daily.example']);
    // the same page under another spelling of its address is the same page
    const base = madeUpSearch({ today });
    for (const respell of [(u) => u.replace('https://', 'https://www.'), (u) => `${u}/`, (u) => `${u}?utm_source=made-up`, (u) => `${u}#part`]) {
      const drySearch = async (body) => { const found = await base(body); return { ...found, results: found.results.map((r, i) => (i === 0 ? { ...r, url: respell(r.url) } : r)) }; };
      const again = await dryRun({ pairIds: [pair.id], parts: 'pairs', drySearch, dryModel: async () => answerOf(NO), leftOutLinks: { [pair.id]: [key] } });
      expect(again.out.pairRecords[0].results.map((r) => r.host), respell('https://x.example/a')).toEqual(['sample-daily.example']);
    }
    // another page of the same site is another page
    const drySearch = async (body) => { const found = await base(body); return { ...found, results: found.results.map((r, i) => (i === 0 ? { ...r, url: `${r.url}-part-two` } : r)) }; };
    const elsewhere = await dryRun({ pairIds: [pair.id], parts: 'pairs', drySearch, dryModel: async () => answerOf(NO), leftOutLinks: { [pair.id]: [key] } });
    expect(elsewhere.out.pairRecords[0].results.map((r) => r.host)).toEqual(['made-up-times.example', 'sample-daily.example']);
  });

  describe('from the command, by the folder of an earlier run', () => {
    /** An earlier run's folder with one pair's row, and the two readers' score that refuses it on the questions given. */
    const earlierRun = async (parent, name, no) => {
      const { out } = await dryRun({ parent, name, pairIds: [pair.id], parts: 'pairs', dryModel: async () => answerOf(GOOD) });
      expect(out.pairRecords[0].outcome).toBe('row');
      mkdirSync(path.join(out.dir, 'readers'));
      writeFileSync(path.join(out.dir, 'readers', 'score.json'), JSON.stringify({ rows: [{ pair: pair.id, readers: [{ no, claims: [] }, { no: [], claims: [] }], out: no.length > 0, claimsOut: [], disagree: no.length > 0 }], companies: [] }));
      return out;
    };
    const commandRun = async (parent, env) => {
      const lines = [];
      const out = await main({ CN_OUT: 'dry-next', CN_PAIRS: pair.id, ...env }, (line) => lines.push(line), { readEnvFile: () => { throw new Error('a dry run reads no key file'); }, parent });
      return { out, lines };
    };

    it.each([['q1', 1], ['q5', 1], ['q2', 0], ['q3', 0], ['q4', 0]])('PLANTED: a row a reader refused on %s alone holds %i link out of the next run', async (question, held) => {
      const parent = tempParent();
      await earlierRun(parent, 'run-0', [question]);
      const { out, lines } = await commandRun(parent, { CN_REFUSED_FROM: 'run-0' });
      expect(lines[2]).toBe(`connections run: links held out, refused by a reader of run-0: ${held}, for ${held} pairs`);
      expect(out.pairRecords[0].results.map((r) => r.host)).toEqual(held ? ['sample-daily.example'] : ['made-up-times.example', 'sample-daily.example']);
      expect(out.summary.leftOutLinks).toEqual({ pairs: held, links: held });
    });

    it('holds nothing out for a row both readers passed, and nothing where no run is named', async () => {
      const parent = tempParent();
      await earlierRun(parent, 'run-0', []);
      const named = await commandRun(parent, { CN_REFUSED_FROM: 'run-0' });
      expect(named.out.summary.leftOutLinks).toEqual({ pairs: 0, links: 0 });
      const parent2 = tempParent();
      await earlierRun(parent2, 'run-0', ['q1']);
      const none = await commandRun(parent2, { CN_REFUSED_FROM: 'none' });
      expect(none.lines[2]).toBe('connections run: links held out, refused by a reader of no earlier run: 0, for 0 pairs');
      expect(none.out.pairRecords[0].results).toHaveLength(2);
    });

    it('PLANTED (the one reader\'s look of 31 Dec 2026): two earlier runs are named, and the links of both are held out, not the last one\'s alone', async () => {
      const parent = tempParent();
      await earlierRun(parent, 'run-0', ['q1']);
      const second = await earlierRun(parent, 'run-00', ['q5']);
      // the second earlier run's row stands on the other page the search finds for this pair
      const pageFile = path.join(second.dir, 'pairs', `${pair.id}.json`);
      const page = JSON.parse(readFileSync(pageFile, 'utf8'));
      const [one, other] = page.results.map((r) => r.url);
      expect(page.row.url).toBe(one);
      expect(other).not.toBe(one);
      writeFileSync(pageFile, JSON.stringify({ ...page, row: { ...page.row, url: other } }));
      const { out, lines } = await commandRun(parent, { CN_REFUSED_FROM: 'run-0,run-00' });
      expect(lines[2]).toBe('connections run: links held out, refused by a reader of run-0, run-00: 2, for 1 pairs');
      expect(out.summary.leftOutLinks).toEqual({ pairs: 1, links: 2 });
      // neither page is shown to the model again, so the pair has nothing to show
      expect(out.pairRecords[0]).toMatchObject({ outcome: 'no_usable_result', results: [] });
      expect(out.pairRecords[0].dropped.filter((d) => d.why === 'refused_in_an_earlier_run')).toHaveLength(2);
      // the control: each run alone holds out its own one link, and the other page is shown
      const parentOne = tempParent();
      await earlierRun(parentOne, 'run-0', ['q1']);
      const alone = await commandRun(parentOne, { CN_REFUSED_FROM: 'run-0' });
      expect(alone.out.pairRecords[0].results.map((r) => r.url)).toEqual([other]);
    });

    it('PLANTED: never reads the folder run-1, whatever it holds: the run is refused before anything is read or made', async () => {
      const parent = tempParent();
      await earlierRun(parent, 'run-1', ['q1']);
      const before = filesOf(path.join(parent, 'run-1'));
      await expect(commandRun(parent, { CN_REFUSED_FROM: 'run-1' })).rejects.toThrow(/the folder run-1 is the trial run's and is never read/);
      await expect(commandRun(parent, { CN_REFUSED_FROM: 'run-0,run-1' })).rejects.toThrow(/the folder run-1 is the trial run's and is never read/);
      expect(readdirSync(parent)).toEqual(['run-1']);
      expect(filesOf(path.join(parent, 'run-1'))).toEqual(before);
    });

    it('stops before anything is made when the named run\'s folder or its readers\' score is not there', async () => {
      const parent = tempParent();
      await expect(commandRun(parent, { CN_REFUSED_FROM: 'run-0' })).rejects.toThrow();
      const { out } = await dryRun({ parent, name: 'run-0', pairIds: [pair.id], parts: 'pairs', dryModel: async () => answerOf(GOOD) });
      expect(existsSync(path.join(out.dir, 'readers'))).toBe(false);
      await expect(commandRun(parent, { CN_REFUSED_FROM: 'run-0' })).rejects.toThrow();
      expect(readdirSync(parent)).toEqual(['run-0']);
    });
  });
});
