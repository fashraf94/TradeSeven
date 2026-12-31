// scripts/connections/run.test.js
//
// Connections, first build: the run. A real run is refused without the founder's go before a key is read; a dry run goes
// through all 100 pairs and all 28 places with no request sent; a whole run ends by itself when the first ten lookups
// give too few rows; the cap ends a run before the send that does not fit; the price vendor's text and the market
// values stay in the run's own place files; no key's value reaches a line or a page.

import { afterAll, afterEach, beforeAll, describe, it, expect, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MODEL_PRICES, runTurn } from '../../api/_utils/sharedResearch/modelTurn.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { DRY_KINDS, MADE_UP_EXTRACT, MADE_UP_FACT, MADE_UP_QUOTE, MADE_UP_SOURCE, madeUpAnswerOf, madeUpCompanyAnswerOf, madeUpModel, madeUpSayOf, madeUpSearch, madeUpVendor } from './fakes.mjs';
import { BIG_MAX, FIRST_LOOKUPS, SMALLER_MAX, companiesOf, fitsGroup, pairsOf, readList, runOrderOf } from './list.mjs';
import { CAP_USD, SEARCH_LARGEST_USD } from './money.mjs';
import { loadRun } from './readers.mjs';
import { KEY_NAMES, LEDGER_FILE, LOCK_FILE, VENDOR_ADDRESS_WORDS, takeRunLock } from './runtime.mjs';
import { FIRST_PASS_MIN, MODEL_TIMEOUT_MS, PARTS, askedOf, capLineOf, capOf, centralDayOf, clientSettingsOf, extraOf, main, partsFor, runConnections, vendorFactsOf, vendorReadOf } from './run.mjs';

// The rows that run a whole dry run take about a second alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const list = readList();
const { places, names } = list;
const placeOf = (id) => places.find((p) => p.id === id);
const order = runOrderOf(pairsOf(places));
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
const NO = Object.freeze({ shown: false, item: null, quote: null, buys: null, fact: null, say: null, source: null });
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
    return answerOf(asked <= passes ? madeUpAnswerOf(pairAsked(body), 5, placeOf) : NO);
  };
};

describe('the run\'s settings', () => {
  it('a run with nothing set is a dry run of both parts, under the build\'s own cap', () => {
    expect(askedOf({})).toEqual({ mode: 'dry', capUsd: 6, name: undefined, founderSaidGo: false, parts: 'both', wording: 1, pairIds: null, placeIds: null, extraFile: null });
    expect(PARTS).toEqual(['pairs', 'places', 'both']);
  });

  it('a real run without the founder\'s go is refused, and only the exact word counts', () => {
    expect(() => askedOf({ CN_MODE: 'real' })).toThrow(/a real run needs the founder's own typed "go"/);
    for (const word of ['YES', 'Yes', 'true', '1', 'go', ' yes', 'yes ', 'y', '']) expect(() => askedOf({ CN_MODE: 'real', CN_FOUNDER_SAID_GO: word })).toThrow(/founder's own typed "go"/);
    expect(askedOf({ CN_MODE: 'real', CN_FOUNDER_SAID_GO: 'yes', CN_OUT: 'run-1' })).toMatchObject({ mode: 'real', founderSaidGo: true, name: 'run-1' });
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

  it('reads the parts, the other search words and the ids for a run for the gaps', () => {
    expect(askedOf({ CN_PARTS: 'both', CN_WORDING: '2', CN_PAIRS: 'chips__memory, water__cooling', CN_PLACES: 'water', CN_EXTRA: 'extra.json' })).toMatchObject({
      parts: 'both', wording: 2, pairIds: ['chips__memory', 'water__cooling'], placeIds: ['water'], extraFile: 'extra.json',
    });
    expect(() => askedOf({ CN_PARTS: 'all' })).toThrow(/CN_PARTS must be pairs, places or both/);
    expect(() => askedOf({ CN_WORDING: '3' })).toThrow(/CN_WORDING must be 1 or 2/);
    expect(() => askedOf({ CN_PAIRS: 'a__b,a__b' })).toThrow(/CN_PAIRS names at least one id, each once/);
    expect(() => askedOf({ CN_PLACES: ' , ' })).toThrow(/CN_PLACES names at least one id/);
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
    const env = { CN_MODE: 'real', CN_FOUNDER_SAID_GO: 'yes', CN_OUT: 'run-1' };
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

  it('refuses a mode, a cap, a part or a wording it does not know, and a run of nothing', async () => {
    const deps = { runTurn, prices: MODEL_PRICES, list, now: () => NOW };
    const parent = tempParent();
    await expect(runConnections(deps, { mode: 'live', parent, name: 'x' })).rejects.toThrow(/the mode must be dry or real/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', capUsd: 7 })).rejects.toThrow(/never raised/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', parts: 'none' })).rejects.toThrow(/the parts must be/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', wording: 3 })).rejects.toThrow(/the wording must be 1 or 2/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', pairIds: ['no__such'] })).rejects.toThrow(/no pair no__such/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: 'x', placeIds: ['nowhere'] })).rejects.toThrow(/no place nowhere/);
    await expect(runConnections(deps, { mode: 'dry', parent, name: '../x' })).rejects.toThrow(/CN_OUT must name the run's folder/);
    expect(readdirSync(parent)).toEqual([]);
  });
});

describe('a dry run, whole', () => {
  let run;
  beforeAll(async () => { run = await dryRun(); }, 60_000);

  it('goes through all 100 pairs and all 28 places, and no request is sent', () => {
    const { out } = run;
    expect(out.ended).toBe('to_the_end');
    expect(out.halt).toBe(null);
    expect(out.pairRecords).toHaveLength(100);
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
    expect(companies).toBe(135);
    const placesAsked = out.placeRecords.filter((p) => p.turn !== null).length;
    expect(out.ledger).toMatchObject({ capUsd: 6, spentBeforeMicros: 0, spentMicros: 0, reservedMicros: 0, searches: 100, calls: 100 + placesAsked, vendorReads: companies, notSent: [] });
    expect(placesAsked).toBe(28);
  });

  it('gives each pair the outcome its made-up answer must have', () => {
    const expected = order.map((pair, i) => {
      const kind = DRY_KINDS[i % DRY_KINDS.length];
      if (kind === 'no') return 'not_shown';
      if (kind === 'quote_changed' || kind === 'fact_will' || kind === 'say_company') return 'refused';
      const { buys } = madeUpAnswerOf(pair, i, placeOf);
      return pair.rows.some((row) => fitsGroup(row, pair, buys)) ? 'row' : 'refused';
    });
    expect(run.out.pairRecords.map((r) => r.outcome)).toEqual(expected);
    const failsOf = (kind) => run.out.pairRecords.filter((_, i) => DRY_KINDS[i % DRY_KINDS.length] === kind).map((r) => r.fails);
    for (const fails of failsOf('quote_changed')) expect(fails).toEqual(['quote_not_in_source']);
    for (const fails of failsOf('fact_will')) expect(fails).toEqual(['fact_word:will']);
    for (const fails of failsOf('say_company')) expect(fails).toEqual(['say_names_company:NVDA']);
    for (const fails of failsOf('no_buyer')) expect(fails.every((f) => f === 'no_group_fits')).toBe(true);
    for (const fails of failsOf('good')) expect(fails).toEqual([]);
    expect(expected.filter((o) => o === 'row').length).toBeGreaterThanOrEqual(50);
  });

  it('starts with ten pairs from different places, and goes on because five of them gave a row', () => {
    const first = order.slice(0, FIRST_LOOKUPS);
    expect(new Set(first.flatMap((p) => [p.first, p.second])).size).toBe(2 * FIRST_LOOKUPS);
    expect(run.out.summary.pairs.firstLookups).toEqual({ of: 10, passed: run.out.pairRecords.slice(0, 10).filter((r) => r.outcome === 'row').length, needed: FIRST_PASS_MIN });
    expect(run.out.summary.pairs.firstLookups.passed).toBeGreaterThanOrEqual(FIRST_PASS_MIN);
  });

  it('keeps a living row whole: the sentence, the fact, the quote, the source, the page\'s day and its link', () => {
    const record = run.out.pairRecords.find((r) => r.outcome === 'row');
    const pair = order.find((p) => p.id === record.id);
    expect(record.row).toMatchObject({
      first: pair.first, second: pair.second, say: madeUpSayOf(placeOf(pair.first), placeOf(pair.second)), fact: MADE_UP_FACT, quote: MADE_UP_QUOTE, source: MADE_UP_SOURCE,
      day: '2026-04-30', item: 1, where: 'extract', extract: 0,
    });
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
    expect(run.out.summary.results).toEqual({ returned: 800, shown: 200, dropped: { no_day: 100, too_old: 100, site_forum: 100, site_video: 100, site_stock_tip: 100, site_social: 100 } });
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
      const { smaller, big, spare } = record.order;
      expect([...smaller, ...big, ...spare].sort()).toEqual(left.map((c) => c.symbol).sort());
      expect(smaller.length).toBeLessThanOrEqual(Math.min(SMALLER_MAX, left.filter((c) => c.side === 'smaller').length));
      expect(big.length).toBeLessThanOrEqual(BIG_MAX);
      expect(smaller.map(valueOf)).toEqual([...smaller.map(valueOf)].sort((a, b) => a - b)); // the smallest first
      expect(big.map(valueOf)).toEqual([...big.map(valueOf)].sort((a, b) => b - a)); // the biggest first
      for (const s of smaller) for (const b of [...big, ...spare]) expect(valueOf(s)).toBeLessThanOrEqual(valueOf(b));
      for (const s of spare) for (const b of big) expect(valueOf(s)).toBeLessThanOrEqual(valueOf(b));
    }
    expect(run.out.summary.places.companies.read).toBe(135);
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
    expect(JSON.parse(readFileSync(path.join(run.out.dir, LEDGER_FILE), 'utf8'))).toMatchObject({ mode: 'dry', name: 'dry-1', spentMicros: 0, spentUsd: 0, searches: 100 });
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
    expect(run.lines).toHaveLength(1 + 100 + 28);
    expect(run.lines[0]).toBe('connections run: real runs before this one: 0, which spent $0.0000 of the cap; left for this run: $6.0000');
    expect(run.lines[1]).toMatch(/^connections run: pair 1\/100 [a-z-]+__[a-z-]+: not_shown; shown 2 of 8 results; spent by this run \$0\.0000$/);
    expect(run.lines[2]).toMatch(/: refused \(quote_not_in_source\); shown 2 of 8 results/);
    expect(run.lines[101]).toMatch(/^connections run: place 1\/28 chips: \d of 6 companies left; smaller \d, big \d, spare (?:[A-Z ]+|none); changed sides /);
  });

  it('says the plain facts on its counts page', () => {
    const { counts, summary } = run.out;
    expect(counts).toMatch(/^# Connections run "dry-1": a DRY run, every answer made up, nothing sent\n/);
    expect(counts).toContain(`- The run's day: ${TODAY}. It ended: at its end.`);
    expect(counts).toContain(`- Pairs looked up: 100 of 100 (search wording 1). A row that passed code's checks: ${summary.pairs.outcomes.row}. The model's own no: 10. Refused by a check: ${summary.pairs.outcomes.refused}.`);
    expect(counts).toContain('- Places run: 28 of 28. Companies asked for: 135; read from the price vendor: 135;');
    expect(counts).toContain('- Requests that left this machine: 0. Refused by the guard: 0.');
    expect(counts).toContain('this run spent $0.0000');
    expect(summary.pairs.outcomes.row + summary.pairs.outcomes.refused + summary.pairs.outcomes.not_shown).toBe(100);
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
    expect(out.summary.pairs.notRun).toHaveLength(90);
    expect(out.summary.places.notRun).toHaveLength(28);
    expect(out.counts).toContain('It ended: by itself after the first lookups.');
    expect(out.counts).toContain('- The first lookups: 4 of 10 gave a row that passed (5 are needed to go on).');
    expect(out.counts).toContain('- Not run: pairs 90, places 28.');
    expect(lines).toHaveLength(1 + 10);
    expect(filesOf(out.dir).filter((f) => f.rel.startsWith('places/'))).toEqual([]);
  });

  it(`with ${FIRST_PASS_MIN} of the ten it goes on to the end`, async () => {
    const { out } = await dryRun({ dryModel: modelPassing(FIRST_PASS_MIN) });
    expect(out.ended).toBe('to_the_end');
    expect(out.pairRecords).toHaveLength(100);
    expect(out.placeRecords).toHaveLength(28);
    expect(out.summary.pairs.outcomes).toEqual({ row: 5, not_shown: 95 });
  }, 30_000);

  it('a row a check refused does not count as one that passed', async () => {
    // five answers, of which the made-up order's own kinds leave fewer than five standing
    const base = madeUpModel({ places });
    let asked = 0;
    const dryModel = async (body) => {
      if (isCompaniesTurn(body)) return base(body);
      asked += 1;
      const good = madeUpAnswerOf(pairAsked(body), 5, placeOf);
      return answerOf(asked <= 4 ? good : asked === 5 ? { ...good, say: 'This made-up line will not pass.' } : NO);
    };
    const { out } = await dryRun({ dryModel });
    expect(out.pairRecords.slice(0, 5).map((r) => r.outcome)).toEqual(['row', 'row', 'row', 'row', 'refused']);
    expect(out.ended).toBe('first_lookups');
  });

  it('a run for named pairs has no such rule, and a run of one part leaves the other alone', async () => {
    const pairIds = order.slice(20, 23).map((p) => p.id);
    const { out } = await dryRun({ pairIds, parts: 'pairs', dryModel: modelPassing(0), wording: 2 });
    expect(out.ended).toBe('to_the_end');
    expect(out.pairRecords.map((r) => [r.id, r.outcome, r.wording])).toEqual(pairIds.map((id) => [id, 'not_shown', 2]));
    expect(out.placeRecords).toEqual([]);
    expect(out.summary.pairs.firstLookups).toBe(null);
    expect(out.pairRecords[0].query).toMatch(/^A supply contract, an order or a named customer between /);
    const places2 = await dryRun({ parts: 'places', placeIds: ['water', 'chips'] });
    expect(places2.out.pairRecords).toEqual([]);
    expect(places2.out.placeRecords.map((p) => p.id)).toEqual(['water', 'chips']);
    expect(places2.out.ledger).toMatchObject({ searches: 0, vendorReads: 3 + 6 });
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
    expect(out.ledger).toMatchObject({ capUsd: 0.1, spentMicros: 60_000, searchMicros: 60_000, searches: 2, calls: 2, vendorReads: 0 });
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
    const dryModel = async (body) => {
      turns += 1;
      if (turns <= 2) throw new Error('socket hang up');
      return answerOf(madeUpAnswerOf(pairAsked(body), 5, placeOf));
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
    const dryVendor = async (symbol) => ({ General: { Description: `${symbol} makes sample parts for the dry run.` }, Highlights: { MarketCapitalization: 1e9 } });
    const failing = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor, dryModel: async () => { throw Object.assign(new Error('bad request'), { status: 400 }); } });
    expect(failing.out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual([['FLS', 'left_out', 'model_failed'], ['XYL', 'left_out', 'model_failed'], ['ECL', 'left_out', 'model_failed']]);
    expect(failing.out.ended).toBe('halted: model_400');
    const good = (symbol) => ({ symbol, belongs: true, does: 'Made-up sample parts', words: 'makes sample parts for the dry run' });
    const odd = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor, dryModel: async () => answerOf({ companies: [good('FLS'), good('FLS'), good('ECL'), good('ZZZZ')] }) });
    expect(odd.out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual([['FLS', 'left_out', 'answered_twice'], ['XYL', 'left_out', 'not_answered'], ['ECL', 'belongs', null]]);
    expect(odd.out.placeRecords[0].order).toMatchObject({ smaller: [], big: ['ECL'], spare: [] });
  });
});

describe('the companies of a place', () => {
  const VALUES = { MYRG: 3e9, PRIM: 7e9, IESC: 5e9, STRL: 9e9, PWR: 60e9, MTZ: 11e9, EME: 30e9, FIX: 20e9, XTRA: 1e9 };
  const dryVendor = async (symbol) => ({ General: { Description: `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: VALUES[symbol] } });
  const dryModel = async (body) => {
    const symbols = String(body.messages[0].content).split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l).symbol);
    return answerOf({ companies: symbols.map((symbol) => ({ symbol, belongs: true, does: 'Made-up power lines', words: 'builds made-up power lines for the dry run' })) });
  };

  it('puts the smallest three under smaller, the biggest four under big, and prints the one in between as a spare', async () => {
    const { out, lines } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor, dryModel });
    const record = out.placeRecords[0];
    expect(record.order).toEqual({ smaller: ['MYRG', 'IESC', 'PRIM'], big: ['PWR', 'EME', 'FIX', 'MTZ'], spare: ['STRL'], moved: [] });
    expect(record.companies.find((c) => c.symbol === 'MYRG')).toMatchObject({ outcome: 'belongs', does: 'Made-up power lines', side: 'smaller' });
    expect(lines.at(-1)).toBe('connections run: place 1/1 building-crews: 8 of 8 companies left; smaller 3, big 4, spare STRL; changed sides none; left out none');
    expect(out.counts).toContain('- Spares (left in between, not in the file): STRL in building-crews.');
    expect(out.summary.places.order).toEqual({ 'building-crews': { smaller: ['MYRG', 'IESC', 'PRIM'], big: ['PWR', 'EME', 'FIX', 'MTZ'] } });
  });

  it('prints every company that changed sides', async () => {
    const swapped = async (symbol) => ({ General: { Description: `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: symbol === 'PWR' ? 2e9 : symbol === 'MYRG' ? 70e9 : VALUES[symbol] } });
    const { out, lines } = await dryRun({ parts: 'places', placeIds: ['building-crews'], dryVendor: swapped, dryModel });
    expect(out.placeRecords[0].order).toEqual({ smaller: ['PWR', 'IESC', 'PRIM'], big: ['MYRG', 'EME', 'FIX', 'MTZ'], spare: ['STRL'], moved: [{ symbol: 'PWR', to: 'smaller' }, { symbol: 'MYRG', to: 'big' }] });
    expect(lines.at(-1)).toContain('changed sides PWR to smaller, MYRG to big;');
    expect(out.counts).toContain('- Companies that changed sides: PWR in building-crews, to smaller; MYRG in building-crews, to big.');
  });

  it('reads a company a later run adds to a place beside the list\'s own', async () => {
    const extra = extraOf({ water: [{ symbol: 'XTRA', name: ' Extra Co ' }] }, { places, onLists: (s) => s === 'XTRA' });
    expect(extra).toEqual({ water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', extra: true }] });
    const vendor = async (symbol) => ({ General: { Description: `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: { FLS: 8e9, XYL: 30e9, ECL: 70e9, XTRA: 1e9 }[symbol] } });
    const { out } = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor: vendor, dryModel, extra });
    expect(out.placeRecords[0].companies.map((c) => c.symbol)).toEqual(['FLS', 'XYL', 'ECL', 'XTRA']);
    expect(out.placeRecords[0].order).toEqual({ smaller: ['XTRA', 'FLS'], big: ['ECL', 'XYL'], spare: [], moved: [] });
  });

  it('holds an added company to its shape: a place of the list, a ticker on our lists, a name, and not one the place has', () => {
    const onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
    expect(extraOf(null, { places, onLists })).toEqual({});
    expect(extraOf({ water: [{ symbol: 'WTRG', name: 'Essential Utilities' }] }, { places, onLists: () => true })).toEqual({ water: [{ symbol: 'WTRG', name: 'Essential Utilities', side: 'smaller', extra: true }] });
    expect(() => extraOf([], { places, onLists })).toThrow(/must be given by place/);
    expect(() => extraOf({ nowhere: [] }, { places, onLists })).toThrow(/no place of the list/);
    expect(() => extraOf({ water: 'XYL' }, { places, onLists })).toThrow(/no place of the list/);
    expect(() => extraOf({ water: [{ symbol: 'NOSUCHTICKER', name: 'No Such' }] }, { places, onLists })).toThrow(/not on our lists, or has no name/);
    expect(() => extraOf({ water: [{ symbol: 'NVDA', name: ' ' }] }, { places, onLists })).toThrow(/not on our lists, or has no name/);
    expect(() => extraOf({ water: [{ symbol: 'XYL', name: 'Xylem' }] }, { places, onLists })).toThrow(/XYL is in water already/);
    expect(onLists('NVDA')).toBe(true);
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
    const vendor = async (symbol) => ({ General: { Description: symbol === 'FLS' ? null : `${symbol} builds made-up power lines for the dry run.` }, Highlights: { MarketCapitalization: symbol === 'XYL' ? null : 70e9 } });
    const model = async (body) => { bodies.push(body); return dryModel(body); };
    const { out } = await dryRun({ parts: 'places', placeIds: ['water'], dryVendor: vendor, dryModel: model });
    expect(out.placeRecords[0].companies.map((c) => [c.symbol, c.outcome, c.why])).toEqual([['FLS', 'left_out', 'no_description'], ['XYL', 'left_out', 'no_market_value'], ['ECL', 'belongs', null]]);
    expect(bodies).toHaveLength(1);
    expect(String(bodies[0].messages[0].content)).not.toMatch(/"symbol":"(FLS|XYL)"/);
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
      const dryModel = async (body) => {
        turns += 1;
        if (turns === 1) throw Object.assign(new Error(`invalid key ${KEY}`), { status: 500 });
        return answerOf(madeUpAnswerOf(pairAsked(body), 5, placeOf));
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
    const one = { symbol: 'XTRA', name: 'Extra Co' };
    expect(extraOf({ water: [one] }, { places, onLists })).toEqual({ water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', extra: true }] });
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
    expect(loadRun(out.dir, list).pairRecords).toHaveLength(1);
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
    const extra = { water: [{ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', extra: true }] };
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
    // the run itself refuses them too, whoever calls it, and makes no folder: not one of the 100 pairs is looked up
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
      expect(seen.length).toBeGreaterThanOrEqual(3); // two pairs and one place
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
