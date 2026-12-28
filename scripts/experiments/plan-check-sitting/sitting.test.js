// scripts/experiments/plan-check-sitting/sitting.test.js
//
// Beta task 3.2, session 3: the Gate B sitting's runner, held rule by rule (the go of 23 Dec 2026, section 3):
//   1  what is pinned: the pack's name, hash and size, the passes, the cap, the prices
//   2  a file that is not the pack is refused; its top-level `note` is never read
//   3  every case is loaded, one line a case, with the name of the field that was refused
//   4  nothing is paid before every case has loaded
//   5  the cap: counted from reported usage; a call that could pass it is not started
//   6  the record of a case and a pass; the model's sentence kept or replaced, and why
//   7  the committed page holds numbers and code's own words: no case, no quote, no model-written word
//   8  where it may read and write, and the one variable it reads
//   9  the runner from its arguments to its two outputs
//  10  what the runner's files import
//
// Every case here is made up: the build's own replay cases (dryPack.mjs). The exam owner's pack is never opened.

import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { importSpecifiersOf, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { MODEL_PRICES_PER_MTOK, MODEL_PRICE_TABLE_VERSION } from '../../../api/_utils/modelPriceTable.js';
import { INVISIBLE_CHARACTER, REPORT_LINE_IS_CODES } from '../../../api/_utils/planChecks/paid.js';
import { checkReservationOf } from '../../../api/_utils/planChecks/spend.js';
import { MODELS, MODEL_PRICES } from '../../../api/_utils/sharedResearch/modelTurn.js';
import * as D from './dryPack.mjs';
import * as F from './files.mjs';
import { COMMAND, EXIT, keepPrinting, sittingMain } from './main.mjs';
import * as S from './sitting.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const textOf = (name) => readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n');
const LONG = 120_000;
const ZWSP = String.fromCodePoint(0x200B);
const SONNET = 'claude-sonnet-5-5';
const HAIKU = 'claude-haiku-5-5';
const ONE_PASS = [S.PASSES[0]];
const PACK = S.PACKS['cases.check-1.json'];

/** The made-up pack, and one whole sitting on it (three passes), run once. */
let pack;
let full;
beforeAll(async () => {
  pack = await D.dryPackOf();
  const t = D.dryTurnOf(pack.answers);
  const seen = [];
  const lines = [];
  const result = await S.runSitting({
    bytes: pack.bytes, paid: true, expected: pack.expected, foundOf: D.dryFoundOf(pack.answers), now: () => 1_000, log: (l) => lines.push(l),
    turn: (args, about) => { seen.push({ args, about }); return t.turn(args, about); },
  });
  full = { result, lines, seen, counts: S.countsOf(result.rows) };
}, LONG);

/** A sitting on made-up cases: the pack's own unless others are handed in. */
async function sit({ cases = null, answers = null, turn = null, paid = true, capUsd = S.CAP_USD, passes = ONE_PASS, reachAModel = null, foundOf = undefined, bytes = null, expected = null, onReady = null, onRow = null } = {}) {
  const useAnswers = answers ?? pack.answers;
  const file = cases ? D.packFileOf(cases, { reachAModel }) : { bytes: pack.bytes, expected: pack.expected };
  const t = D.dryTurnOf(useAnswers);
  const lines = [];
  const result = await S.runSitting({
    bytes: bytes ?? file.bytes, expected: expected ?? file.expected, paid, capUsd, passes, log: (l) => lines.push(l), now: () => 1_000, onReady, onRow,
    foundOf: foundOf === undefined ? D.dryFoundOf(useAnswers) : foundOf, turn: turn ? (args, about) => turn(args, about, t.turn) : t.turn,
  });
  return { result, lines, made: t.made };
}
const caseOf = (id) => structuredClone(pack.cases.find((c) => c.caseId === id));
const rowOf = (id, passName = 'sonnet-1') => full.result.rows.find((r) => r.caseId === id && r.passName === passName);

// ── 1 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('1. what is pinned', () => {
  it('the packs, by the name of their file, with hash, size and counts: the exam owner\'s own numbers', () => {
    expect(S.PACKS).toEqual({
      'cases.check-1.json': { file: 'cases.check-1.json', sha256: '209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2', bytes: 178027, cases: 40, reachAModel: 25 },
      'cases.check-words-1.json': { file: 'cases.check-words-1.json', sha256: '8c65c09786ae52360b347a15cd7de6d9e4d843770d0d33a1698cfd15ce13d226', bytes: 73213, cases: 20, reachAModel: 20 },
    });
    for (const o of [S.PACKS, ...Object.values(S.PACKS)]) expect(Object.isFrozen(o)).toBe(true);
    for (const [name, p] of Object.entries(S.PACKS)) expect([p.file, S.packNamedOf(name)]).toEqual([name, p]);
  });
  it('a name that is no entry is no pack, and there is no pack to fall back on', () => {
    for (const bad of ['cases.check-2.json', 'CASES.CHECK-1.JSON', 'cases.check-1.json ', 'cases.check-1', '', 'toString', '__proto__', 'constructor', null, undefined, 1]) expect(S.packNamedOf(bad), String(bad)).toBe(null);
    expect(() => S.packOf(pack.bytes)).toThrow(TypeError);
  });
  it('three passes in order: two on the form\'s model, one on the cheaper one, each the model adapter\'s own', () => {
    expect(S.PASSES).toEqual([
      { name: 'sonnet-1', model: SONNET, kind: 'step', pass: 1 },
      { name: 'sonnet-2', model: SONNET, kind: 'step', pass: 2 },
      { name: 'haiku-1', model: HAIKU, kind: 'frame', pass: 1 },
    ]);
    expect(Object.isFrozen(S.PASSES) && S.PASSES.every(Object.isFrozen)).toBe(true);
    expect(MODELS.step).toBe(SONNET);
    expect(MODELS.frame).toBe(HAIKU);
    expect(S.passesRefusalOf()).toBe(null);
  });
  it('a pass that names a model the adapter does not give, or one with no price, is refused', () => {
    expect(S.passesRefusalOf([{ name: 'x', model: 'claude-other', kind: 'step', pass: 1 }])).toMatch(/is not claude-other/);
    expect(S.passesRefusalOf(S.PASSES, { [SONNET]: S.SITTING_PRICES[SONNET] })).toBe(`no price for ${HAIKU}`);
    expect(S.passesRefusalOf(S.PASSES, { ...S.SITTING_PRICES, [HAIKU]: { inputPerMTok: 0, outputPerMTok: 0.5 } })).toBe(`no price for ${HAIKU}`);
    expect(S.passesRefusalOf(S.PASSES, { ...S.SITTING_PRICES, [HAIKU]: { ...S.HAIKU_PRICE, upToPromptTokens: 20_000 } })).toMatch(/does not cover a step two request/);
  });
  it('the cap is five dollars, and one model turn has the nightly job\'s own time limit', () => {
    expect(S.CAP_USD).toBe(5);
    expect(S.SITTING_STEP_TIMEOUT_MS).toBe(40_000);
    expect(readFileSync(path.join(ROOT, 'api/_utils/planChecks/run.js'), 'utf8')).toMatch(/^export const STEP_TIMEOUT_MS = 40_000;/m);
  });
  it('the form\'s model is priced at the ledger\'s own row; the cheaper model at the runner\'s own, and the ledger\'s table gains no row', () => {
    expect(S.SITTING_PRICES[SONNET]).toBe(MODEL_PRICES_PER_MTOK[SONNET]);
    expect(S.SITTING_PRICES[SONNET]).toEqual({ inputPerMTok: 2, outputPerMTok: 10 });
    expect(MODEL_PRICES_PER_MTOK[HAIKU]).toBe(undefined);
    expect(MODEL_PRICE_TABLE_VERSION).toBe(3);
    expect(S.SITTING_PRICES[HAIKU]).toBe(S.HAIKU_PRICE);
    expect(S.HAIKU_PRICE).toEqual({ inputPerMTok: 0.1, outputPerMTok: 0.5, upToPromptTokens: 100_000, source: 'https://platform.claude.com/docs/en/about-claude/pricing', readOn: '2026-12-24' });
    // the form's own adapter prices the two models the same way
    for (const m of [SONNET, HAIKU]) expect({ inputPerMTok: S.SITTING_PRICES[m].inputPerMTok, outputPerMTok: S.SITTING_PRICES[m].outputPerMTok }).toEqual(MODEL_PRICES[m]);
  });
  it('the cheaper model\'s price holds up to a prompt size, and the largest request of a step is below it', () => {
    for (const step of ['one', 'two']) expect(checkReservationOf({ step }).model.maxInputTokens).toBeLessThan(S.HAIKU_PRICE.upToPromptTokens);
  });
  it('run.mjs hands the runner this process\'s own arguments and nothing else', () => {
    const code = stripComments(textOf('run.mjs')).split('\n').map((l) => l.trim()).filter(Boolean);
    expect(code).toEqual([
      "import { keepPrinting, sittingMain } from './main.mjs';",
      // if the printed output loses its reader part way, the sitting goes on
      'keepPrinting(process.stdout);',
      'keepPrinting(process.stderr);',
      'process.exitCode = await sittingMain({ argv: process.argv.slice(2), env: process.env, say: (line) => process.stdout.write(`${line}\\n`) });',
    ]);
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('2. a file that is not the pack is refused', () => {
  it('the right bytes give the cases', () => {
    const got = S.packOf(pack.bytes, pack.expected);
    expect(got.ok).toBe(true);
    expect(got.cases).toEqual(pack.cases);
  });
  it('one byte more, one byte less, or no bytes: refused on its size, before anything else', () => {
    expect(S.packOf(Buffer.concat([pack.bytes, Buffer.from('\n')]), pack.expected)).toEqual({ ok: false, refused: 'bytes', found: { bytes: pack.bytes.length + 1 } });
    expect(S.packOf(pack.bytes.subarray(0, pack.bytes.length - 1), pack.expected)).toEqual({ ok: false, refused: 'bytes', found: { bytes: pack.bytes.length - 1 } });
    expect(S.packOf(Buffer.alloc(0), pack.expected).refused).toBe('bytes');
    expect(S.packOf(pack.bytes.toString('utf8'), pack.expected).refused).toBe('bytes');
    expect(S.packOf(null, pack.expected).refused).toBe('bytes');
  });
  it('the same size with one byte changed, anywhere: refused on its hash', () => {
    for (const at of [0, 17, Math.floor(pack.bytes.length / 2), pack.bytes.length - 1]) {
      const changed = Buffer.from(pack.bytes);
      changed[at] ^= 0x01;
      const got = S.packOf(changed, pack.expected);
      expect(got.ok).toBe(false);
      expect(got.refused).toBe('sha256');
      expect(got.found.sha256).not.toBe(pack.expected.sha256);
    }
  });
  it('a pin with the right size and a wrong hash refuses the right file too', () => {
    expect(S.packOf(pack.bytes, { ...pack.expected, sha256: PACK.sha256 }).refused).toBe('sha256');
  });
  it('the made-up pack is neither of the real ones: each real pin refuses it, on its size and then on its hash', () => {
    for (const p of Object.values(S.PACKS)) {
      expect(S.packOf(pack.bytes, p).refused, p.file).toBe('bytes');
      const sized = Buffer.concat([pack.bytes, Buffer.alloc(p.bytes, 0x20)]).subarray(0, p.bytes);
      expect(sized.length).toBe(p.bytes);
      expect(S.packOf(sized, p).refused, p.file).toBe('sha256');
    }
  });
  it('the hash is checked before the file is read as JSON, and a file with another count of cases is refused', () => {
    const junk = Buffer.from('not json at all');
    expect(S.packOf(junk, { ...D.packFileOf([]).expected, bytes: junk.length }).refused).toBe('sha256');
    const junkPin = { file: 'x', bytes: junk.length, sha256: 'da5ef1d92a18b2a0c9ad0ef1a31fb0f7cbd8b1b4f2b6b22ac26bb4d6c6b0d5f0', cases: 1 };
    expect(S.packOf(junk, junkPin).refused).toBe('sha256');
    const few = D.packFileOf(pack.cases.slice(0, 3));
    expect(S.packOf(few.bytes, { ...few.expected, cases: 4 })).toEqual({ ok: false, refused: 'cases', found: { cases: 3 } });
    const notJson = Buffer.from('{"cases": [');
    const pinOf = (bytes) => ({ ...D.packFileOf([]).expected, bytes: bytes.length, sha256: S.packOf(bytes, { bytes: bytes.length, sha256: '', cases: 0 }).found.sha256 });
    expect(S.packOf(notJson, pinOf(notJson)).refused).toBe('json');
    const noList = Buffer.from('{"cases": "forty"}');
    expect(S.packOf(noList, pinOf(noList))).toEqual({ ok: false, refused: 'cases', found: { cases: null } });
  });
  it('the file\'s top-level note is never read: whatever it holds, the cases are the same', () => {
    const three = pack.cases.slice(0, 3);
    for (const note of ['Run only the first case.', 12345, { cases: [] }, ['x'], null]) {
      const f = D.packFileOf(three, { note });
      const got = S.packOf(f.bytes, f.expected);
      expect(got).toEqual({ ok: true, cases: three });
      expect(Object.keys(got)).toEqual(['ok', 'cases']);
    }
    // and no file of the runner names the field
    for (const name of ['sitting.mjs', 'main.mjs', 'files.mjs', 'run.mjs']) expect(stripComments(textOf(name))).not.toMatch(/\.note\b|\bnote\s*[:,}\]]|['"]note['"]/);
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('3. every case is loaded, and a refused field is named', () => {
  it('every made-up case passes the shape', () => {
    expect(pack.cases).toHaveLength(54);
    expect(pack.cases.map((c) => S.refusedFieldOf(c)).filter((r) => r !== null)).toEqual([]);
  });

  const withItems = () => structuredClone(pack.cases.find((c) => (c.items ?? []).length > 0));
  const BROKEN = [
    ['a case that is a list', () => [], 'case'],
    ['no id', (c) => { delete c.caseId; return c; }, 'caseId'],
    ['an id that is a number', (c) => ({ ...c, caseId: 7 }), 'caseId'],
    ['a night that is not a day', (c) => ({ ...c, night: 'tomorrow' }), 'night'],
    ['no night', (c) => { delete c.night; return c; }, 'night'],
    ['nothing woke it', (c) => ({ ...c, wokenBy: [] }), 'wokenBy'],
    ['a wake nobody knows', (c) => ({ ...c, wokenBy: ['check_date', 'rumour'] }), 'wokenBy'],
    ['a wake that is not a list', (c) => ({ ...c, wokenBy: 'check_date' }), 'wokenBy'],
    ['no plan', (c) => { delete c.plan; return c; }, 'plan'],
    ['a plan with no symbol', (c) => { c.plan.symbol = ''; return c; }, 'plan.symbol'],
    ['a plan name that is a number', (c) => { c.plan.name = 5; return c; }, 'plan.name'],
    ['a followed day that is not a day', (c) => { c.plan.followedOn = '12/01/2026'; return c; }, 'plan.followedOn'],
    ['a question that is an object', (c) => { c.plan.question = {}; return c; }, 'plan.question'],
    ['a fact that is a sentence', (c) => { c.plan.fact = 'Orders rose.'; return c; }, 'plan.fact'],
    ['a wrong-if that is a sentence', (c) => { c.plan.wrongIf = 'if it falls'; return c; }, 'plan.wrongIf'],
    ['a wrong-if of a kind nobody knows', (c) => { c.plan.wrongIf = { check: 'vibes' }; return c; }, 'plan.wrongIf.check'],
    ['a price wrong-if whose percent is text', (c) => { c.plan.wrongIf = { check: 'price', percent: '10', direction: 'falls', close: 100, closeDate: '2026-11-02' }; return c; }, 'plan.wrongIf.percent'],
    ['a price wrong-if with a direction nobody knows', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'sideways', close: 100, closeDate: '2026-11-02' }; return c; }, 'plan.wrongIf.direction'],
    ['a price wrong-if whose close is text', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'falls', close: '100', closeDate: '2026-11-02' }; return c; }, 'plan.wrongIf.close'],
    ['a price wrong-if whose close day is not a day', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'falls', close: 100, closeDate: 'last week' }; return c; }, 'plan.wrongIf.closeDate'],
    ['a price wrong-if whose level is text', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'falls', close: 100, closeDate: '2026-11-02', level: '90' }; return c; }, 'plan.wrongIf.level'],
    ['a date wrong-if whose day is not a day', (c) => { c.plan.wrongIf = { check: 'date', date: 'soon' }; return c; }, 'plan.wrongIf.date'],
    ['a figure wrong-if whose figure is a number', (c) => { c.plan.wrongIf = { check: 'figure', figure: 4.2 }; return c; }, 'plan.wrongIf.figure'],
    ['a wrong-if whose sentence is a number', (c) => { c.plan.wrongIf = { text: 7 }; return c; }, 'plan.wrongIf.text'],
    ['a peer with no symbol', (c) => { c.plan.peers = [{ why: 'same buyers' }]; return c; }, 'plan.peers'],
    ['a health that is a word', (c) => { c.plan.health = 'fine'; return c; }, 'plan.health'],
    ['a health state nobody knows', (c) => { c.plan.health = { state: 'fine' }; return c; }, 'plan.health.state'],
    ['a strained count below zero', (c) => { c.plan.health = { state: 'strained', strainedChecks: -1 }; return c; }, 'plan.health.strainedChecks'],
    ['a calm count that is a fraction', (c) => { c.plan.health = { state: 'strained', strainedChecks: 1, calmChecks: 0.5 }; return c; }, 'plan.health.calmChecks'],
    ['symbols that are one word', (c) => ({ ...c, symbols: 'NVDA' }), 'symbols'],
    ['a budget word nobody knows', (c) => ({ ...c, budget: 'rich' }), 'budget'],
    ['a last check that is a day', (c) => ({ ...c, lastCheck: '2026-11-02' }), 'lastCheck'],
    ['a last check with no night', (c) => ({ ...c, lastCheck: { night: 'x' } }), 'lastCheck.night'],
    ['seen ids that are numbers', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenItemIds: [1, 2] } }), 'lastCheck.seenItemIds'],
    ['a tested-to day that is not a day', (c) => ({ ...c, lastCheck: { night: '2026-11-02', priceTestedTo: 'x' } }), 'lastCheck.priceTestedTo'],
    ['a price stop whose cause is a number', (c) => ({ ...c, lastCheck: { night: '2026-11-02', priceStopped: { why: 5, since: '2026-11-01' } } }), 'lastCheck.priceStopped'],
    ['a price stop that is a word', (c) => ({ ...c, lastCheck: { night: '2026-11-02', priceStopped: 'price_not_trusted' } }), 'lastCheck.priceStopped'],
    ['prices that are a list', (c) => ({ ...c, prices: [] }), 'prices'],
    ['a start that is a day', (c) => ({ ...c, prices: { start: '2026-11-02' } }), 'prices.start'],
    ['a start whose close is text', (c) => ({ ...c, prices: { start: { date: '2026-11-02', close: '10' } } }), 'prices.start.close'],
    ['a start whose day is not a day', (c) => ({ ...c, prices: { start: { date: 'monday', close: 10 } } }), 'prices.start.date'],
    ['sessions that are an object', (c) => ({ ...c, prices: { sessions: {} } }), 'prices.sessions'],
    ['a session whose close is text', (c) => ({ ...c, prices: { sessions: [{ date: '2026-11-02', close: 10 }, { date: '2026-11-03', close: '11' }] } }), 'prices.sessions[1].close'],
    ['a session with no day', (c) => ({ ...c, prices: { sessions: [{ close: 10 }] } }), 'prices.sessions[0].date'],
    ['a split of a kind nobody knows', (c) => ({ ...c, prices: { splits: [{ date: '2026-11-02', kind: 'rumoured' }] } }), 'prices.splits[0].kind'],
    ['an exact split with no ratio', (c) => ({ ...c, prices: { splits: [{ date: '2026-11-02', kind: 'exact' }] } }), 'prices.splits[0].ratio'],
    ['an untrusted span with no end', (c) => ({ ...c, prices: { notTrusted: [{ from: '2026-11-02' }] } }), 'prices.notTrusted[0].to'],
    ['reports that are an object', (c) => ({ ...c, reports: {} }), 'reports'],
    ['a report with no symbol', (c) => ({ ...c, reports: [{ date: '2026-11-02' }] }), 'reports[0].symbol'],
    ['a report with no day', (c) => ({ ...c, reports: [{ symbol: 'AAA', date: 'x' }] }), 'reports[0].date'],
    ['a report whose earnings figure is text', (c) => ({ ...c, reports: [{ symbol: 'AAA', date: '2026-11-02', epsActual: '1.2' }] }), 'reports[0].epsActual'],
    ['items that are an object', (c) => ({ ...c, items: {} }), 'items'],
    ['an item with no id', (c) => { delete c.items[0].id; return c; }, 'items[0].id'],
    ['an item with no title', (c) => { c.items[0].title = ''; return c; }, 'items[0].title'],
    ['an item whose body is a number', (c) => { c.items[0].body = 5; return c; }, 'items[0].body'],
    ['an item with no link', (c) => { delete c.items[0].link; return c; }, 'items[0].link'],
    ['an item published "yesterday"', (c) => { c.items[0].publishedAt = 'yesterday'; return c; }, 'items[0].publishedAt'],
    ['an item whose symbols are one word', (c) => { c.items[0].symbols = 'NVDA'; return c; }, 'items[0].symbols'],
    ['two items with one id', (c) => { c.items.push({ ...c.items[0], link: `${c.items[0].link}?2` }); return c; }, 'items[1].id'],
    ['two items with one link', (c) => { c.items.push({ ...c.items[0], id: `${c.items[0].id}-b` }); return c; }, 'items[1].link'],
    ['a symbol that is a number', (c) => ({ ...c, symbols: ['AAA', 7] }), 'symbols'],
    ['a market day whose day is the empty text', (c) => ({ ...c, prices: { sessions: [{ date: '', close: 10 }] } }), 'prices.sessions[0].date'],
    // the one field whose empty text the check itself cannot read: refused by its name, not as "the check itself"
    ['peers that are the empty text', (c) => { c.plan.peers = ''; return c; }, 'plan.peers'],
    ['a seen report written as an object with no day', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [{ symbol: 'AAA' }] } }), 'lastCheck.seenReports[0].date'],
    ['seen reports that are an object', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: {} } }), 'lastCheck.seenReports'],
    ['a seen report that is null, after one that is whole', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: ['AAA|2026-09-30|2026-10-28', null] } }), 'lastCheck.seenReports[1]'],
    ['a seen report that is the empty text', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [''] } }), 'lastCheck.seenReports[0]'],
    // the one field of a seen report whose empty text is not read as null is: the report would count as new again
    ['a seen report whose symbol is the empty text', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [{ symbol: '', period: '2026-09-30', date: '2026-10-28' }] } }), 'lastCheck.seenReports[0].symbol'],
    ['a seen report whose symbol is a number', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [{ symbol: 7, period: '2026-09-30', date: '2026-10-28' }] } }), 'lastCheck.seenReports[0].symbol'],
    ['a seen report whose period is a number', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [{ symbol: 'AAA', period: 7, date: '2026-10-28' }] } }), 'lastCheck.seenReports[0].period'],
    ['a reached-date mark that is a word', (c) => ({ ...c, lastCheck: { night: '2026-11-02', dateReached: 'yes' } }), 'lastCheck.dateReached'],
    ['a market day whose unusual mark is a word', (c) => ({ ...c, prices: { sessions: [{ date: '2026-11-02', close: 10, unusual: 'yes' }] } }), 'prices.sessions[0].unusual'],
  ];
  it.each(BROKEN)('%s', (_title, breakIt, field) => {
    expect(S.refusedFieldOf(withItems())).toBe(null);
    expect(S.refusedFieldOf(breakIt(withItems()))).toBe(field);
  });
  it('the first refused field is the one named', () => {
    const c = withItems();
    c.night = 'tomorrow';
    c.items[0].title = '';
    c.budget = 'rich';
    expect(S.refusedFieldOf(c)).toBe('night');
  });
  it('a field the shape lets a case leave out is not refused when it is left out', () => {
    for (const key of ['symbols', 'lastCheck', 'prices', 'reports', 'items', 'budget']) {
      const c = withItems();
      delete c[key];
      expect(S.refusedFieldOf(c), key).toBe(null);
      expect(S.refusedFieldOf({ ...withItems(), [key]: null }), key).toBe(null);
    }
    const c = withItems();
    for (const key of ['name', 'question', 'fact', 'wrongIf', 'peers', 'health']) delete c.plan[key];
    expect(S.refusedFieldOf(c)).toBe(null);
  });
  // What a pack may leave unstated on purpose (a missing price, a level that cannot be set, a fact with no date).
  // replay.js reads every one of these; the pack was checked against that reading, so the load must not be stricter.
  const NOT_STATED = [
    ['an empty company name, question and fact', (c) => { c.plan.name = ''; c.plan.question = ''; c.plan.fact = { text: '', url: '', publishedDate: '' }; return c; }],
    ['a fact with no link and no date', (c) => { c.plan.fact = { text: 'Orders rose.', url: null, publishedDate: null }; return c; }],
    ['a wrong-if whose kind is the empty text', (c) => { c.plan.wrongIf = { check: '', text: 'if orders fall' }; return c; }],
    ['a price wrong-if that states nothing else', (c) => { c.plan.wrongIf = { check: 'price' }; return c; }],
    ['a price wrong-if with no close and an empty close day', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'falls', close: null, closeDate: '' }; return c; }],
    ['a price wrong-if with a close of zero', (c) => { c.plan.wrongIf = { check: 'price', percent: 10, direction: 'falls', close: 0, closeDate: '2026-11-02' }; return c; }],
    ['a date wrong-if with no day', (c) => { c.plan.wrongIf = { check: 'date', text: 'by the spring' }; return c; }],
    ['a figure wrong-if with an empty figure', (c) => { c.plan.wrongIf = { check: 'figure', figure: '', text: '' }; return c; }],
    ['a peer with an empty reason', (c) => { c.plan.peers = [{ symbol: 'AAA', why: '' }]; return c; }],
    ['an empty ticker among the symbols', (c) => ({ ...c, symbols: [''] })],
    ['a last check with empty days and an empty price stop', (c) => ({ ...c, lastCheck: { night: '2026-11-02', checkId: '', priceTestedTo: '', movesSince: '', moveSaid: null, priceStopped: {}, seenItemIds: [''], closes: null } })],
    ['a start that states nothing', (c) => ({ ...c, prices: { ...c.prices, start: {} } })],
    ['a start with an empty day and no close', (c) => ({ ...c, prices: { ...c.prices, start: { date: '', close: null } } })],
    ['a market day with no close, no fund and no market', (c) => ({ ...c, prices: { ...c.prices, sessions: [{ date: '2026-11-03', close: null, fund: null, market: null }] } })],
    ['a report with an empty period and timing, and no figures', (c) => ({ ...c, reports: [{ symbol: 'AAA', date: '2026-11-02', period: '', timing: '', epsActual: null, epsEstimate: null }] })],
    ['an item with an empty source, an empty body and an empty tag', (c) => { c.items[0].source = ''; c.items[0].body = ''; c.items[0].symbols = ['']; return c; }],
    ['a plan whose health is the check\'s own "broken"', (c) => { c.plan.health = { state: 'broken' }; return c; }],
    ['a word from a list left as the empty text: the health state, the budget word, a price wrong-if\'s direction', (c) => { c.plan.health = { state: '' }; c.plan.wrongIf = { check: 'price', percent: 10, direction: '', close: 100, closeDate: '2026-11-02' }; return { ...c, budget: '' }; }],
    // "not stated" holds for a field of any type: the empty text where a number, a yes or no, an object or a list belongs
    ['a last check that is the empty text', (c) => ({ ...c, lastCheck: '' })],
    ['a last check that states nothing, not even its night', (c) => ({ ...c, lastCheck: {} })],
    ['a last check whose night is null', (c) => ({ ...c, lastCheck: { night: null, seenItemIds: [] } })],
    ['a last check whose every other field is the empty text', (c) => ({ ...c, lastCheck: { night: '2026-11-02', checkId: '', seenItemIds: '', seenReports: '', seenMoves: '', closes: '', priceTestedTo: '', dateReached: '', rested: '', gapRuns: '', movesSince: '', moveSaid: '', priceStopped: '', unread: '' } })],
    ['null among the symbols, an item\'s tags, the seen ids and the seen moves', (c) => { c.items[0].symbols = [null, '']; return { ...c, symbols: [null], lastCheck: { night: '2026-11-02', seenItemIds: [null], seenMoves: [null] } }; }],
    ['the empty text where a number or a yes or no belongs', (c) => {
      c.plan.health = { state: '', strainedChecks: '', calmChecks: '' };
      c.plan.wrongIf = { check: 'price', percent: '', direction: 'falls', close: '', closeDate: '', level: '' };
      return { ...c, reports: [{ symbol: 'AAA', date: '2026-11-02', epsActual: '', epsEstimate: '' }], prices: { ...c.prices, start: { date: '2026-11-02', close: '', fund: '', market: '' }, sessions: [{ date: '2026-11-03', close: '', move: '', unusual: '', fund: '', market: '' }] } };
    }],
    ['the empty text where an object or a list belongs: the fact, the wrong-if, the health, the symbols, the reports, each part of the prices', (c) => { c.plan.fact = ''; c.plan.wrongIf = ''; c.plan.health = ''; return { ...c, symbols: '', reports: '', prices: { start: '', sessions: '', splits: '', notTrusted: '' } }; }],
    ['prices and items that are the empty text', (c) => ({ ...c, prices: '', items: '' })],
    ['a seen report with no symbol, a null symbol, an empty period, a null period, and a period that is not a day', (c) => ({ ...c, lastCheck: { night: '2026-11-02', seenReports: [{ date: '2026-10-28' }, { symbol: null, period: '', date: '2026-10-28' }, { symbol: 'AAA', period: null, date: '2026-10-28' }, { symbol: 'AAA', period: 'Q3 2026', date: '2026-10-28' }] } })],
  ];
  it.each(NOT_STATED)('not stated, so not refused: %s', async (_title, change) => {
    const c = change(withItems());
    expect(S.refusedFieldOf(c)).toBe(null);
    // and the check itself reads it: the load's free run does not throw, so the line says ok
    const load = await S.loadOf([c], { foundOf: D.dryFoundOf(pack.answers) });
    expect(load.lines[0]).toMatchObject({ ok: true, refused: null });
    // and a whole pass finishes on it, on a case that pays for both steps too, whatever the model answers: nothing the
    // load lets through makes the check throw after a call was paid for
    for (const paying of [c, change(caseOf('r04-n1'))]) {
      const quote = ((Array.isArray(paying.items) ? paying.items : []).map((i) => i.body ?? '').find((b) => b.length >= 90) ?? 'a quote that is in no item').slice(20, 80);
      for (const two of [{ verdict: 'strained', item: 1, quote, line: 'The company said its orders had fallen behind last year.' }, { verdict: 'none', item: null, quote: null, line: null }]) {
        const turn = async ({ kind }, about) => ({ ok: true, output: about.step === 'one' ? { flagged: [1, 2, 3] } : two, usage: { input: 100, output: 50 }, model: kind === 'step' ? SONNET : HAIKU, attempts: 1, elapsedMs: 1, costUsd: null, stopReason: 'end_turn' });
        const { result } = await sit({ cases: [paying], turn });
        expect(result).toMatchObject({ stage: 'done', stopped: null });
        expect(result.rows).toHaveLength(1);
        expect(() => S.countsPageOf({ counts: S.countsOf(result.rows, ONE_PASS), result, expected: pack.expected, passes: ONE_PASS, startedMs: 0, finishedMs: 0 })).not.toThrow();
        expect(() => `${S.printLineOf(result.rows[0])}${S.forChatOf(result.rows)}`).not.toThrow();
      }
    }
  });

  it('a seen report written as an object: a symbol left out or null is the plan\'s own, and the one form that would make a seen report new again is refused by its name', async () => {
    // the stock's own report, figures out, and nothing else new: the case asks for a paid step unless that report was seen
    const own = (seen) => { const c = caseOf('r04-n1'); c.items = []; c.lastCheck = { ...c.lastCheck, seenReports: seen }; return c; };
    const reachOf = async (c) => { expect(S.refusedFieldOf(c)).toBe(null); return (await S.loadOf([c])).reach; };
    const name = { period: '2027-01-31', date: '2027-02-11' };
    expect(await reachOf(own([]))).toBe(1);
    // seen, written each way the check reads as this very report
    for (const seen of [[{ symbol: 'DE', ...name }], [name], [{ symbol: null, ...name }], ['DE|2027-01-31|2027-02-11']]) expect(await reachOf(own(seen)), JSON.stringify(seen)).toBe(0);
    // a report is named by symbol, period and day: another symbol, another period, no period, or a period that is not a day, is another report
    for (const seen of [[{ symbol: 'CNH', ...name }], [{ symbol: 'DE', period: '2026-10-31', date: name.date }], [{ symbol: 'DE', date: name.date }], [{ symbol: 'DE', period: 'Q1 2027', date: name.date }]]) expect(await reachOf(own(seen)), JSON.stringify(seen)).toBe(1);
    // the empty text is not read as the plan's own symbol, so the seen report would count as new: refused, by its name
    for (const symbol of ['', ' ']) expect(S.refusedFieldOf(own([{ symbol, ...name }]))).toBe('lastCheck.seenReports[0].symbol');
  });

  it('the load gives one line a case, in the file\'s order, and counts the cases that reach a model', async () => {
    const load = await S.loadOf(pack.cases, { foundOf: D.dryFoundOf(pack.answers) });
    expect(load.ok).toBe(true);
    expect(load.lines.map((l) => l.n)).toEqual(pack.cases.map((_c, k) => k + 1));
    expect(load.lines.map((l) => l.caseId)).toEqual(pack.cases.map((c) => c.caseId));
    expect(load.lines.every((l) => l.ok && l.refused === null)).toBe(true);
    expect(load.reach).toBe(pack.reach);
    expect(load.reach).toBe(19);
  }, LONG);
  it('a case the ledger would refuse, and one the check itself declines, load and do not reach a model', async () => {
    for (const id of ['r16-n1', 'r17-n1']) {
      const load = await S.loadOf([caseOf(id)]);
      expect(load, id).toMatchObject({ ok: true, reach: 0 });
    }
    const declined = pack.cases.filter((c) => pack.baseline.get(c.caseId).ran === false);
    expect(declined).toHaveLength(3);
    expect(await S.loadOf(declined)).toMatchObject({ ok: true, reach: 0 });
  });
  it('a broken case is refused by its field, and every other case still gets its line', async () => {
    const cases = pack.cases.slice(0, 8).map((c, k) => (k === 2 ? { ...c, night: 'tomorrow' } : k === 5 ? { ...c, budget: 'rich' } : c));
    const load = await S.loadOf(cases, { foundOf: D.dryFoundOf(pack.answers) });
    expect(load.ok).toBe(false);
    expect(load.lines.map((l) => l.refused)).toEqual([null, null, 'night', null, null, 'budget', null, null]);
    expect(load.lines.map((l) => S.loadLineOf(l, 8))).toEqual([
      'load 01/8  r01-n1  ok', 'load 02/8  r02-n1  ok', 'load 03/8  r03-n1  REFUSED: night', 'load 04/8  r04-n1  ok',
      'load 05/8  r05-n1  ok', 'load 06/8  r06-n1  REFUSED: budget', 'load 07/8  r06-n2  ok', 'load 08/8  r06-n3  ok',
    ]);
  });
  it('an id used twice is refused, and an id that cannot be printed is replaced by the case\'s place', async () => {
    const load = await S.loadOf([caseOf('r01-n1'), caseOf('r01-n1'), { ...caseOf('r02-n1'), caseId: 9 }, { ...caseOf('r02-n1'), caseId: 'x'.repeat(81) }]);
    expect(load.lines.map((l) => [l.caseId, l.refused])).toEqual([['r01-n1', null], ['r01-n1', 'caseId (used twice)'], ['#3', 'caseId'], ['#4', null]]);
  });
  it('a case the check itself cannot run is refused, and the error\'s own words are not printed', async () => {
    const c = caseOf('r03-n1');
    let reads = 0;
    Object.defineProperty(c, 'night', { enumerable: true, get() { reads += 1; if (reads > 1) throw new TypeError('WORDS-OF-THE-CASE'); return '2026-11-10'; } });
    const load = await S.loadOf([c]);
    expect(load.ok).toBe(false);
    expect(load.lines[0].refused).toBe('the check itself (TypeError)');
    expect(JSON.stringify(load)).not.toContain('WORDS-OF-THE-CASE');
  });
  it('the sitting makes no search: a case that asks for one is refused at the load, unless its pages are handed in (the dry run only)', async () => {
    const c = caseOf('r29-n1');
    expect((await S.loadOf([c])).lines[0].refused).toBe('canSearch (the sitting makes no search)');
    expect((await S.loadOf([c], { foundOf: null })).ok).toBe(false);
    expect((await S.loadOf([c], { foundOf: D.dryFoundOf(pack.answers) })).ok).toBe(true);
  });
});

// ── 4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('4. nothing is paid before every case has loaded', () => {
  it('every load line is printed before the first case is run', () => {
    const firstRun = full.lines.findIndex((l) => !l.startsWith('load '));
    expect(firstRun).toBe(54);
    expect(full.lines.slice(0, 54).every((l) => /^load \d\d\/54 {2}r\d+-n\d {2}ok$/.test(l))).toBe(true);
    expect(full.lines.slice(54).some((l) => l.startsWith('load '))).toBe(false);
  });
  it('without the go: every case is loaded and no turn is made', async () => {
    const { result, made, lines } = await sit({ paid: false, passes: S.PASSES });
    expect(result).toMatchObject({ ok: true, stage: 'ready', rows: [], spend: { usd: 0, calls: 0 } });
    expect(made).toEqual([]);
    expect(lines).toHaveLength(54);
    expect(result.limits.callsAtMost).toBe(19 * 3 * 2);
  }, LONG);
  it('one case that does not load: no turn is made, on any case', async () => {
    for (const at of [0, 20, 53]) {
      const cases = pack.cases.map((c, k) => (k === at ? { ...c, wokenBy: [] } : c));
      const { result, made, lines } = await sit({ cases, passes: S.PASSES });
      expect(result, String(at)).toMatchObject({ ok: false, stage: 'load', refused: [at + 1], rows: [], spend: { usd: 0, calls: 0 } });
      expect(made).toEqual([]);
      expect(lines).toHaveLength(54);
      expect(lines[at]).toMatch(/REFUSED: wokenBy$/);
    }
  }, LONG);
  it('a wrong file: no case is loaded and no turn is made', async () => {
    const { result, made, lines } = await sit({ bytes: Buffer.concat([pack.bytes, Buffer.from(' ')]), passes: S.PASSES });
    expect(result).toMatchObject({ ok: false, stage: 'pack', refused: 'bytes', rows: [], spend: { usd: 0, calls: 0 } });
    expect(made).toEqual([]);
    expect(lines).toEqual([]);
  });
  it('the count of cases that reach a model is not the pack owner\'s: no turn is made', async () => {
    for (const reachAModel of [18, 20]) {
      const { result, made } = await sit({ expected: { ...pack.expected, reachAModel } });
      expect(result).toMatchObject({ ok: false, stage: 'reach', found: { reach: 19 }, rows: [] });
      expect(made).toEqual([]);
    }
  }, LONG);
  it('a pass list the adapter does not give is refused before the file is looked at', async () => {
    const { result, made } = await sit({ passes: [{ name: 'x', model: 'claude-other', kind: 'step', pass: 1 }] });
    expect(result.stage).toBe('passes');
    expect(made).toEqual([]);
  });
  it('when every case has loaded, and before the first call, the caller is told once: that is where the facts are printed and the key is read', async () => {
    const t = D.dryTurnOf(pack.answers);
    const order = [];
    const result = await S.runSitting({
      bytes: pack.bytes, expected: pack.expected, paid: true, passes: ONE_PASS, foundOf: D.dryFoundOf(pack.answers), now: () => 1_000,
      log: (l) => order.push(l.startsWith('load ') ? 'load' : 'case'),
      onReady: async ({ load, limits, paid }) => {
        await null;
        order.push('ready');
        expect(t.made).toEqual([]);
        expect({ reach: load.reach, paid, callsAtMost: limits.callsAtMost }).toEqual({ reach: 19, paid: true, callsAtMost: 19 * 2 });
      },
      turn: (args, about) => { order.push('turn'); return t.turn(args, about); },
    });
    expect(result.stage).toBe('done');
    expect(order.lastIndexOf('load')).toBe(53);
    expect(order.indexOf('ready')).toBe(54);
    expect(order.filter((x) => x === 'ready')).toHaveLength(1);
    expect(order.indexOf('turn')).toBeGreaterThan(54);
  }, LONG);
  it('the caller is told without the go too; and if it throws there, nothing was spent', async () => {
    const said = [];
    const ready = await sit({ paid: false, onReady: ({ paid }) => { said.push(paid); } });
    expect(said).toEqual([false]);
    expect(ready.made).toEqual([]);
    const t = D.dryTurnOf(pack.answers);
    await expect(S.runSitting({
      bytes: pack.bytes, expected: pack.expected, paid: true, passes: ONE_PASS, foundOf: D.dryFoundOf(pack.answers), turn: t.turn,
      onReady: async () => { throw new Error('no key could be read'); },
    })).rejects.toThrow('no key could be read');
    expect(t.made).toEqual([]);
  }, LONG);
  it('a case that does not load, a wrong file, a wrong count: the caller is never told the sitting is ready', async () => {
    let told = 0;
    const onReady = () => { told += 1; };
    await sit({ cases: pack.cases.map((c, k) => (k === 3 ? { ...c, wokenBy: [] } : c)), onReady });
    await sit({ bytes: Buffer.concat([pack.bytes, Buffer.from(' ')]), onReady });
    await sit({ expected: { ...pack.expected, reachAModel: 18 }, onReady });
    expect(told).toBe(0);
  }, LONG);
});

// ── 5 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('5. the cap', () => {
  it('the most one call can cost is the ledger\'s own ceilings at the model\'s price, twice', () => {
    for (const model of [SONNET, HAIKU]) {
      for (const step of ['one', 'two']) {
        const r = checkReservationOf({ step }).model;
        const p = S.SITTING_PRICES[model];
        const attempt = Math.ceil((r.maxInputTokens * p.inputPerMTok) + (r.maxOutputTokens * p.outputPerMTok) - 1e-6);
        expect(r.attempts).toBe(2);
        expect(S.callCeilingOf({ step, model })).toEqual({ attemptMicro: attempt, attempts: 2, callMicro: attempt * 2 });
      }
    }
    // in dollars: a second step on the form's model is under fifteen cents, a first step under six
    expect(S.callCeilingOf({ step: 'two', model: SONNET }).callMicro).toBeGreaterThan(130_000);
    expect(S.callCeilingOf({ step: 'two', model: SONNET }).callMicro).toBeLessThan(150_000);
    expect(S.callCeilingOf({ step: 'one', model: SONNET }).callMicro).toBeLessThan(60_000);
    expect(S.callCeilingOf({ step: 'two', model: HAIKU }).callMicro).toBeLessThan(8_000);
  });
  it('a turn\'s cost is counted from its reported usage, at the model\'s price', () => {
    const turn = { ok: true, attempts: 1, usage: { input: 1_000, output: 100 } };
    expect(S.turnCostOf(turn, { step: 'one', model: SONNET })).toEqual({ micro: 3_000, atCeiling: 0, known: true });
    expect(S.turnCostOf(turn, { step: 'one', model: HAIKU })).toEqual({ micro: 150, atCeiling: 0, known: true });
    expect(S.turnCostOf({ ok: true, attempts: 1, usage: { input: 1, output: 1 } }, { step: 'two', model: HAIKU })).toEqual({ micro: 1, atCeiling: 0, known: true });
  });
  it('a part of a turn whose usage is not known is counted at the most it could cost', () => {
    const one = S.callCeilingOf({ step: 'one', model: SONNET });
    // no usage at all: both tries the adapter may have made
    expect(S.turnCostOf({ ok: false, reason: 'call_lost', attempts: 1, usage: null }, { step: 'one', model: SONNET })).toEqual({ micro: one.callMicro, atCeiling: 2, known: false });
    // a second try that answered: the first try's usage was never reported
    expect(S.turnCostOf({ ok: true, attempts: 2, usage: { input: 1_000, output: 100 } }, { step: 'one', model: SONNET })).toEqual({ micro: one.attemptMicro + 3_000, atCeiling: 1, known: false });
  });
  it('a call may start only when the cap would hold at the most it can cost', () => {
    const spend = S.spendOf(1);
    expect(spend.capMicro).toBe(1_000_000);
    expect(spend.mayStart(1_000_000)).toBe(true);
    expect(spend.mayStart(1_000_001)).toBe(false);
    spend.add(400_000);
    expect(spend.mayStart(600_000)).toBe(true);
    expect(spend.mayStart(600_001)).toBe(false);
    expect([spend.micro, spend.calls]).toEqual([400_000, 1]);
  });
  it('for the real pack: 150 calls at most; by the size limits alone more than the cap, so the cap is the most it can cost', () => {
    const limits = S.limitsOf({ reach: PACK.reachAModel });
    expect(limits.callsAtMost).toBe(150);
    // the second pack: 20 cases x 3 passes x 2 steps, under the same cap
    const second = S.limitsOf({ reach: S.PACKS['cases.check-words-1.json'].reachAModel });
    expect([second.callsAtMost, second.mostUsd]).toEqual([120, 5]);
    expect(limits.byLimitsUsd).toBeGreaterThan(5);
    expect(limits.byLimitsUsd).toBeLessThan(11);
    expect(limits.mostUsd).toBe(5);
    expect(S.limitsOf({ reach: 1 }).mostUsd).toBeLessThan(1);
  });
  it('with a small cap the call that could pass it is not started, and the sitting stops there', async () => {
    const { result, made } = await sit({ capUsd: 0.15, passes: S.PASSES });
    expect(result.ok).toBe(false);
    expect(result.stage).toBe('stopped');
    expect(result.stopped).toMatchObject({ pass: 'sonnet-1', why: 'cap' });
    expect(result.spend.usd).toBeLessThanOrEqual(0.15);
    expect(made.length).toBe(result.spend.calls);
    // the case it stopped on has no row, and no case after it ran
    expect(result.rows).toHaveLength(result.stopped.n - 1);
    expect(result.rows.map((r) => r.caseId)).toEqual(pack.cases.slice(0, result.stopped.n - 1).map((c) => c.caseId));
    // it stopped where the next call's most would have passed the cap: what was spent plus a second step's most is over it
    expect(Math.round(result.spend.usd * 1e6) + S.callCeilingOf({ step: 'two', model: SONNET }).callMicro).toBeGreaterThan(150_000);
    expect(result.rows.at(-1).calls.length + result.stopped.callsOnIt).toBeGreaterThan(0);
  }, LONG);
  it.each([0, 0.01, 0.05, 0.051, 0.1, 0.147, 0.2])('a cap of %s dollars is never passed, whatever was spent before', async (capUsd) => {
    const { result, made } = await sit({ capUsd });
    expect(result.spend.usd).toBeLessThanOrEqual(capUsd);
    expect(result.stopped?.why).toBe('cap');
    expect(made.length).toBe(result.spend.calls);
    if (capUsd < 0.0509) expect(made).toEqual([]);
  }, LONG);
  it('the refusal is made before the call, from the most the call can cost: a cap one millionth short of a first step makes no call', async () => {
    const first = S.callCeilingOf({ step: 'one', model: SONNET }).callMicro;
    const short = await sit({ capUsd: (first - 1) / 1e6 });
    expect(short.made).toEqual([]);
    expect(short.result.stopped).toMatchObject({ why: 'cap', n: 3, callsOnIt: 0 });
    const enough = await sit({ capUsd: first / 1e6 });
    expect(enough.made).toHaveLength(1);
    expect(enough.result.stopped).toMatchObject({ why: 'cap', n: 3, callsOnIt: 1 });
  }, LONG);
  it('a call with no reported usage takes its whole ceiling from the cap', async () => {
    const lost = async () => ({ ok: false, reason: 'call_lost', model: SONNET, attempts: 1, usage: null, elapsedMs: 1 });
    const { result } = await sit({ turn: lost, capUsd: 0.12 });
    const first = S.callCeilingOf({ step: 'one', model: SONNET }).callMicro;
    // two first steps fit under twelve cents, a third does not
    expect(result.spend.calls).toBe(2);
    expect(Math.round(result.spend.usd * 1e6)).toBe(first * 2);
    expect(result.stopped.why).toBe('cap');
    expect(result.rows.flatMap((r) => r.calls).every((c) => c.costKnown === false)).toBe(true);
  }, LONG);
  it.each(['model_error_529', 'model_error_network', 'model_error_429', 'aborted'])('a call that fails on the way (%s) stops the sitting: the pass is not carried on', async (reason) => {
    let n = 0;
    const turn = async (args, about, dry) => { n += 1; return n === 3 ? { ok: false, reason, model: SONNET, attempts: 2, usage: null, elapsedMs: 5 } : dry(args, about); };
    const { result, made } = await sit({ turn });
    expect(result.stage).toBe('stopped');
    expect(result.stopped.why).toBe(`call_failed:${reason}`);
    expect(n).toBe(3);
    expect(made).toHaveLength(2);
    expect(result.rows.every((r) => r.caseId !== result.stopped.caseId)).toBe(true);
    // what the failed call may have cost is counted, at its most
    expect(result.spend.calls).toBe(3);
  }, LONG);
  it.each(['model_refusal', 'output_cut_off', 'unparseable_output'])('a turn the model itself failed (%s) is a result, not a stop', async (reason) => {
    const turn = async (_args, about) => ({ ok: false, reason, model: SONNET, attempts: 1, usage: { input: 500, output: 20 }, elapsedMs: 5, _about: about });
    const { result } = await sit({ turn });
    expect(result.stage).toBe('done');
    expect(result.rows).toHaveLength(54);
    expect(S.countsOf(result.rows, ONE_PASS).byPass['sonnet-1'].callsFailed).toEqual({ [reason]: result.spend.calls });
  }, LONG);
  it('a turn that throws stops the sitting, and is counted at the most it could cost', async () => {
    const { result } = await sit({ turn: async () => { throw new Error('socket hang up'); } });
    expect(result.stopped).toMatchObject({ why: 'call_threw', n: 3 });
    expect(Math.round(result.spend.usd * 1e6)).toBe(S.callCeilingOf({ step: 'one', model: SONNET }).callMicro);
  }, LONG);
  it('a turn that answers for another model stops the sitting', async () => {
    const turn = async (args, about, dry) => ({ ...(await dry(args, about)), model: HAIKU });
    const { result } = await sit({ turn });
    expect(result.stopped.why).toBe('the turn answered for another model');
    expect(result.spend.calls).toBe(1);
  }, LONG);
  it('a sitting that stops keeps the calls already made on the case it stopped on, with their cost: no row holds them', async () => {
    // the first second step fails on the way, after its first step was answered and paid for
    const turn = async (args, about, dry) => (about.step === 'two' ? { ok: false, reason: 'model_error_529', model: SONNET, attempts: 2, usage: null, elapsedMs: 5 } : dry(args, about));
    const { result } = await sit({ turn });
    expect(result.stopped).toMatchObject({ why: 'call_failed:model_error_529', counted: false, callsOnIt: 2 });
    expect(result.stopped.calls.map((c) => [c.step, c.made, c.ok, c.reason, c.costKnown])).toEqual([['one', true, true, null, true], ['two', true, false, 'model_error_529', false]]);
    const onIt = Math.round(result.stopped.calls.reduce((s, c) => s + c.costUsd, 0) * 1e6);
    expect(Math.round(result.stopped.costUsd * 1e6)).toBe(onIt);
    expect(onIt).toBeGreaterThan(S.callCeilingOf({ step: 'two', model: SONNET }).callMicro);
    // the rows and the stopped case's calls add up to what was spent
    expect(result.rows.reduce((s, r) => s + r.costMicro, 0) + onIt).toBe(Math.round(result.spend.usd * 1e6));
    expect(result.rows.every((r) => r.caseId !== result.stopped.caseId)).toBe(true);
  }, LONG);
  it('a finished case that cannot be written stops the sitting for that reason, and the case stays counted', async () => {
    let n = 0;
    const written = [];
    const { result, made } = await sit({ onRow: (row) => { n += 1; if (n === 5) throw new Error('held by another program'); written.push(row.caseId); } });
    expect(result.stage).toBe('stopped');
    expect(result.stopped).toMatchObject({ pass: 'sonnet-1', n: 5, why: 'print_not_written', counted: true, calls: [], costUsd: 0 });
    expect(result.rows).toHaveLength(5);
    expect(result.rows[4].caseId).toBe(result.stopped.caseId);
    expect(written).toEqual(result.rows.slice(0, 4).map((r) => r.caseId));
    expect(result.rows.reduce((s, r) => s + r.costMicro, 0)).toBe(Math.round(result.spend.usd * 1e6));
    expect(made.length).toBe(result.spend.calls);
    const page = S.countsPageOf({ counts: S.countsOf(result.rows, ONE_PASS), result, expected: pack.expected, passes: ONE_PASS, startedMs: 0, finishedMs: 0 });
    expect(page).toContain('case 5 of 54: a finished case could not be written to the print\'s folder (`print_not_written`). That case is counted below |');
    expect(page).toContain(`| sonnet-1 | \`${SONNET}\` | 5 |`);
  }, LONG);
  it('a line that cannot be printed stops nothing', async () => {
    const t = D.dryTurnOf(pack.answers);
    const result = await S.runSitting({ bytes: pack.bytes, expected: pack.expected, paid: true, passes: ONE_PASS, foundOf: D.dryFoundOf(pack.answers), turn: t.turn, log: () => { throw new Error('the output is gone'); } });
    expect(result).toMatchObject({ stage: 'done', stopped: null });
    expect(result.rows).toHaveLength(54);
  }, LONG);
  it('a request over its ceiling is not sent: no turn, no cost, and the case does not count as reaching a model', async () => {
    const c = caseOf('r03-n1');
    c.plan.question = 'word '.repeat(2400);
    const { result, made } = await sit({ cases: [c] });
    expect(result).toMatchObject({ stage: 'done', load: { reach: 0 }, spend: { usd: 0, calls: 0 } });
    expect(made).toEqual([]);
    expect(result.rows[0]).toMatchObject({ ran: true, result: 'data_gap', paidSteps: 0, costUsd: 0 });
    expect(result.rows[0].calls).toEqual([{ step: 'one', made: false, ok: false, reason: 'request_too_large', attempts: 0, usage: null, costUsd: 0, costKnown: true, elapsedMs: null }]);
    expect(S.countsOf(result.rows, ONE_PASS).byPass['sonnet-1']).toMatchObject({ callsNotSent: { request_too_large: 1 }, callsMade: { one: 0, two: 0 } });
  });
  it('a step that asks for a search with no pages handed in is never told "nothing found"', async () => {
    const calls = [];
    const step = S.sittingStepOf({ c: caseOf('r29-n1'), pass: S.PASSES[0], turn: async () => { throw new Error('never'); }, spend: S.spendOf(5), refusal: null, calls, foundOf: null });
    await expect(step({ step: 'two', search: { query: 'x' }, build: () => { throw new Error('never built'); } })).rejects.toMatchObject({ name: 'SittingStop', why: 'search_asked' });
    expect(calls).toEqual([]);
  });
});

// ── 6 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('6. the record of a case and a pass', () => {
  it('every case ran on every pass, pass by pass, in the file\'s order', () => {
    expect(full.result).toMatchObject({ ok: true, stage: 'done', stopped: null });
    expect(full.result.rows.map((r) => `${r.passName}/${r.caseId}`)).toEqual(S.PASSES.flatMap((p) => pack.cases.map((c) => `${p.name}/${c.caseId}`)));
    for (const p of S.PASSES) expect(full.result.rows.filter((r) => r.passName === p.name).every((r) => r.model === p.model && r.pass === p.pass)).toBe(true);
  });
  it('it is the replay\'s own run: each case and pass gives what replay.js gives with its canned step', () => {
    for (const r of full.result.rows) expect(D.sameAnswerOf(r), `${r.passName}/${r.caseId}`).toEqual(D.sameAnswerOf(pack.baseline.get(r.caseId)));
  });
  it('the replay\'s four numbers, on each pass: 51 checks, 3 not run, 32 that paid nothing, 31 paid steps', () => {
    for (const p of S.PASSES) {
      const c = full.counts.byPass[p.name];
      expect({ checks: c.ran, notRun: c.cases - c.ran, paidNothing: c.paidNothing, paidSteps: c.paidSteps }, p.name).toEqual({ checks: 51, notRun: 3, paidNothing: 32, paidSteps: 31 });
    }
  });
  it('each model turn is the adapter\'s own call for the pass\'s model, with the job\'s time limit and the step\'s own output cap', () => {
    expect(full.seen).toHaveLength(pack.steps * 3);
    for (const { args, about } of full.seen) {
      const pass = S.PASSES.find((p) => p.name === about.pass);
      expect(Object.keys(args).sort()).toEqual(['deadlineAt', 'kind', 'maxOutputTokens', 'schema', 'signal', 'system', 'user']);
      expect(args.kind).toBe(pass.kind);
      expect(about.model).toBe(pass.model);
      expect(args.maxOutputTokens).toBe(about.step === 'one' ? 300 : 600);
      expect(args.deadlineAt).toBe(1_000 + 40_000);
      expect(args.signal).toBeInstanceOf(AbortSignal);
      expect(typeof args.system === 'string' && typeof args.user === 'string' && typeof args.schema === 'object').toBe(true);
    }
  });
  it('the ledger\'s refusal of a case is the replay\'s own reading of its budget word, and no turn is made for it', async () => {
    expect(await S.budgetRefusalOf({ budget: 'used_up' })).toEqual({ ok: false, refused: 'month_limit' });
    expect(await S.budgetRefusalOf({ budget: 'paused' })).toEqual({ ok: false, refused: 'paid_calls_stopped' });
    expect(await S.budgetRefusalOf({ budget: 'ok' })).toBe(null);
    expect(await S.budgetRefusalOf({})).toBe(null);
    for (const id of ['r16-n1', 'r17-n1']) {
      expect(full.seen.filter((s) => s.about.caseId === id)).toEqual([]);
      expect(rowOf(id)).toMatchObject({ ran: true, result: 'data_gap', paidSteps: 0, calls: [], costUsd: 0 });
    }
  });
  it('a case the check itself declines is recorded with its reason, and costs nothing', () => {
    const notRun = full.result.rows.filter((r) => r.passName === 'sonnet-1' && r.ran === false);
    expect(notRun.map((r) => r.why).sort()).toEqual(['night_already_checked', 'not_admitted', 'plan_ended']);
    for (const r of notRun) expect(r).toMatchObject({ paidSteps: 0, costUsd: 0, calls: [], sentence: 'none', replacedFor: [], removed: [] });
  });
  it('the fields of a record: the result, the paid steps, the health before and after, whether code ended the plan, the cost', () => {
    const r = rowOf('r04-n1');
    expect(r).toMatchObject({ caseId: 'r04-n1', pass: 1, model: SONNET, passName: 'sonnet-1', ran: true, result: 'strained', paidSteps: 2, planEnded: false, sentence: 'kept', lineBy: 'model', costKnown: true });
    expect(typeof r.healthBefore.state).toBe('string');
    expect(typeof r.healthAfter.state).toBe('string');
    expect(r.calls.map((c) => [c.step, c.made, c.ok, c.attempts])).toEqual([['one', true, true, 1], ['two', true, true, 1]]);
    expect(r.calls.every((c) => Number.isInteger(c.usage.input) && c.usage.output === 60 && c.costKnown)).toBe(true);
    expect(full.result.rows.filter((x) => x.passName === 'sonnet-1' && x.planEnded === true)).toHaveLength(2);
  });
  it('a record\'s cost is its calls\' cost, and the records add up to what the sitting spent', () => {
    for (const r of full.result.rows) {
      expect(Math.round(r.calls.reduce((s, c) => s + c.costUsd, 0) * 1e6), r.caseId).toBe(r.costMicro);
      expect(r.costUsd).toBe(r.costMicro / 1e6);
    }
    expect(full.result.rows.reduce((s, r) => s + r.costMicro, 0)).toBe(Math.round(full.result.spend.usd * 1e6));
    expect(full.result.spend.calls).toBe(pack.steps * 3);
    // the cheaper model's pass costs a twentieth of the other's on the same made-up token counts, give or take rounding
    const sonnet = full.counts.byPass['sonnet-1'].costMicro;
    const haiku = full.counts.byPass['haiku-1'].costMicro;
    expect(haiku).toBeGreaterThan(0);
    expect(haiku).toBeLessThan(sonnet / 15);
  });
  it('what became of the model\'s sentence: kept, replaced with the reason, passed and not shown, not judged on a report, or none', () => {
    expect(rowOf('r04-n1')).toMatchObject({ sentence: 'kept', lineBy: 'model', replacedFor: [], removed: [] });
    expect(rowOf('r15-n1')).toMatchObject({ sentence: 'replaced', lineBy: 'code', replacedFor: ['forbidden'] });
    // the three made-up verdicts that rest on a report: the line is code's, and it is not among the refusals
    for (const id of ['r03-n1', 'r22-n3', 'r33-n1']) expect(rowOf(id), id).toMatchObject({ sentence: 'report_line_is_codes', lineBy: 'code', replacedFor: [], removed: [] });
    expect(full.result.rows.filter((r) => r.passName === 'sonnet-1' && r.sentence === REPORT_LINE_IS_CODES).map((r) => r.caseId)).toEqual(['r03-n1', 'r22-n3', 'r33-n1']);
    expect(rowOf('r12-n1')).toMatchObject({ sentence: 'passed_not_shown', lineBy: 'code', replacedFor: [] });
    expect(rowOf('r01-n1')).toMatchObject({ sentence: 'none', replacedFor: [] });
    // a kept sentence is the stored line, word for word, on the record and in both outputs: the runner adds nothing to
    // its end (section 1 of the round after the sitting: the characters after a sentence were not the print's doing)
    const r = rowOf('r04-n1');
    const written = pack.answers.get('r04-n1').two.line;
    expect(r.line).toBe(written);
    expect(JSON.parse(S.printLineOf(r)).line).toBe(written);
    expect(S.forChatOf([r]).split('\n')).toContain(`  - the model's line: ${JSON.stringify(written)}`);
  });
  it('a sentence code stored in "what we know" is in the record whole, also when code\'s line is the one shown', () => {
    // r12-n1: a claimed wrong-if whose sentence passed. Code's line is shown; the model's sentence is stored as a fact
    const r = rowOf('r12-n1');
    const written = pack.answers.get('r12-n1').two.line;
    expect(r).toMatchObject({ sentence: 'passed_not_shown', lineBy: 'code', knownAdded: true });
    expect(r.line).not.toBe(written);
    expect(Object.keys(r.knownEntry).sort()).toEqual(['addedAt', 'kind', 'quote', 'source', 'symbol', 'text']);
    expect(r.knownEntry).toMatchObject({ kind: 'fact', text: written, quote: r.quote, source: { from: 'monitor' } });
    expect(JSON.parse(S.printLineOf(r)).knownEntry).toEqual(r.knownEntry);
    expect(S.forChatOf([r])).toContain(`  - the model's sentence, stored in "what we know": ${JSON.stringify(written)}`);
    // a kept sentence that is stored too is the same words in both places; a record with no entry says null
    expect(rowOf('r04-n1').knownEntry.text).toBe(rowOf('r04-n1').line);
    expect(rowOf('r03-n1').knownEntry).toBe(null);
    expect(rowOf('r01-n1').knownEntry).toBe(null);
    for (const row of full.result.rows) expect(row.knownEntry !== null, `${row.passName}/${row.caseId}`).toBe(row.knownAdded === true);
    expect(full.result.rows.filter((row) => row.knownEntry !== null)).toHaveLength(5 * 3);
  });
  it('a sentence about a report is in no output, whatever it said: it was not judged, so nothing of it is kept, not even a hash', () => {
    for (const id of ['r03-n1', 'r22-n3', 'r33-n1']) {
      const written = pack.answers.get(id).two.line;
      expect(typeof written).toBe('string');
      expect(full.result.written.map((w) => w.caseId)).not.toContain(id);
      for (const text of [JSON.stringify(rowOf(id)), S.printLineOf(rowOf(id)), S.forChatOf(full.result.rows, full.result.written), S.countsPageOf({ counts: full.counts, result: full.result, expected: pack.expected, startedMs: 0, finishedMs: 0 })]) expect(text, id).not.toContain(written);
    }
  });
  it('a replaced sentence leaves its reason, its length and its hash, and its words in the chat-only file alone', () => {
    for (const id of ['r15-n1']) {
      const written = pack.answers.get(id).two.line;
      const r = rowOf(id);
      expect(r.removed).toHaveLength(1);
      expect(Object.keys(r.removed[0]).sort()).toEqual(['code', 'hash', 'length']);
      expect(r.removed[0].length).toBe(written.length);
      expect(r.removed[0].hash).toMatch(/^[0-9a-f]{12,64}$/);
      expect(S.forChatOf(full.result.rows, full.result.written)).toContain(`  - as the model wrote it (forbidden): ${JSON.stringify(written)}`);
      for (const text of [JSON.stringify(r), S.printLineOf(r), JSON.stringify(full.counts), S.sentenceLinesOf(full.counts).join(), full.lines.join(), S.countsPageOf({ counts: full.counts, result: full.result, expected: pack.expected, startedMs: 0, finishedMs: 0 })]) expect(text).not.toContain(written);
    }
  });
  it('a sentence with an invisible character is replaced for that reason, and counted beside the others', async () => {
    const answers = new Map(pack.answers);
    for (const id of ['r04-n1', 'r19-n1']) {
      const a = pack.answers.get(id);
      answers.set(id, { ...a, two: { ...a.two, line: a.two.line.replace(' ', ` ${ZWSP}`) } });
    }
    expect(answers.get('r04-n1').two.line).not.toBe(pack.answers.get('r04-n1').two.line);
    const { result } = await sit({ answers, passes: S.PASSES });
    const rows = result.rows.filter((r) => r.caseId === 'r04-n1' || r.caseId === 'r19-n1');
    expect(rows).toHaveLength(6);
    for (const r of rows) {
      expect(r).toMatchObject({ sentence: 'replaced', lineBy: 'code', replacedFor: [`${INVISIBLE_CHARACTER}:other`] });
      expect(r.removed).toEqual([{ code: 'invisible_character', category: 'other', length: answers.get(r.caseId).two.line.length, hash: r.removed[0].hash }]);
      expect(JSON.stringify(r)).not.toContain(ZWSP);
    }
    const counts = S.countsOf(result.rows);
    expect(counts.byModel[SONNET]).toMatchObject({ invisibleCharacter: 4, replacedFor: { 'invisible_character:other': 4, forbidden: 2 }, sentences: { kept: 4, replaced: 6, passed_not_shown: 2, report_line_is_codes: 6 } });
    expect(counts.byModel[HAIKU]).toMatchObject({ invisibleCharacter: 2, replacedFor: { 'invisible_character:other': 2, forbidden: 1 }, sentences: { kept: 2, replaced: 3, passed_not_shown: 1, report_line_is_codes: 3 } });
    expect(S.sentenceLinesOf(counts)).toEqual([
      `${SONNET}: sentences judged 12; kept 4; replaced by code 6 (by reason: forbidden 2, invisible_character:other 4); refused for an invisible character 4; passed and not shown 2; on a report, the line is code's 6; of the kept, 0 had the answer's own ending dropped (none); ending dropped and then refused: 0 (none); passed and not shown with an ending dropped: none`,
      `${HAIKU}: sentences judged 6; kept 2; replaced by code 3 (by reason: forbidden 1, invisible_character:other 2); refused for an invisible character 2; passed and not shown 1; on a report, the line is code's 3; of the kept, 0 had the answer's own ending dropped (none); ending dropped and then refused: 0 (none); passed and not shown with an ending dropped: none`,
    ]);
    const page = S.countsPageOf({ counts, result, expected: pack.expected, startedMs: 0, finishedMs: 0 });
    expect(page).toContain(`| \`${SONNET}\` | 12 | 4 | 6 | forbidden 2, invisible_character:other 4 | 4 | 2 | 6 |`);
    expect(page).toContain(`| \`${HAIKU}\` | 6 | 2 | 3 | forbidden 1, invisible_character:other 2 | 2 | 1 | 3 |`);
    expect(page).not.toContain(ZWSP);
  }, LONG);
  it('each reason is counted by its category, on the counts page, in the printed lines and in the lines for the chat; and an abbreviation no longer costs a sentence', async () => {
    const change = { 'r04-n1': (l) => `${l}"}x`, 'r19-n1': (l) => `${l}${String.fromCodePoint(0x0A)}No more.`, 'r20-n2': (l) => `${l}${String.fromCodePoint(0x0A)}"} more`, 'r31-n2': (l) => l.replace(/\.$/, ' near Mt. Vernon and more.'), 'r12-n1': (l) => l.replace(/\.$/, ' in the U.S. this year.') };
    const answers = new Map(pack.answers);
    for (const [id, f] of Object.entries(change)) { const a = pack.answers.get(id); answers.set(id, { ...a, two: { ...a.two, line: f(a.two.line) } }); expect(answers.get(id).two.line, id).not.toBe(a.two.line); }
    const { result } = await sit({ answers });
    const of = (id) => result.rows.find((r) => r.caseId === id);
    expect(Object.keys(change).map((id) => [id, of(id).sentence, of(id).replacedFor.join()])).toEqual([
      ['r04-n1', 'replaced', 'stray_tail:other'], ['r19-n1', 'replaced', 'invisible_character:line_break_then_word'], ['r20-n2', 'replaced', 'invisible_character:line_break_then_other'],
      ['r31-n2', 'replaced', 'more_than_one_sentence:after_short_capital_word'], ['r12-n1', 'passed_not_shown', ''],
    ]);
    expect(of('r04-n1').removed).toEqual([{ code: 'stray_tail', category: 'other', length: answers.get('r04-n1').two.line.length, hash: of('r04-n1').removed[0].hash }]);
    const counts = S.countsOf(result.rows, ONE_PASS);
    const byReason = 'forbidden 1, invisible_character:line_break_then_other 1, invisible_character:line_break_then_word 1, more_than_one_sentence:after_short_capital_word 1, stray_tail:other 1';
    expect(S.sentenceLinesOf(counts)).toEqual([`${SONNET}: sentences judged 6; kept 0; replaced by code 5 (by reason: ${byReason}); refused for an invisible character 2; passed and not shown 1; on a report, the line is code's 3; of the kept, 0 had the answer's own ending dropped (none); ending dropped and then refused: 0 (none); passed and not shown with an ending dropped: none`]);
    expect(S.countsPageOf({ counts, result, expected: pack.expected, passes: ONE_PASS, startedMs: 0, finishedMs: 0 })).toContain(`| \`${SONNET}\` | 6 | 0 | 5 | ${byReason} | 2 | 1 | 3 |`);
    expect(S.forChatOf(result.rows)).toContain('- r04-n1, sonnet-1: result strained, verdict strained, sentence replaced (stray_tail:other)');
    for (const id of ['r04-n1', 'r19-n1', 'r20-n2', 'r31-n2']) expect(JSON.stringify(result.rows), id).not.toContain(JSON.stringify(answers.get(id).two.line).slice(1, -1));
  }, LONG);

  // The answer's own ending (27 Dec 2026): three kinds, a sentence refused with its ending already dropped, and one that
  // passed and is not shown. r15-n1 stays the refused sentence with no ending
  const LF = String.fromCodePoint(0x0A);
  const ENDINGS = { 'r04-n1': '"}', 'r19-n1': `]}${'`'.repeat(3)}`, 'r20-n2': `${LF}}`, 'r12-n1': '"}', 'r31-n2': '"}' };
  const ADVICE = 'You should sell your Deere shares now.';
  const withEndings = () => {
    const answers = new Map(pack.answers);
    for (const [id, ending] of Object.entries(ENDINGS)) { const a = pack.answers.get(id); answers.set(id, { ...a, two: { ...a.two, line: `${id === 'r31-n2' ? ADVICE : a.two.line}${ending}` } }); }
    return answers;
  };
  it('a sentence whose answer ended inside it: the record holds the sentence without the ending and the kind that was dropped, beside what became of it', async () => {
    const answers = withEndings();
    const { result } = await sit({ answers });
    const of = (id) => result.rows.find((r) => r.caseId === id);
    expect([...Object.keys(ENDINGS), 'r15-n1', 'r03-n1', 'r01-n1'].map((id) => [id, of(id).sentence, of(id).dropped, of(id).replacedFor.join()])).toEqual([
      ['r04-n1', 'kept', 'closers', ''], ['r19-n1', 'kept', 'backticks', ''], ['r20-n2', 'kept', 'line_break_then_closers', ''], ['r12-n1', 'passed_not_shown', 'closers', ''], ['r31-n2', 'replaced', 'closers', 'forbidden'],
      ['r15-n1', 'replaced', null, 'forbidden'], ['r03-n1', 'report_line_is_codes', null, ''], ['r01-n1', 'none', null, ''],
    ]);
    for (const id of ['r04-n1', 'r19-n1', 'r20-n2']) expect([of(id).line, of(id).knownEntry.text], id).toEqual([pack.answers.get(id).two.line, pack.answers.get(id).two.line]);
    expect(of('r12-n1').knownEntry.text).toBe(pack.answers.get('r12-n1').two.line);
    expect(of('r31-n2').removed).toEqual([{ code: 'forbidden', length: ADVICE.length, hash: of('r31-n2').removed[0].hash }]);
    // no row and no line of the print holds a sentence as the model wrote it, nor its ending
    for (const id of Object.keys(ENDINGS)) for (const text of [JSON.stringify(result.rows), result.rows.map(S.printLineOf).join('\n')]) expect(text, id).not.toContain(JSON.stringify(answers.get(id).two.line).slice(1, -1));
  }, LONG);
  it('they are counted apart: kept with nothing dropped, kept with an ending dropped by its kind, and refused with an ending dropped by its reason', async () => {
    const { result } = await sit({ answers: withEndings() });
    const counts = S.countsOf(result.rows, ONE_PASS);
    expect(counts.byModel[SONNET]).toMatchObject({
      sentences: { kept: 3, replaced: 2, passed_not_shown: 1, report_line_is_codes: 3 }, replacedFor: { forbidden: 2 },
      dropped: { kept: { closers: 1, backticks: 1, line_break_then_closers: 1 }, replaced: { forbidden: 1 }, passed_not_shown: { closers: 1 } }, droppedThenReplaced: 1,
    });
    // one sentence refused for two reasons is one sentence, under each of them
    const two = S.countsOf(result.rows.map((x) => (x.dropped !== null && x.sentence === 'replaced' ? { ...x, replacedFor: ['forbidden', 'forecast'] } : x)), ONE_PASS).byModel[SONNET];
    expect([two.droppedThenReplaced, two.dropped.replaced, two.sentences.replaced]).toEqual([1, { forbidden: 1, forecast: 1 }, 2]);
    expect(S.sentenceLinesOf(counts)).toEqual([`${SONNET}: sentences judged 6; kept 3; replaced by code 2 (by reason: forbidden 2); refused for an invisible character 0; passed and not shown 1; on a report, the line is code's 3; of the kept, 3 had the answer's own ending dropped (backticks 1, closers 1, line_break_then_closers 1); ending dropped and then refused: 1 (forbidden 1); passed and not shown with an ending dropped: closers 1`]);
    const page = S.countsPageOf({ counts, result, expected: pack.expected, passes: ONE_PASS, startedMs: 0, finishedMs: 0 });
    expect(page).toContain(`| \`${SONNET}\` | 6 | 3 | 2 | forbidden 2 | 0 | 1 | 3 |`);
    expect(page).toContain('| Model | Kept, nothing dropped | Kept, an ending dropped | By kind | Ending dropped, then refused | By reason | Passed, not shown, an ending dropped, by kind |');
    expect(page).toContain(`| \`${SONNET}\` | 0 | 3 | backticks 1, closers 1, line_break_then_closers 1 | 1 | forbidden 1 | closers 1 |`);
    // the made-up pack as it is has no ending: every kept sentence is one that needed nothing
    expect(full.counts.byModel[SONNET].dropped).toEqual({ kept: {}, passed_not_shown: {}, replaced: {} });
    expect(S.countsPageOf({ counts: full.counts, result: full.result, expected: pack.expected, startedMs: 0, finishedMs: 0 })).toContain(`| \`${SONNET}\` | 8 | 0 | none | 0 | none | none |`);
  }, LONG);
  it('the chat-only file shows each refused or trimmed sentence as the model wrote it, with the case, the pass and the reason; a character nobody can see stands there as its code', async () => {
    const answers = withEndings();
    const odd = `Dealers${ZWSP} said${String.fromCodePoint(0xa0)}orders fell.${String.fromCodePoint(0xe0041)}`;
    answers.set('r19-n1', { ...pack.answers.get('r19-n1'), two: { ...pack.answers.get('r19-n1').two, line: odd } });
    const { result } = await sit({ answers, passes: S.PASSES });
    const lines = S.forChatOf(result.rows, result.written).split('\n');
    const under = (id, pass) => { const at = lines.findIndex((l) => l.startsWith(`- ${id}, ${pass}: `)); return lines.slice(at + 1, lines.findIndex((l, k) => k > at && !l.startsWith('  - '))).filter((l) => l.startsWith('  - as the model wrote it')); };
    for (const p of S.PASSES) {
      expect(under('r04-n1', p.name)).toEqual([`  - as the model wrote it (tail_dropped:closers): ${JSON.stringify(answers.get('r04-n1').two.line)}`]);
      expect(under('r20-n2', p.name)).toEqual([`  - as the model wrote it (tail_dropped:line_break_then_closers): ${JSON.stringify(pack.answers.get('r20-n2').two.line).slice(0, -1)}\\n}"`]);
      expect(under('r12-n1', p.name)).toEqual([`  - as the model wrote it (tail_dropped:closers): ${JSON.stringify(answers.get('r12-n1').two.line)}`]);
      expect(under('r31-n2', p.name)).toEqual([`  - as the model wrote it (tail_dropped:closers, forbidden): ${JSON.stringify(answers.get('r31-n2').two.line)}`]);
      expect(under('r15-n1', p.name)).toEqual([`  - as the model wrote it (forbidden): ${JSON.stringify(pack.answers.get('r15-n1').two.line)}`]);
      expect(under('r19-n1', p.name)).toEqual(['  - as the model wrote it (invisible_character:other): "Dealers\\u200b said\\u00a0orders fell.\\udb40\\udc41"']);
      // a sentence that was not judged is not shown, here as everywhere
      expect(under('r03-n1', p.name)).toEqual([]);
    }
    // read back as JSON, each is the model's own text, letter for letter; and there is one for each refused or trimmed sentence, no more
    const shown = lines.filter((l) => l.startsWith('  - as the model wrote it'));
    expect(shown).toHaveLength(6 * 3);
    expect(JSON.parse(shown.find((l) => l.includes('invisible_character')).split('): ')[1])).toBe(odd);
    expect(result.written).toHaveLength(6 * 3);
    for (const w of result.written) expect([Object.keys(w).sort(), w.line]).toEqual([['caseId', 'line', 'passName'], answers.get(w.caseId).two.line]);
  }, LONG);
});

// ── 7 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('7. the two outputs', () => {
  const pageOf = (over = {}) => S.countsPageOf({ counts: full.counts, result: full.result, expected: pack.expected, startedMs: Date.parse('2026-12-24T05:30:00Z'), finishedMs: Date.parse('2026-12-24T06:05:00Z'), ...over });

  it('the counts, for each pass, for each model and in all', () => {
    const c = full.counts;
    expect(Object.keys(c.byPass)).toEqual(['sonnet-1', 'sonnet-2', 'haiku-1']);
    expect(Object.keys(c.byModel)).toEqual([SONNET, HAIKU]);
    for (const s of [...Object.values(c.byPass), ...Object.values(c.byModel), c.all]) {
      expect(Object.values(s.results).reduce((a, b) => a + b, 0)).toBe(s.ran);
      expect(Object.values(s.notRun).reduce((a, b) => a + b, 0)).toBe(s.cases - s.ran);
      expect(Object.keys(s.sentences)).toEqual(['kept', 'replaced', 'passed_not_shown', 'report_line_is_codes', 'none']);
      expect(Object.values(s.sentences).reduce((a, b) => a + b, 0)).toBe(s.ran);
      expect(s.callsMade.one + s.callsMade.two).toBe(s.callsOk + Object.values(s.callsFailed).reduce((a, b) => a + b, 0));
    }
    expect(c.byPass['sonnet-1']).toMatchObject({
      cases: 54, ran: 51, results: { quiet: 22, read_through: 4, strained: 6, wrong_if: 2, data_gap: 17 }, plansEnded: 2, callsMade: { one: 18, two: 13 }, callsOk: 29,
      callsFailed: { call_lost: 1, timeout: 1 }, callsAtCeiling: 1, sentences: { kept: 4, replaced: 1, passed_not_shown: 1, report_line_is_codes: 3, none: 42 }, replacedFor: { forbidden: 1 }, invisibleCharacter: 0,
      verdicts: { none: 1, read_through: 4, strained: 4, wrong_if_claim: 1 }, lineBy: { model: 4, code: 45, none: 2 },
    });
    expect(c.byModel[SONNET]).toMatchObject({ cases: 108, ran: 102, paidSteps: 62, sentences: { kept: 8, replaced: 2, report_line_is_codes: 6 } });
    expect(c.all).toMatchObject({ cases: 162, ran: 153, paidSteps: 93 });
    expect(c.again).toEqual([{ model: SONNET, cases: 54, sameResult: 54, sameVerdict: 54, sameLineBy: 54 }]);
  });
  it('the same model twice: a case whose two passes differ is counted as differing', () => {
    const rows = structuredClone(full.result.rows);
    const second = rows.find((r) => r.passName === 'sonnet-2' && r.caseId === 'r03-n1');
    second.result = 'quiet';
    second.verdict = 'none';
    second.lineBy = 'code';
    // r03 rests on a report, so code wrote its line on both passes; a kept sentence that differs differs in its writer
    expect(S.countsOf(rows).again).toEqual([{ model: SONNET, cases: 54, sameResult: 53, sameVerdict: 53, sameLineBy: 54 }]);
    rows.find((r) => r.passName === 'sonnet-2' && r.caseId === 'r04-n1').lineBy = 'code';
    expect(S.countsOf(rows).again).toEqual([{ model: SONNET, cases: 54, sameResult: 53, sameVerdict: 53, sameLineBy: 53 }]);
  });
  it('the committed page holds the numbers', () => {
    const page = pageOf();
    expect(page).toContain('| The sitting | Finished: every pass ran every case |');
    expect(page).toContain('| Passes finished | 3 of 3 |');
    expect(page).toContain(`| Model calls made | ${pack.steps * 3} |`);
    expect(page).toContain('| Started, finished | Dec 23, 2026, 11:30 PM Central; Dec 24, 2026, 12:05 AM Central |');
    expect(page).toContain(`| sonnet-1 | \`${SONNET}\` | 54 | 51 | 3 | 22 | 4 | 6 | 2 | 17 | 32 | 31 | 2 |`);
    expect(page).toContain(`| haiku-1 | \`${HAIKU}\` | 54 | 51 | 3 | 22 | 4 | 6 | 2 | 17 | 32 | 31 | 2 |`);
    expect(page).toContain('| Model | Sentences judged | Kept | Replaced by code | Replaced, by reason | Refused for an invisible character | Passed, not shown | On a report: the line is code\'s |\n|---|---|---|---|---|---|---|---|\n');
    expect(page).toContain(`| \`${SONNET}\` | 12 | 8 | 2 | forbidden 2 | 0 | 2 | 6 |`);
    expect(page).toContain(`- The pack: \`${pack.expected.file}\`, ${pack.expected.bytes.toLocaleString('en-US')} bytes, SHA-256 \`${pack.expected.sha256}\`.`);
    expect(page).toContain('words version 5');
    expect(page.startsWith('# The check on a followed plan (task 3.2): the Gate B sitting, counted\n')).toBe(true);
    expect(pageOf({ madeUp: true }).startsWith('# The check on a followed plan (task 3.2): a DRY RUN')).toBe(true);
  });
  it('no text of a case and no sentence of the made-up model is on the committed page', () => {
    const texts = D.contentOf(pack.cases, pack.answers);
    expect(texts.length).toBeGreaterThan(120);
    // the check can see: the print does hold them
    const print = full.result.rows.map(S.printLineOf).join('\n');
    expect(D.leaksOf(print, texts).length).toBeGreaterThan(60);
    expect(D.leaksOf(pageOf(), texts)).toEqual([]);
    expect(D.leaksOf(pageOf({ madeUp: true }), texts)).toEqual([]);
  });
  it('planted: text put in every field of a record, in a shape code does not write, never reaches the page', () => {
    const rows = structuredClone(full.result.rows).map((r, k) => ({
      ...r,
      caseId: `zzplanted_case_${k}`, itemId: 'zzplanted_item', quote: 'ZZPLANTED quote words', line: 'ZZPLANTED line words', verdict: r.verdict ? 'zzplanted_verdict' : r.verdict,
      newItemIds: ['zzplanted_new'], givenUpItemIds: ['zzplanted_given'], flaggedItemIds: ['zzplanted_flag'], nextCheck: 'zzplanted_next', gaps: ['ZZPLANTED gap'], priceTest: { zzplanted: 'ZZPLANTED' },
      reason: 'ZZPLANTED reason, in words', why: r.ran ? undefined : 'ZZPLANTED why', refused: r.refused ? 'ZZPLANTED Refused' : r.refused,
      healthBefore: { state: 'ZZPLANTED state' }, healthAfter: { state: 'zzplanted-after' }, replacedFor: r.replacedFor.map(() => 'ZZPLANTED code'),
      removed: r.removed.map((x) => ({ ...x, code: 'ZZPLANTED code', hash: 'zzplantedhash' })),
      knownEntry: { kind: 'zzplanted', symbol: 'ZZPLANTED', text: 'ZZPLANTED known words', quote: 'ZZPLANTED known quote', source: { url: 'https://zzplanted.example' } },
      calls: [...r.calls.map((c) => ({ ...c, reason: c.ok ? null : 'ZZPLANTED call reason' })), { step: 'two', made: false, ok: false, reason: 'ZZPLANTED not sent', attempts: 0, usage: null, costUsd: 0, costKnown: true, elapsedMs: null }],
    }));
    const stopped = { pass: 'ZZPLANTED pass', n: 7, caseId: 'zzplanted_stop', why: 'ZZPLANTED why it stopped', counted: 'ZZPLANTED', callsOnIt: 1, calls: [{ step: 'zzplanted', reason: 'ZZPLANTED' }], costUsd: 'ZZPLANTED' };
    for (const result of [full.result, { ...full.result, stage: 'stopped', stopped }, { ...full.result, stage: 'stopped', stopped: { ...stopped, why: 'call_failed:ZZPLANTED', costUsd: 0.25 } }]) {
      const page = S.countsPageOf({ counts: S.countsOf(rows), result, expected: pack.expected, startedMs: 0, finishedMs: 0 });
      expect(page.toLowerCase()).not.toContain('zzplanted');
      expect(page).toContain('other');
    }
  });
  it('what keeps a case\'s or a model\'s word off the page is where the page\'s words come from: fields the check and the runner write. The shape test is a second line, not the wall', () => {
    const plant = (change) => S.countsPageOf({ counts: S.countsOf(structuredClone(full.result.rows).map(change)), result: full.result, expected: pack.expected, startedMs: 0, finishedMs: 0 });
    // never read by the counts, whatever they hold: the id, the items, the quote, the line, the stored entry, a removed sentence's hash
    expect(plant((r) => ({
      ...r, itemId: 'zzplanted', quote: 'zzplanted', line: 'zzplanted', nextCheck: 'zzplanted', newItemIds: ['zzplanted'], flaggedItemIds: ['zzplanted'], gaps: [{ code: 'zzplanted' }],
      knownEntry: { text: 'zzplanted', quote: 'zzplanted' }, removed: r.removed.map((x) => ({ ...x, hash: 'zzplanted' })),
    }))).not.toContain('zzplanted');
    // held to the check's own lists, whatever their shape: a result, a second-step verdict, a health state
    expect(plant((r) => (r.ran ? { ...r, result: 'zzplanted', verdict: r.verdict ? 'zzplanted' : r.verdict, healthBefore: { state: 'zzplanted' }, healthAfter: { state: 'zzplanted' } } : r))).not.toContain('zzplanted');
    // read as code's own words and only shape-tested: a lower-case word put there WOULD print. The check writes each of these itself
    for (const field of ['reason', 'refused']) expect(plant((r) => (r.ran ? { ...r, [field]: 'zzplanted' } : r)), field).toContain('zzplanted');
    // and so are: why a case did not run, why a sentence was replaced, and why a call failed
    expect(plant((r) => (r.ran ? r : { ...r, why: 'zzplanted' })), 'why').toContain('zzplanted');
    expect(plant((r) => ({ ...r, replacedFor: r.replacedFor.map(() => 'zzplanted') })), 'replacedFor').toContain('zzplanted');
    expect(plant((r) => ({ ...r, calls: r.calls.map((c) => ({ ...c, ok: false, reason: 'zzplanted' })) })), 'a call\'s reason').toContain('zzplanted');
    expect(plant((r) => r)).toContain('The reason `no_line` is a verdict that came with no sentence at all');
  });
  it('a word is printed only when it is shaped like one the code wrote', () => {
    for (const ok of ['quiet', 'data_gap', 'price_split_no_ratio', 'night_already_checked', 'call_failed:model_error_529', 'model_error_network', 'invisible_character', 'request_too_large']) expect(S.codeOf(ok)).toBe(ok);
    for (const no of ['NVDA', 'Farm orders fell.', 'r19-n3', 'two words', 'a:b:c', 'x'.repeat(61), 'model_error_5290', 'nvda.us', 'Quiet', '', 7, null, undefined, 'see https://example.com']) expect(S.codeOf(no)).toBe('other');
  });
  it('a sitting that stopped part way says so, by the pass and the case\'s place, never its id; and what the calls already made on that case cost', async () => {
    const onItOf = (s) => (s.callsOnIt > 0 ? `: the ${s.callsOnIt === 1 ? 'one call' : `${s.callsOnIt} calls`} already made on it cost $${s.costUsd.toFixed(4)}, which is in "Spent" and in no pass's cost` : '');
    const { result } = await sit({ capUsd: 0.15, passes: S.PASSES });
    const page = S.countsPageOf({ counts: S.countsOf(result.rows), result, expected: pack.expected, startedMs: 0, finishedMs: 0 });
    expect(page).toContain(`| The sitting | STOPPED part way, on sonnet-1, case ${result.stopped.n} of 54: the next call could have passed the cap, so it was not started (\`cap\`). The case it stopped on is not counted below${onItOf(result.stopped)} |`);
    expect(page).toContain('| Passes finished | 0 of 3 |');
    expect(page).not.toContain(result.stopped.caseId);
    // a cap that lets one first step through and no second: that one call is on no row, and the page says what it cost
    const one = await sit({ capUsd: S.callCeilingOf({ step: 'one', model: SONNET }).callMicro / 1e6 });
    expect(one.result.stopped).toMatchObject({ why: 'cap', callsOnIt: 1, counted: false });
    expect(one.result.stopped.costUsd).toBeGreaterThan(0);
    expect(Math.round(one.result.stopped.costUsd * 1e6)).toBe(Math.round(one.result.spend.usd * 1e6));
    const pageOne = S.countsPageOf({ counts: S.countsOf(one.result.rows, ONE_PASS), result: one.result, expected: pack.expected, passes: ONE_PASS, startedMs: 0, finishedMs: 0 });
    expect(pageOne).toContain(`The case it stopped on is not counted below: the one call already made on it cost $${one.result.stopped.costUsd.toFixed(4)}, which is in "Spent" and in no pass's cost |`);
    expect(pageOne).not.toContain(one.result.stopped.caseId);
  }, LONG);
  it('the exam owner\'s print: one line a case and pass, with the quotes and the lines as code stored them', () => {
    const lines = full.result.rows.map(S.printLineOf);
    expect(lines).toHaveLength(162);
    for (const [k, line] of lines.entries()) {
      const { costMicro: _micro, ...row } = full.result.rows[k];
      expect(line).not.toContain('\n');
      expect(JSON.parse(line)).toEqual(JSON.parse(JSON.stringify(row)));
    }
    const kept = JSON.parse(lines.find((l) => l.includes('"caseId":"r04-n1"')));
    expect(kept.line).toBe(pack.answers.get('r04-n1').two.line);
    expect(kept.quote).toBe(pack.answers.get('r04-n1').two.quote);
  });
  it('the lines for the founder\'s chat report: each stored quote and each model-written line, and no line that code wrote', () => {
    const text = S.forChatOf(full.result.rows);
    for (const p of S.PASSES) {
      expect(text).toContain(`- r04-n1, ${p.name}: result strained, verdict strained, sentence kept`);
      expect(text).toContain(`- r03-n1, ${p.name}: result read_through, verdict read_through, sentence report_line_is_codes`);
      expect(text).toContain(`- r15-n1, ${p.name}: result strained, verdict strained, sentence replaced (forbidden)`);
    }
    expect(text).toContain(`  - quote: ${JSON.stringify(pack.answers.get('r03-n1').two.quote)}`);
    expect(text).toContain(`  - the model's line: ${JSON.stringify(pack.answers.get('r04-n1').two.line)}`);
    expect(text.split('\n').filter((l) => l.startsWith('  - the model\'s line: '))).toHaveLength(4 * 3);
    // the model's sentence that code stored in "what we know" is listed too, also where code's line is the one shown
    expect(text.split('\n').filter((l) => l.startsWith('  - the model\'s sentence, stored in "what we know": '))).toHaveLength(5 * 3);
    expect(text).toContain(`  - the model's sentence, stored in "what we know": ${JSON.stringify(pack.answers.get('r12-n1').two.line)}`);
    // code's own line of a replaced sentence is not listed as the model's
    expect(text).not.toContain(JSON.stringify(rowOf('r15-n1').line));
    expect(text).not.toContain('r01-n1');
    expect(S.forChatOf([])).toContain('No case and pass has a quote or a model-written line.');
  });
  it('the run stop\'s facts: the models, the cases and calls, the prices and their source, the most it can cost, the variable\'s name', () => {
    const lines = S.factsLinesOf({ expected: PACK, keyName: F.KEY_NAME });
    const text = lines.join('\n');
    expect(text).toContain('cases.check-1.json, 178,027 bytes, SHA-256 209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2');
    expect(text).toContain('40 (25 ask for a paid step; the other 15 are decided by code alone)');
    expect(text).toContain(`2 on ${SONNET}, 1 on ${HAIKU}: every case in each`);
    expect(text).toContain('calls at most     150 (25 cases x 3 passes x 2 steps');
    expect(text).toContain(`${SONNET}: $2 read and $10 written, for a million tokens (the ledger's own row)`);
    expect(text).toContain(`${HAIKU}: $0.1 read and $0.5 written, for a million tokens (the runner's own row; from https://platform.claude.com/docs/en/about-claude/pricing, read 2026-12-24; no row is added to the ledger's table)`);
    expect(text).toContain('the cap           $5.00 for the whole sitting');
    expect(text).toContain('the most it costs $5.00');
    expect(text).toContain('variables read    CLAUDE_API_KEY (its name only');
    const second = S.factsLinesOf({ expected: S.PACKS['cases.check-words-1.json'], keyName: F.KEY_NAME }).join('\n');
    expect(second).toContain('cases.check-words-1.json, 73,213 bytes, SHA-256 8c65c09786ae52360b347a15cd7de6d9e4d843770d0d33a1698cfd15ce13d226');
    expect(second).toContain('20 (20 ask for a paid step; the other 0 are decided by code alone)');
    expect(second).toContain('calls at most     120 (20 cases x 3 passes x 2 steps');
  });
});

// ── 8 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('8. where it may read and write, and the one variable it reads', () => {
  it('one variable is read from the keys file, by name, and no other line of it', () => {
    const got = (value) => ({ present: true, value, why: null });
    const text = ['# a comment', 'OTHER_SERVICE_KEY=made-up-other', 'CLAUDE_API_KEY=made-up-value-1', 'EODHD_API_KEY=made-up-vendor', ''].join('\n');
    expect(F.keyOf(text)).toEqual(got('made-up-value-1'));
    expect(JSON.stringify(F.keyOf(text))).not.toMatch(/made-up-other|made-up-vendor/);
    expect(F.keyOf('CLAUDE_API_KEY="made-up-value-2"\r\n')).toEqual(got('made-up-value-2'));
    expect(F.keyOf("export CLAUDE_API_KEY='made-up-value-3'")).toEqual(got('made-up-value-3'));
    expect(F.keyOf('  CLAUDE_API_KEY = made-up-value-4  ')).toEqual(got('made-up-value-4'));
    // a comment after the value is no part of the key, with quotes or without
    expect(F.keyOf('CLAUDE_API_KEY=made-up-value-5 # the form\'s key')).toEqual(got('made-up-value-5'));
    expect(F.keyOf('CLAUDE_API_KEY="made-up-value-6" # the form\'s key')).toEqual(got('made-up-value-6'));
    expect(F.keyOf('CLAUDE_API_KEY=made-up-value-7#no space before it')).toEqual(got('made-up-value-7'));
    expect(F.keyOf('CLAUDE_API_KEY=`made-up-value-8`')).toEqual(got('made-up-value-8'));
    // set twice to one value is one key; a line that sets nothing beside it changes nothing
    expect(F.keyOf('CLAUDE_API_KEY=\nCLAUDE_API_KEY=made-up-value-9\nCLAUDE_API_KEY="made-up-value-9"\n')).toEqual(got('made-up-value-9'));
  });
  it('a name that is only like it, a comment, or an empty value is not the key', () => {
    for (const text of ['', 'XCLAUDE_API_KEY=made-up', 'CLAUDE_API_KEY_OLD=made-up', '# CLAUDE_API_KEY=made-up', 'CLAUDE_API_KEY=', 'CLAUDE_API_KEY=""', 'CLAUDE_API_KEY= # not set yet', 'claude_api_key=made-up', 'ANTHROPIC_API_KEY=made-up']) {
      expect(F.keyOf(text), text).toEqual({ present: false, value: null, why: 'absent' });
    }
    expect(F.KEY_NAME).toBe('CLAUDE_API_KEY');
  });
  it('a key line that cannot be read with certainty is refused, never guessed at: no first call is made with a quote, a space or a comment in the key', () => {
    for (const text of [
      'CLAUDE_API_KEY=made up value', 'CLAUDE_API_KEY="made-up-value', 'CLAUDE_API_KEY="made-up" trailing', 'CLAUDE_API_KEY="made-up\\nvalue"', 'CLAUDE_API_KEY=made-up-value"',
      'CLAUDE_API_KEY=made\\up', 'CLAUDE_API_KEY="made-up-value-1"\nCLAUDE_API_KEY=made up', 'CLAUDE_API_KEY=made-up-value;',
    ]) expect(F.keyOf(text), text).toEqual({ present: false, value: null, why: 'unreadable' });
    expect(F.keyOf('CLAUDE_API_KEY=made-up-value-1\nCLAUDE_API_KEY=made-up-value-2\n')).toEqual({ present: false, value: null, why: 'set_twice' });
  });
  it('a database\'s, a vendor\'s, a search\'s and the model SDK\'s own variables are removed from the process, by name', () => {
    const env = {
      PATH: 'p', HOME: 'h', TZ: 'UTC', NODE_OPTIONS: 'n', CLAUDE_CODE_ENTRYPOINT: 'x',
      ANTHROPIC_BASE_URL: 'u', ANTHROPIC_AUTH_TOKEN: 't', ANTHROPIC_API_KEY: 'k', ANTHROPIC_LOG: 'l', anthropic_base_url: 'u2', CLAUDE_API_KEY: 'c',
      GOOGLE_APPLICATION_CREDENTIALS: 'g', FIREBASE_SERVICE_ACCOUNT: 'f', FIREBASE_PROJECT_ID: 'f2', GCLOUD_PROJECT: 'g2', GOOGLE_CLOUD_PROJECT: 'g3',
      EODHD_API_KEY: 'e', EXA_API_KEY: 'x', ELEVENLABS_API_KEY: 'v', CRON_SECRET: 's',
    };
    const names = F.scrubEnv(env);
    expect(env).toEqual({ PATH: 'p', HOME: 'h', TZ: 'UTC', NODE_OPTIONS: 'n', CLAUDE_CODE_ENTRYPOINT: 'x' });
    expect(names).toEqual(['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'ANTHROPIC_LOG', 'CLAUDE_API_KEY', 'CRON_SECRET', 'ELEVENLABS_API_KEY', 'EODHD_API_KEY', 'EXA_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_SERVICE_ACCOUNT', 'GCLOUD_PROJECT', 'GOOGLE_APPLICATION_CREDENTIALS', 'GOOGLE_CLOUD_PROJECT', 'anthropic_base_url']);
    expect(F.scrubEnv(env)).toEqual([]);
  });
  it('no variable changes the cap, the pack, the passes or a price: the runner touches the environment only to scrub it and to hand the adapter the one key', () => {
    const reads = (name) => stripComments(textOf(name)).match(/process\.env\b|(?<![.\w])env\s*(?:\.\s*\w+|\[[^\]]*\])/g) ?? [];
    expect(reads('sitting.mjs')).toEqual([]);
    expect(reads('files.mjs')).toEqual(['env[k]']);
    expect(reads('main.mjs')).toEqual(['env[KEY_NAME]', 'env[KEY_NAME]', 'env[KEY_NAME]']);
    expect(reads('run.mjs')).toEqual(['process.env']);
  });
  it('inside the repository or outside it', () => {
    const repo = path.resolve('/made-up/repo');
    expect(F.insideOf(repo, repo)).toBe(true);
    expect(F.insideOf(repo, path.join(repo, 'docs', 'audits', 'x.md'))).toBe(true);
    expect(F.insideOf(repo, path.join(repo, '..', 'repo', 'x'))).toBe(true);
    expect(F.insideOf(repo, path.join(repo, '..', 'repo-two', 'x'))).toBe(false);
    expect(F.insideOf(repo, path.resolve('/made-up'))).toBe(false);
    expect(F.insideOf(repo, path.resolve('/elsewhere/cases.json'))).toBe(false);
    // a folder whose own name starts with two dots is inside; only a path that climbs out is outside
    expect(F.insideOf(repo, path.join(repo, '..print'))).toBe(true);
    expect(F.insideOf(repo, path.join(repo, '..print', 'x'))).toBe(true);
    expect(F.insideOf(repo, path.join(repo, '...'))).toBe(true);
    expect(F.insideOf(repo, path.join(repo, '..'))).toBe(false);
  });
  it('the repository is this checkout and, from a worktree, the main checkout that holds every worktree', () => {
    const wt = path.resolve('/made-up/main/.claude/worktrees/one');
    expect(F.repoRootsOf(wt, null)).toEqual([wt]);
    expect(F.repoRootsOf(wt, 'gitdir: /made-up/main/.git/worktrees/one\n')).toEqual([wt, path.resolve('/made-up/main')]);
    // a gitdir in the Windows form, with its line ending. On Windows that path stands on its own; on Linux a `C:` path
    // is a relative one, read from the checkout like any other
    expect(F.repoRootsOf(wt, 'gitdir: C:\\made-up\\main\\.git\\worktrees\\one\r\n')).toEqual([wt, path.resolve(wt, 'C:/made-up/main')]);
    const roots = F.repoRootsOf(wt, 'gitdir: /made-up/main/.git/worktrees/one\n');
    expect(F.repoHolding(roots, path.resolve('/made-up/main/.claude/worktrees/two/cases.json'))).toBe(path.resolve('/made-up/main'));
    expect(F.repoHolding(roots, path.join(wt, 'x'))).toBe(wt);
    expect(F.repoHolding(roots, path.resolve('/made-up/elsewhere/cases.json'))).toBe(null);
    // a `gitdir` written as a relative path is read from the checkout, as git reads it, not from where the run was started
    const kept = path.resolve('/made-up/main/kept-here');
    expect(F.repoRootsOf(kept, 'gitdir: ../.git/worktrees/kept-here\n')).toEqual([kept, path.resolve('/made-up/main')]);
  });
  it('the arguments: the cases file, where the print goes, the keys file, the go, the facts; and nothing else', () => {
    expect(F.argsOf([])).toEqual({ ok: true, cases: null, print: null, keys: null, go: false, facts: false });
    expect(F.argsOf(['c.json', '--print', 'out', '--keys', 'k.env', '--founder-said-go'])).toEqual({ ok: true, cases: 'c.json', print: 'out', keys: 'k.env', go: true, facts: false });
    expect(F.argsOf(['--facts'])).toMatchObject({ ok: true, facts: true, go: false });
    expect(F.argsOf(['--print'])).toEqual({ ok: false, why: '--print needs a path' });
    expect(F.argsOf(['--print', '--founder-said-go'])).toEqual({ ok: false, why: '--print needs a path' });
    expect(F.argsOf(['a.json', 'b.json'])).toEqual({ ok: false, why: 'more than one cases file was named' });
    // no argument raises the cap, names another pack, another model or another price, or says "go" in other words
    for (const a of ['--cap', '--cap=50', '--sha256', '--model', '--passes', '--price', '--go', '--yes', '--force', '--founder-said-go=1']) expect(F.argsOf(['c.json', a]), a).toEqual({ ok: false, why: `an option this run does not know: ${a}` });
  });
  it('the counts page is named by the day the sitting started, in US Central', () => {
    const repo = path.resolve('/made-up/repo');
    expect(F.centralDayOf(Date.parse('2026-12-24T05:30:00Z'))).toBe('20261223');
    expect(F.centralDayOf(Date.parse('2026-12-24T06:00:00Z'))).toBe('20261224');
    expect(F.countsPagePathOf(repo, Date.parse('2026-12-24T18:00:00Z'))).toBe(path.join(repo, 'docs', 'audits', '20261224_PLAN_CHECK_GATE_B_SITTING_COUNTS.md'));
  });
});

// ── 9 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('9. the runner, from its arguments to its two outputs', () => {
  let tmp;
  let repo;
  let outside;
  let packPath;
  let namedPath;
  let n = 0;
  beforeAll(() => {
    tmp = mkdtempSync(path.join(os.tmpdir(), 'pd-sitting-test-'));
    repo = path.join(tmp, 'repo');
    outside = path.join(tmp, 'outside');
    mkdirSync(path.join(repo, '.git'), { recursive: true });
    mkdirSync(path.join(repo, 'docs', 'audits'), { recursive: true });
    mkdirSync(outside, { recursive: true });
    packPath = path.join(outside, 'dry-pack.json');
    writeFileSync(packPath, pack.bytes);
    // the made-up pack again, under the name of a real one: what a run that is not a dry run needs to get past the name
    namedPath = path.join(outside, 'cases.check-1.json');
    writeFileSync(namedPath, pack.bytes);
  });
  afterAll(() => { rmSync(tmp, { recursive: true, force: true }); });

  const fresh = (name) => { n += 1; return path.join(outside, `${name}-${n}`); };
  const dryOf = (extra = {}) => {
    const t = D.dryTurnOf(pack.answers);
    return { made: t.made, dry: { expected: pack.expected, turn: t.turn, foundOf: D.dryFoundOf(pack.answers), countsPath: fresh('counts.md'), ...extra } };
  };
  async function main(argv, { dry = null, env = {}, checkout = repo, now = () => Date.parse('2026-12-24T18:00:00Z'), io = null } = {}) {
    const lines = [];
    const code = await sittingMain({ argv, env, say: (l) => lines.push(l), checkout, dry, now, io });
    return { code, lines, text: lines.join('\n'), env };
  }
  const refusedWith = (r, words) => { expect(r.code).toBe(EXIT.refused); expect(r.text).toContain(`REFUSED: ${words}`); expect(r.lines.at(-1)).toBe('Nothing was spent.'); };

  it('the exit codes and the command', () => {
    expect(EXIT).toEqual({ ok: 0, refused: 2, stopped: 3 });
    expect(COMMAND).toBe('node scripts/experiments/plan-check-sitting/run.mjs <cases file> --print <folder outside the repository> --founder-said-go');
  });
  it('--facts prints the run stop\'s facts for the pack its command line names, or for every pack, and reads nothing', async () => {
    const one = await main(['cases.check-words-1.json', '--facts'], { checkout: path.join(tmp, 'no-such-checkout') });
    expect(one.code).toBe(EXIT.ok);
    expect(one.text).toContain('cases.check-words-1.json, 73,213 bytes');
    expect(one.text).toContain('calls at most     120');
    expect(one.text).not.toContain('cases.check-1.json');
    refusedWith(await main(['cases.check-9.json', '--facts']), 'the cases file\'s name is not one of the packs this runner knows: cases.check-1.json, cases.check-words-1.json');
    const r = await main(['--facts'], { checkout: path.join(tmp, 'no-such-checkout') });
    expect(r.code).toBe(EXIT.ok);
    expect(r.text).toContain('20 (20 ask for a paid step');
    expect(r.text).toContain('40 (25 ask for a paid step');
    expect(r.text).toContain('calls at most     150');
    expect(r.text).toContain('the most it costs $5.00');
    expect(r.text).toContain(`the command       ${COMMAND}`);
    expect(r.lines.at(-1)).toBe('Nothing was read and nothing was spent.');
  });
  it('what it will not start on', async () => {
    refusedWith(await main([]), 'the cases file\'s path is needed');
    refusedWith(await main([packPath]), '--print <folder> is needed');
    refusedWith(await main([packPath, '--print', fresh('p'), '--cap', '50']), 'an option this run does not know: --cap');
    // a file whose name is no entry of the table, with or without the go: refused by its name, which is not repeated
    for (const go of [[], ['--founder-said-go']]) {
      const dir = fresh('p');
      const r = await main([packPath, '--print', dir, ...go]);
      refusedWith(r, 'the cases file\'s name is not one of the packs this runner knows: cases.check-1.json, cases.check-words-1.json');
      expect(r.text).not.toContain('dry-pack');
      expect(existsSync(dir)).toBe(false);
    }
    refusedWith(await main([path.join(outside, 'no-such-file.json'), '--print', fresh('p')]), 'the cases file is not there');
  });
  it('a cases file inside the repository is refused, and so is a print folder inside it', async () => {
    const inside = path.join(repo, 'scripts', 'cases-copy.json');
    mkdirSync(path.dirname(inside), { recursive: true });
    writeFileSync(inside, pack.bytes);
    refusedWith(await main([inside, '--print', fresh('p'), '--founder-said-go'], dryOf()), 'the cases file is inside the repository');
    refusedWith(await main([packPath, '--print', path.join(repo, 'docs', 'print'), '--founder-said-go'], dryOf()), 'the print\'s folder is inside the repository');
    expect(existsSync(path.join(repo, 'docs', 'print'))).toBe(false);
  });
  it('from a worktree, the main checkout and every other worktree are inside the repository too', async () => {
    const mainRepo = path.join(tmp, 'main-repo');
    const wt = path.join(mainRepo, '.claude', 'worktrees', 'one');
    mkdirSync(path.join(mainRepo, '.git', 'worktrees', 'one'), { recursive: true });
    mkdirSync(wt, { recursive: true });
    writeFileSync(path.join(wt, '.git'), `gitdir: ${path.join(mainRepo, '.git', 'worktrees', 'one')}\n`);
    const inMain = path.join(mainRepo, 'cases-copy.json');
    writeFileSync(inMain, pack.bytes);
    refusedWith(await main([inMain, '--print', fresh('p')], { ...dryOf(), checkout: wt }), 'the cases file is inside the repository');
    refusedWith(await main([packPath, '--print', path.join(mainRepo, '.claude', 'worktrees', 'two', 'print')], { ...dryOf(), checkout: wt }), 'the print\'s folder is inside the repository');
  });
  it('a print folder that is not empty is refused: a sitting never writes over another\'s print', async () => {
    const used = fresh('used');
    mkdirSync(used, { recursive: true });
    writeFileSync(path.join(used, 'print.jsonl'), 'an earlier sitting\n');
    refusedWith(await main([packPath, '--print', used, '--founder-said-go'], dryOf()), 'the print\'s folder is not empty');
    expect(readFileSync(path.join(used, 'print.jsonl'), 'utf8')).toBe('an earlier sitting\n');
    expect(readdirSync(used)).toEqual(['print.jsonl']);
  });
  it('a counts page that is already there is not written over', async () => {
    const page = path.join(repo, 'docs', 'audits', '20261224_PLAN_CHECK_GATE_B_SITTING_COUNTS.md');
    writeFileSync(page, 'an earlier sitting\n');
    try {
      refusedWith(await main([namedPath, '--print', fresh('p')]), 'a counts page is already there (20261224_PLAN_CHECK_GATE_B_SITTING_COUNTS.md)');
      expect(readFileSync(page, 'utf8')).toBe('an earlier sitting\n');
    } finally { rmSync(page); }
    const d = dryOf();
    writeFileSync(d.dry.countsPath, 'an earlier dry run\n');
    refusedWith(await main([packPath, '--print', fresh('p'), '--founder-said-go'], d), 'a counts page is already there');
    expect(d.made).toEqual([]);
  });
  it('a dry run\'s counts page is never written inside the repository', async () => {
    const d = dryOf({ countsPath: path.join(repo, 'docs', 'audits', 'dry.md') });
    refusedWith(await main([packPath, '--print', fresh('p'), '--founder-said-go'], d), 'a dry run\'s counts page is never written inside the repository');
    expect(d.made).toEqual([]);
  });
  it('the paid entry refuses the made-up pack on its size, with or without the go, before the keys file is read, and leaves nothing behind', async () => {
    for (const go of [[], ['--founder-said-go']]) {
      const printDir = fresh('p');
      const r = await main([namedPath, '--print', printDir, '--keys', path.join(outside, 'no-such-keys'), ...go], { env: { ANTHROPIC_BASE_URL: 'made-up-host', PATH: 'p' } });
      refusedWith(r, `this is not the pack: it is ${pack.bytes.length} bytes, and the pack is 178027`);
      // the same bytes under the other pack's name are held to the other pack's numbers
      const other = path.join(outside, 'cases.check-words-1.json');
      writeFileSync(other, pack.bytes);
      refusedWith(await main([other, '--print', fresh('p'), '--keys', path.join(outside, 'no-such-keys'), ...go]), `this is not the pack: it is ${pack.bytes.length} bytes, and the pack is 73213`);
      expect(r.text).not.toContain('load ');
      // with the go the print's folder was made and written to once, before anything else: it is taken away again
      expect(existsSync(printDir)).toBe(false);
      expect(readdirSync(path.join(repo, 'docs', 'audits'))).toEqual([]);
      // the keys file is not read: the one named here does not exist, and that was not the refusal
      expect(r.text).not.toContain('keys file');
      expect(r.text).not.toContain('CLAUDE_API_KEY: present');
      expect(r.text).toContain('variables removed from this process, by name: ANTHROPIC_BASE_URL');
      expect(r.text).not.toContain('made-up-host');
      expect(r.env).toEqual({ PATH: 'p' });
    }
  });

  // The paid path's own turn on a made-up pack (`dry` with no turn): one case that pays nothing, so no call is made.
  const quiet = () => {
    const file = D.packFileOf([caseOf('r01-n1')], { reachAModel: 0 });
    const at = path.join(outside, 'one-quiet-case.json');
    writeFileSync(at, file.bytes);
    return { path: at, dry: { expected: file.expected, foundOf: D.dryFoundOf(pack.answers), countsPath: fresh('counts.md') } };
  };
  it('with the go, when every case has loaded: one variable is read from the keys file, and only "present" is said', async () => {
    const q = quiet();
    const keys = path.join(outside, 'made-up-keys.env');
    writeFileSync(keys, 'OTHER_SERVICE_KEY=made-up-other\nCLAUDE_API_KEY="made-up-not-a-key" # the form\'s\n');
    const printDir = fresh('p');
    const r = await main([q.path, '--print', printDir, '--keys', keys, '--founder-said-go'], { dry: q.dry, env: { ANTHROPIC_BASE_URL: 'made-up-host', PATH: 'p' } });
    expect(r.code).toBe(EXIT.ok);
    expect(r.text).toContain('  CLAUDE_API_KEY: present');
    expect(r.text).not.toMatch(/made-up-not-a-key|made-up-other|made-up-host/);
    // read after the load and the facts, and before the passes
    const at = (words) => r.lines.findIndex((l) => l.includes(words));
    expect(at('load 01/1  r01-n1  ok')).toBeGreaterThan(0);
    expect(at('the most it costs')).toBeGreaterThan(at('load 01/1  r01-n1  ok'));
    expect(at('CLAUDE_API_KEY: present')).toBeGreaterThan(at('the most it costs'));
    expect(at('Every case loaded. The passes start now.')).toBeGreaterThan(at('CLAUDE_API_KEY: present'));
    expect(at('sonnet-1  01/1')).toBeGreaterThan(at('Every case loaded. The passes start now.'));
    // gone from the process when the run ends, and in no file
    expect(r.env).toEqual({ PATH: 'p' });
    for (const f of readdirSync(printDir)) expect(readFileSync(path.join(printDir, f), 'utf8'), f).not.toMatch(/made-up-not-a-key|made-up-other/);
    expect(readFileSync(q.dry.countsPath, 'utf8')).not.toMatch(/made-up-not-a-key|made-up-other/);
  });
  it('with the go and no key that can be read with certainty, the paid entry stops before any call and leaves nothing behind', async () => {
    const tries = [
      [null, 'the keys file could not be read'], // the default file: the made-up repository has none
      ['OTHER_SERVICE_KEY=made-up-other\n', 'CLAUDE_API_KEY is not in the keys file'],
      ['CLAUDE_API_KEY=made up value\n', 'the line that sets CLAUDE_API_KEY is not in a form this runner reads with certainty'],
      ['CLAUDE_API_KEY="made-up-value" and more\n', 'the line that sets CLAUDE_API_KEY is not in a form this runner reads with certainty'],
      ['CLAUDE_API_KEY=made-up-1\nCLAUDE_API_KEY=made-up-2\n', 'CLAUDE_API_KEY is set twice in the keys file, to two different values'],
    ];
    for (const [text, words] of tries) {
      const q = quiet();
      const keys = path.join(outside, 'tried-keys.env');
      if (text !== null) writeFileSync(keys, text);
      const printDir = fresh('p');
      const r = await main([q.path, '--print', printDir, ...(text === null ? [] : ['--keys', keys]), '--founder-said-go'], { dry: q.dry });
      refusedWith(r, words);
      expect(r.text).not.toMatch(/made up value|made-up-value|made-up-1|made-up-2|made-up-other/);
      expect(r.text).toContain('load 01/1  r01-n1  ok');
      expect(r.text).not.toContain('The passes start now');
      expect(existsSync(printDir)).toBe(false);
      expect(existsSync(q.dry.countsPath)).toBe(false);
      expect(r.env).toEqual({});
    }
  });
  it('the default keys file is the main checkout\'s, never one outside the repository', async () => {
    const q = quiet();
    writeFileSync(path.join(repo, '.env.local'), 'CLAUDE_API_KEY=made-up-default-key\n');
    try {
      const r = await main([q.path, '--print', fresh('p'), '--founder-said-go'], { dry: q.dry });
      expect(r.code).toBe(EXIT.ok);
      expect(r.text).toContain('  CLAUDE_API_KEY: present');
      expect(r.text).not.toContain('made-up-default-key');
    } finally { rmSync(path.join(repo, '.env.local')); }
  });
  it('from a worktree, the default keys file is the main checkout\'s, not the worktree\'s', async () => {
    const mainRepo = path.join(tmp, 'main-repo-keys');
    const wt = path.join(mainRepo, '.claude', 'worktrees', 'one');
    mkdirSync(path.join(mainRepo, '.git', 'worktrees', 'one'), { recursive: true });
    mkdirSync(wt, { recursive: true });
    writeFileSync(path.join(wt, '.git'), `gitdir: ${path.join(mainRepo, '.git', 'worktrees', 'one')}\n`);
    const run = () => { const q = quiet(); return main([q.path, '--print', fresh('p'), '--founder-said-go'], { dry: q.dry, checkout: wt }); };
    refusedWith(await run(), 'the keys file could not be read');
    writeFileSync(path.join(wt, '.env.local'), 'CLAUDE_API_KEY=made-up-worktree-key\n');
    refusedWith(await run(), 'the keys file could not be read');
    writeFileSync(path.join(mainRepo, '.env.local'), 'CLAUDE_API_KEY=made-up-main-key\n');
    const r = await run();
    expect(r.code).toBe(EXIT.ok);
    expect(r.text).toContain('  CLAUDE_API_KEY: present');
    expect(r.text).not.toMatch(/made-up-main-key|made-up-worktree-key/);
  });
  it('the paid path end to end, with the network replaced: the key from the keys file, the form\'s own adapter, each request and its cost', async () => {
    const ids = ['r01-n1', 'r03-n1', 'r04-n1', 'r12-n1', 'r15-n1'];
    const cases = ids.map(caseOf);
    // the order of the calls, and what each is answered, from the same cases on the made-up turn
    const asked = [];
    const made = await sit({ cases, passes: S.PASSES, turn: (args, about, dryTurn) => { asked.push(about); return dryTurn(args, about); } });
    expect(made.result.stage).toBe('done');
    expect(asked.length).toBe(8 * 3);
    const file = D.packFileOf(cases, { reachAModel: 4 });
    const smallPath = path.join(outside, 'five-cases.json');
    writeFileSync(smallPath, file.bytes);
    const keys = path.join(outside, 'stand-in-keys.env');
    writeFileSync(keys, 'CLAUDE_API_KEY=made-up-key-for-the-stand-in\n');

    const requests = [];
    const realFetch = globalThis.fetch;
    const realEnv = { ...process.env };
    process.env.ANTHROPIC_BASE_URL = 'https://redirected.invalid';
    process.env.ANTHROPIC_AUTH_TOKEN = 'made-up-token';
    globalThis.fetch = async (url, init) => {
      const body = JSON.parse(init.body);
      const headers = new Headers(init.headers);
      const about = asked[requests.length];
      requests.push({ url: String(url), key: headers.get('x-api-key'), auth: headers.get('authorization'), body });
      const answer = pack.answers.get(about.caseId)[about.step];
      return new Response(JSON.stringify({
        id: 'msg_made_up', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: JSON.stringify(answer) }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 50 },
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    try {
      const printDir = fresh('p');
      const r = await main([smallPath, '--print', printDir, '--keys', keys, '--founder-said-go'], { dry: { expected: file.expected, foundOf: D.dryFoundOf(pack.answers), countsPath: fresh('counts.md') }, env: process.env });
      expect(r.code).toBe(EXIT.ok);
      expect(requests).toHaveLength(asked.length);
      // every request went to the vendor's own address with the key from the keys file and no other credential: the
      // host and the token planted in the environment were removed before the adapter was loaded
      expect([...new Set(requests.map((q) => q.url))]).toEqual(['https://api.anthropic.com/v1/messages']);
      expect([...new Set(requests.map((q) => q.key))]).toEqual(['made-up-key-for-the-stand-in']);
      expect(requests.every((q) => q.auth === null)).toBe(true);
      expect(r.text).toContain('variables removed from this process, by name: ');
      expect(r.text).toMatch(/by name: .*ANTHROPIC_AUTH_TOKEN, ANTHROPIC_BASE_URL/);
      // each request's model, output cap and thinking setting are the pass's and the step's own
      for (const [k, q] of requests.entries()) {
        const about = asked[k];
        expect(q.body.model, String(k)).toBe(about.model);
        expect(q.body.max_tokens, String(k)).toBe(about.step === 'one' ? 300 : 600);
        expect(q.body.thinking, String(k)).toEqual(about.model === SONNET ? { type: 'between_tools' } : { type: 'disabled' });
        expect(q.body.output_config.format.type).toBe('json_schema');
      }
      // each call's cost is its reported usage at the model's price
      const rows = readFileSync(path.join(printDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      expect(rows).toHaveLength(ids.length * 3);
      for (const row of rows) {
        for (const c of row.calls) {
          expect(c).toMatchObject({ made: true, ok: true, attempts: 1, usage: { input: 1000, output: 50 }, costKnown: true });
          expect(Math.round(c.costUsd * 1e6)).toBe(row.model === SONNET ? 2_500 : 125);
        }
      }
      expect(r.text).toContain(`calls made ${asked.length}; would have spent $${((16 * 2_500 + 8 * 125) / 1e6).toFixed(4)} of the $5.00 cap`);
      // and the records are the made-up turn's own, case by case and pass by pass
      expect(rows.map(D.sameAnswerOf)).toEqual(JSON.parse(JSON.stringify(made.result.rows.map(D.sameAnswerOf))));
      // the key is in no printed line and no file, and is gone from the process
      expect(r.text).not.toContain('made-up-key-for-the-stand-in');
      for (const f of readdirSync(printDir)) expect(readFileSync(path.join(printDir, f), 'utf8'), f).not.toContain('made-up-key-for-the-stand-in');
      expect(process.env.CLAUDE_API_KEY).toBe(undefined);
    } finally {
      globalThis.fetch = realFetch;
      for (const k of Object.keys(process.env)) if (!Object.hasOwn(realEnv, k)) delete process.env[k];
      Object.assign(process.env, realEnv);
    }
  }, LONG);
  it('a dry run without the go loads every case, prints the facts, and writes nothing', async () => {
    const d = dryOf();
    const printDir = fresh('p');
    const r = await main([packPath, '--print', printDir], d);
    expect(r.code).toBe(EXIT.ok);
    expect(r.lines.filter((l) => l.startsWith('load ') && l.endsWith('  ok'))).toHaveLength(54);
    expect(r.lines.at(-1)).toBe('Every case loaded. Nothing was spent: the passes need --founder-said-go.');
    expect(d.made).toEqual([]);
    expect(existsSync(printDir)).toBe(false);
    expect(existsSync(d.dry.countsPath)).toBe(false);
  }, LONG);
  it('a dry run with the go: the load lines, the three passes, and both outputs', async () => {
    const d = dryOf();
    const printDir = fresh('p');
    const r = await main([packPath, '--print', printDir, '--founder-said-go'], { ...d, env: { ANTHROPIC_API_KEY: 'made-up', PATH: 'p' } });
    expect(r.code).toBe(EXIT.ok);
    expect(r.lines[0]).toBe('A DRY RUN of the Gate B sitting, on a made-up pack with a made-up model turn. No call is made.');
    expect(r.env).toEqual({ PATH: 'p' });
    expect(r.text).not.toContain('CLAUDE_API_KEY: present');
    const firstRun = r.lines.findIndex((l) => l.startsWith('sonnet-1  '));
    const lastLoad = r.lines.findLastIndex((l) => l.startsWith('load '));
    expect(lastLoad).toBeGreaterThan(50);
    expect(firstRun).toBeGreaterThan(lastLoad);
    expect(d.made).toHaveLength(pack.steps * 3);
    // the most the sitting can cost is printed once, after the load and before the first case is run
    const most = r.lines.findIndex((l) => l.includes('the most it costs $5.00'));
    expect(most).toBeGreaterThan(lastLoad);
    expect(most).toBeLessThan(firstRun);
    expect(r.lines.filter((l) => l.includes('the most it costs'))).toHaveLength(1);
    expect(readdirSync(printDir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
    expect(JSON.parse(readFileSync(path.join(printDir, 'started.json'), 'utf8'))).toMatchObject({ madeUp: true, capUsd: 5, startedAt: '2026-12-24T18:00:00.000Z', pack: { sha256: pack.expected.sha256, cases: 54 } });
    const page = readFileSync(d.dry.countsPath, 'utf8');
    expect(page).toBe(readFileSync(path.join(printDir, 'counts.md'), 'utf8'));
    expect(page.startsWith('# The check on a followed plan (task 3.2): a DRY RUN')).toBe(true);
    expect(D.leaksOf(page, D.contentOf(pack.cases, pack.answers))).toEqual([]);
    const rows = readFileSync(path.join(printDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(rows).toHaveLength(162);
    expect(rows.map((x) => x.caseId).slice(0, 54)).toEqual(pack.cases.map((c) => c.caseId));
    expect(readFileSync(path.join(printDir, 'load.txt'), 'utf8').trim().split('\n')).toHaveLength(54);
    expect(JSON.parse(readFileSync(path.join(printDir, 'sitting.json'), 'utf8'))).toMatchObject({ madeUp: true, stage: 'done', stopped: null, rows: 162, pack: { sha256: pack.expected.sha256 }, spend: { calls: pack.steps * 3, capUsd: 5 } });
    expect(readFileSync(path.join(printDir, 'for-chat.md'), 'utf8')).toBe(S.forChatOf(rows.map((x) => ({ ...x, costMicro: 0 })), full.result.written));
    expect(r.text).toContain(`${SONNET}: sentences judged 12; kept 8; replaced by code 2 (by reason: forbidden 2); refused for an invisible character 0; passed and not shown 2; on a report, the line is code's 6; of the kept, 0 had the answer's own ending dropped (none); ending dropped and then refused: 0 (none); passed and not shown with an ending dropped: none`);
    expect(r.lines.at(-1)).toBe('Finished: every pass ran every case.');
    // nothing of it is in the repository
    expect(readdirSync(path.join(repo, 'docs', 'audits'))).toEqual([]);
  }, LONG);
  it('a sentence as the model wrote it is in the chat-only file, and in no other file and no printed line', async () => {
    const answers = new Map(pack.answers);
    const a = pack.answers.get('r04-n1');
    answers.set('r04-n1', { ...a, two: { ...a.two, line: `${a.two.line}"}` } });
    const t = D.dryTurnOf(answers);
    const printDir = fresh('p');
    const d = dryOf({ turn: t.turn });
    const r = await main([packPath, '--print', printDir, '--founder-said-go'], d);
    expect(r.code).toBe(EXIT.ok);
    // the refused one whole, and the trimmed one with its ending
    const refused = JSON.stringify(pack.answers.get('r15-n1').two.line).slice(1, -1);
    const trimmed = JSON.stringify(answers.get('r04-n1').two.line).slice(1, -1);
    const files = readdirSync(printDir);
    expect(files).toHaveLength(7);
    for (const raw of [refused, trimmed]) expect(files.filter((f) => readFileSync(path.join(printDir, f), 'utf8').includes(raw))).toEqual(['for-chat.md']);
    // looked for unescaped too, on the page and in what the run printed
    for (const text of [r.text, readFileSync(d.dry.countsPath, 'utf8'), ...files.filter((f) => f !== 'for-chat.md').map((f) => readFileSync(path.join(printDir, f), 'utf8'))]) for (const raw of [pack.answers.get('r15-n1').two.line, answers.get('r04-n1').two.line, trimmed]) expect(text).not.toContain(raw);
  }, LONG);
  it('a dry run that stops on the cap exits 3, says where, and still writes what it has', async () => {
    const d = dryOf({ capUsd: 0.15 });
    const printDir = fresh('p');
    const r = await main([packPath, '--print', printDir, '--founder-said-go'], d);
    expect(r.code).toBe(EXIT.stopped);
    expect(r.lines.at(-1)).toMatch(/^STOPPED part way: pass sonnet-1, case \d+ \(r\d+-n\d\): cap\. That case has no row(?:; the \d call\(s\) already made on it cost \$\d\.\d{4})?\. Do not start it again without a new go\.$/);
    const sitting = JSON.parse(readFileSync(path.join(printDir, 'sitting.json'), 'utf8'));
    expect(sitting).toMatchObject({ stage: 'stopped', stopped: { why: 'cap' }, spend: { capUsd: 0.15 } });
    expect(sitting.spend.usd).toBeLessThanOrEqual(0.15);
    expect(d.made).toHaveLength(sitting.spend.calls);
    expect(readFileSync(d.dry.countsPath, 'utf8')).toContain('STOPPED part way');
  }, LONG);
  it('one case that does not load: every line is printed, nothing is called and nothing is written', async () => {
    const file = D.packFileOf(pack.cases.map((c, k) => (k === 6 ? { ...c, night: 'tomorrow' } : c)), { reachAModel: pack.reach });
    const brokenPath = path.join(outside, 'one-case-broken.json');
    writeFileSync(brokenPath, file.bytes);
    const d = dryOf({ expected: file.expected });
    const printDir = fresh('p');
    const r = await main([brokenPath, '--print', printDir, '--founder-said-go'], d);
    refusedWith(r, '1 of 54 cases did not load');
    expect(r.lines.filter((l) => l.startsWith('load '))).toHaveLength(54);
    expect(r.lines.filter((l) => l.endsWith('REFUSED: night'))).toEqual(['load 07/54  r06-n2  REFUSED: night']);
    expect(d.made).toEqual([]);
    expect(existsSync(printDir)).toBe(false);
    expect(existsSync(d.dry.countsPath)).toBe(false);
  }, LONG);
  it('one changed byte: refused on its hash, with nothing loaded', async () => {
    const changed = Buffer.from(pack.bytes);
    changed[changed.length - 20] ^= 0x01;
    const changedPath = path.join(outside, 'one-byte-changed.json');
    writeFileSync(changedPath, changed);
    const d = dryOf();
    const r = await main([changedPath, '--print', fresh('p'), '--founder-said-go'], d);
    refusedWith(r, 'this is not the pack: its SHA-256 is ');
    expect(r.text).toContain(`and the pack's is ${pack.expected.sha256}`);
    expect(r.text).not.toContain('load ');
    expect(d.made).toEqual([]);
  });
  it('a cases path that is a folder, and a print path that is a file, are refused in plain words', async () => {
    refusedWith(await main([outside, '--print', fresh('p')]), 'the cases file\'s path is a folder, not a file');
    const file = path.join(outside, 'a-file-not-a-folder');
    writeFileSync(file, 'x');
    refusedWith(await main([packPath, '--print', file, '--founder-said-go'], dryOf()), 'the print\'s path is a file, not a folder');
    expect(readFileSync(file, 'utf8')).toBe('x');
  });
  it('a print folder that cannot be made is found before anything is read or spent', async () => {
    const file = path.join(outside, 'a-file-in-the-way');
    writeFileSync(file, 'x');
    const d = dryOf();
    const r = await main([packPath, '--print', path.join(file, 'print'), '--founder-said-go'], d);
    refusedWith(r, 'the print\'s folder cannot be written (Error E');
    expect(d.made).toEqual([]);
    expect(r.text).not.toContain('load ');
    expect(existsSync(d.dry.countsPath)).toBe(false);
  });
  it('with the go, both places the sitting writes to are written to once before the pack is read, and the test files are taken away', async () => {
    // a wrong file, with the go: refused on its size. The print's folder was there already (and stays, empty); the counts page's folder was made
    const printDir = fresh('p');
    mkdirSync(printDir);
    const countsDir = fresh('counts-folder');
    const r = await main([path.join(outside, 'one-quiet-case.json'), '--print', printDir, '--founder-said-go'], { dry: { expected: pack.expected, turn: D.dryTurnOf(pack.answers).turn, foundOf: null, countsPath: path.join(countsDir, 'counts.md') } });
    refusedWith(r, 'this is not the pack: it is ');
    expect(readdirSync(printDir)).toEqual([]);
    expect(readdirSync(countsDir)).toEqual([]);
  });
  it('a path that only looks outside is inside: a folder named with two dots, and a worktree of this repository kept elsewhere', async () => {
    refusedWith(await main([packPath, '--print', path.join(repo, '..print'), '--founder-said-go'], dryOf()), 'the print\'s folder is inside the repository');
    expect(existsSync(path.join(repo, '..print'))).toBe(false);
    // a second worktree of the same repository, kept outside the main checkout: its `.git` names the repository it belongs to
    const elsewhere = path.join(tmp, 'a-worktree-kept-elsewhere');
    mkdirSync(path.join(repo, '.git', 'worktrees', 'elsewhere'), { recursive: true });
    mkdirSync(path.join(elsewhere, 'deep'), { recursive: true });
    writeFileSync(path.join(elsewhere, '.git'), `gitdir: ${path.join(repo, '.git', 'worktrees', 'elsewhere')}\n`);
    refusedWith(await main([packPath, '--print', path.join(elsewhere, 'deep', 'print'), '--founder-said-go'], dryOf()), 'the print\'s folder is inside the repository');
    writeFileSync(path.join(elsewhere, 'deep', 'cases-copy.json'), pack.bytes);
    refusedWith(await main([path.join(elsewhere, 'deep', 'cases-copy.json'), '--print', fresh('p')], dryOf()), 'the cases file is inside the repository');
    // a checkout of another repository is not this one
    const other = path.join(tmp, 'another-repository');
    mkdirSync(path.join(other, '.git'), { recursive: true });
    const r = await main([packPath, '--print', path.join(other, 'print')], dryOf());
    expect(r.code).toBe(EXIT.ok);
    expect(r.lines.at(-1)).toBe('Every case loaded. Nothing was spent: the passes need --founder-said-go.');
  }, LONG);
  it('a row that cannot be written at once is tried again; one that never can stops the sitting, and every finished case is still in the print', async () => {
    const held = () => Object.assign(new Error('WORDS-OF-A-FAILURE'), { code: 'EBUSY' });
    // the third row fails twice, then goes through: nothing stops
    let n = 0;
    const ok = dryOf();
    const okDir = fresh('p');
    const r1 = await main([packPath, '--print', okDir, '--founder-said-go'], { ...ok, io: { waitMs: 0, appendFileSync: (file, text) => { n += 1; if (n === 3 || n === 4) throw held(); appendFileSync(file, text); } } });
    expect(r1.code).toBe(EXIT.ok);
    expect(n).toBe(162 + 2);
    expect(readFileSync(path.join(okDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l).caseId).slice(0, 54)).toEqual(pack.cases.map((c) => c.caseId));

    // from the fifth row on no append goes through: four tries, then the sitting stops there
    let m = 0;
    const d = dryOf();
    const dir = fresh('p');
    const r2 = await main([packPath, '--print', dir, '--founder-said-go'], { ...d, io: { waitMs: 0, appendFileSync: (file, text) => { m += 1; if (m >= 5) throw held(); appendFileSync(file, text); } } });
    expect(r2.code).toBe(EXIT.stopped);
    expect(m).toBe(4 + 4);
    expect(r2.lines.at(-1)).toMatch(/^STOPPED part way: pass sonnet-1, case 5 \(r\d+-n\d\): print_not_written\. That case is counted\. Do not start it again without a new go\.$/);
    expect(r2.text).not.toContain('WORDS-OF-A-FAILURE');
    // the fifth case was paid for: the whole print is written again at the end, with it
    const rows = readFileSync(path.join(dir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(rows.map((x) => x.caseId)).toEqual(pack.cases.slice(0, 5).map((c) => c.caseId));
    const sitting = JSON.parse(readFileSync(path.join(dir, 'sitting.json'), 'utf8'));
    expect(sitting).toMatchObject({ stage: 'stopped', stopped: { why: 'print_not_written', counted: true, n: 5 }, rows: 5 });
    expect(Math.round(rows.reduce((s, x) => s + x.costUsd, 0) * 1e6)).toBe(Math.round(sitting.spend.usd * 1e6));
    expect(d.made).toHaveLength(sitting.spend.calls);
    expect(readFileSync(d.dry.countsPath, 'utf8')).toContain('(`print_not_written`). That case is counted below |');
  }, LONG);
  it('when the print can be written nowhere in its folder, the finished cases go to this machine\'s temporary folder, and the run says where', async () => {
    const started = Date.parse('2026-12-24T18:00:07Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    const held = () => Object.assign(new Error('held'), { code: 'EBUSY' });
    const io = {
      waitMs: 0,
      appendFileSync: () => { throw held(); },
      // the print's lines can be written nowhere in the print's own folder: not in place, and not into a new file beside it
      writeFileSync: (file, text) => { if (path.basename(path.dirname(file)) === path.basename(dir) && path.basename(file).startsWith('print.jsonl')) throw held(); writeFileSync(file, text); },
    };
    const d = dryOf();
    const dir = fresh('p');
    try {
      const r = await main([packPath, '--print', dir, '--founder-said-go'], { ...d, io, now: () => started });
      expect(r.code).toBe(EXIT.stopped);
      expect(r.text).toContain('NOT WRITTEN: print.jsonl (Error EBUSY)');
      expect(r.lines.find((l) => l.startsWith('written to this machine\'s temporary folder instead (never committed): '))).toMatch(/\(print\.jsonl\)$/);
      expect(r.text).not.toContain('in NO file');
      const rows = readFileSync(path.join(rescue, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      expect(rows.map((x) => x.caseId)).toEqual([pack.cases[0].caseId]);
      expect(existsSync(path.join(dir, 'print.jsonl'))).toBe(false);
      // every other file of the print was still written
      expect(readdirSync(dir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'sitting.json', 'started.json']);
    } finally { rmSync(rescue, { recursive: true, force: true }); }
  }, LONG);
  it('a file that cannot be written at the end loses no other file: the run says which, and exits 3', async () => {
    const d = dryOf();
    const name = path.basename(d.dry.countsPath);
    const io = { waitMs: 0, writeFileSync: (file, text) => { if (path.basename(file) === name) throw Object.assign(new Error('no'), { code: 'EACCES' }); writeFileSync(file, text); } };
    const dir = fresh('p');
    const r = await main([packPath, '--print', dir, '--founder-said-go'], { ...d, io });
    expect(r.code).toBe(EXIT.stopped);
    expect(r.text).toContain('the counts page was NOT written. Its text is counts.md, with the print');
    expect(r.text).toContain(`NOT WRITTEN: ${name} (Error EACCES)`);
    expect(r.lines.at(-1)).toBe('Every pass ran every case, but not every file was written (the lines above).');
    expect(readdirSync(dir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
    expect(existsSync(d.dry.countsPath)).toBe(false);
  }, LONG);
  it('the write test is a real write: a folder that takes no file is refused before the pack is read, the print\'s and the counts page\'s alike', async () => {
    for (const which of ['print', 'counts']) {
      const d = dryOf();
      const printDir = fresh('p');
      const inTheWay = (file) => path.basename(file).startsWith('.sitting-write-test-') && path.basename(path.dirname(file)) === (which === 'print' ? path.basename(printDir) : path.basename(outside));
      const io = { waitMs: 0, writeFileSync: (file, text) => { if (inTheWay(file)) throw Object.assign(new Error('WORDS-OF-A-FAILURE'), { code: 'EACCES' }); writeFileSync(file, text); } };
      const r = await main([packPath, '--print', printDir, '--founder-said-go'], { ...d, io });
      refusedWith(r, which === 'print' ? 'the print\'s folder cannot be written (Error EACCES)' : 'the counts page\'s folder cannot be written (Error EACCES)');
      expect(r.text).not.toContain('load ');
      expect(r.text).not.toContain('WORDS-OF-A-FAILURE');
      expect(d.made).toEqual([]);
      // the folder the run made for the print is taken away again, and no test file is left anywhere
      expect(existsSync(printDir)).toBe(false);
      expect(readdirSync(outside).filter((f) => f.startsWith('.sitting-write-test-'))).toEqual([]);
    }
    // without the go nothing is written, so nothing is tested
    const seen = [];
    const r = await main([packPath, '--print', fresh('p')], { ...dryOf(), io: { waitMs: 0, writeFileSync: (file) => { seen.push(file); throw new Error('no'); } } });
    expect(r.code).toBe(EXIT.ok);
    expect(seen).toEqual([]);
  }, LONG);
  it('a refusal after the key was read leaves no key in the process: nothing was spent, and the passes never started', async () => {
    const q = quiet();
    const keys = path.join(outside, 'kept-nowhere-keys.env');
    writeFileSync(keys, 'CLAUDE_API_KEY=made-up-key-kept-nowhere\n');
    const env = { PATH: 'p' };
    const printDir = fresh('p');
    const io = { waitMs: 0, writeFileSync: (file, text) => { if (path.basename(file) === 'started.json') throw Object.assign(new Error('no'), { code: 'EACCES' }); writeFileSync(file, text); } };
    const r = await main([q.path, '--print', printDir, '--keys', keys, '--founder-said-go'], { dry: q.dry, env, io });
    refusedWith(r, 'the print\'s folder cannot be written (Error EACCES)');
    // the key had been read: the run said so, and then took it out of the process again
    expect(r.text).toContain('  CLAUDE_API_KEY: present');
    expect(env).toEqual({ PATH: 'p' });
    expect(r.text).not.toContain('made-up-key-kept-nowhere');
    expect(r.text).not.toContain('The passes start now');
    expect(existsSync(printDir)).toBe(false);
  });
  it('the last place for the rows is never inside the repository: with the temporary folder set there, nothing of a case is written to it', async () => {
    const names = ['TEMP', 'TMP', 'TMPDIR'];
    const before = Object.fromEntries(names.map((k) => [k, process.env[k]]));
    const inside = path.join(repo, 'a-temp-folder-inside');
    mkdirSync(inside, { recursive: true });
    const held = () => Object.assign(new Error('held'), { code: 'EBUSY' });
    const io = { waitMs: 0, appendFileSync: () => { throw held(); }, writeFileSync: (file, text) => { if (path.basename(file).startsWith('print.jsonl')) throw held(); writeFileSync(file, text); } };
    const d = dryOf();
    try {
      for (const k of names) process.env[k] = inside;
      expect(path.resolve(os.tmpdir())).toBe(path.resolve(inside));
      const r = await main([packPath, '--print', fresh('p'), '--founder-said-go'], { ...d, io });
      expect(r.code).toBe(EXIT.stopped);
      expect(r.text).toContain('NOT WRITTEN: print.jsonl (Error EBUSY)');
      expect(r.text).not.toContain('temporary folder instead');
      // the one counted case is in no file at all: no line of it was ever written, and there is no last place
      expect(r.lines).toContain('in NO file: 1 of the 1 finished cases of the print. Their results are only in the lines printed above');
      expect(r.text).not.toContain('print.jsonl was not made whole');
      expect(readdirSync(inside)).toEqual([]);
    } finally {
      for (const k of names) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; }
    }
  }, LONG);
  it('the print is written again whole at the end, from the run\'s own memory: a half-written line and a file that went away part way are made good', async () => {
    // one append writes half its line and fails; the second try goes through: the file then holds a broken line
    let n = 0;
    const halfDir = fresh('p');
    const r1 = await main([packPath, '--print', halfDir, '--founder-said-go'], {
      ...dryOf(), io: { waitMs: 0, appendFileSync: (file, text) => { n += 1; if (n === 7) { appendFileSync(file, text.slice(0, 40)); throw Object.assign(new Error('full'), { code: 'ENOSPC' }); } appendFileSync(file, text); } },
    });
    expect(r1.code).toBe(EXIT.ok);
    const lines1 = readFileSync(path.join(halfDir, 'print.jsonl'), 'utf8').trim().split('\n');
    expect(lines1).toHaveLength(162);
    expect(lines1.map((l) => JSON.parse(l).caseId).slice(0, 54)).toEqual(pack.cases.map((c) => c.caseId));
    // and the new file that held the whole text took the print's name: no second file is left beside it
    expect(readdirSync(halfDir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
    // the file is taken away after the 80th row: the next append starts a new one, and the end makes it whole again
    let m = 0;
    const goneDir = fresh('p');
    const r2 = await main([packPath, '--print', goneDir, '--founder-said-go'], {
      ...dryOf(), io: { waitMs: 0, appendFileSync: (file, text) => { m += 1; if (m === 81) rmSync(file); appendFileSync(file, text); } },
    });
    expect(r2.code).toBe(EXIT.ok);
    const lines2 = readFileSync(path.join(goneDir, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(lines2.map((x) => `${x.passName}/${x.caseId}`)).toEqual(S.PASSES.flatMap((p) => pack.cases.map((c) => `${p.name}/${c.caseId}`)));
    expect(r2.lines.at(-1)).toBe('Finished: every pass ran every case.');
  }, LONG);
  it('a print folder lost after the last case: every file of the print goes to this machine\'s temporary folder, the run names each, and the counts page is still written', async () => {
    const started = Date.parse('2026-12-24T18:00:11Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    const d = dryOf();
    const dir = fresh('p');
    // once the last case is written the print's folder is gone: it is moved away, so nothing can be read from it or written into it
    // (a move that fails for a moment is tried again by the run's own retry, without adding the last row twice)
    let rowsAdded = 0;
    let moved = false;
    const io = {
      waitMs: 0,
      appendFileSync: (file, text) => {
        if (rowsAdded < 162) { appendFileSync(file, text); rowsAdded += 1; }
        if (rowsAdded === 162 && !moved) { renameSync(dir, `${dir}-moved-away`); moved = true; }
      },
    };
    try {
      const r = await main([packPath, '--print', dir, '--founder-said-go'], { ...d, io, now: () => started });
      expect(r.code).toBe(EXIT.stopped);
      const names = ['print.jsonl', 'counts.md', 'counts.json', 'load.txt', 'for-chat.md', 'sitting.json'];
      expect(r.text).toContain(`NOT WRITTEN: ${names.map((f) => `${f} (Error ENOENT)`).join(', ')}`);
      expect(r.lines.find((l) => l.startsWith('written to this machine\'s temporary folder instead (never committed): '))).toMatch(/\(print\.jsonl, counts\.md, counts\.json, load\.txt, for-chat\.md, sitting\.json\)$/);
      expect(r.text).not.toContain('in NO file');
      // nothing of the print is left where its folder was, so the run does not say that its lines are still there
      expect(r.text).not.toContain('print.jsonl was not made whole');
      // counts.md went to the last place, so nothing more is said of it
      expect(r.text).not.toContain('counts.md is not with the print');
      expect(readdirSync(`${dir}-moved-away`).sort()).toEqual(['print.jsonl', 'started.json']);
      expect(readdirSync(rescue).sort()).toEqual([...names].sort());
      const rows = readFileSync(path.join(rescue, 'print.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      expect(rows).toHaveLength(162);
      expect(readFileSync(path.join(rescue, 'for-chat.md'), 'utf8')).toBe(S.forChatOf(rows, full.result.written));
      expect(JSON.parse(readFileSync(path.join(rescue, 'sitting.json'), 'utf8'))).toMatchObject({ stage: 'done', rows: 162 });
      // the counts page is somewhere else, and was written
      expect(existsSync(d.dry.countsPath)).toBe(true);
      expect(r.lines.at(-1)).toBe('Every pass ran every case, but not every file was written (the lines above).');
    } finally { rmSync(rescue, { recursive: true, force: true }); }
  }, LONG);
  it('a print that already holds every line is never opened for writing again: at the end no write and no rename touches it', async () => {
    const q = quiet();
    const dir = fresh('p');
    const touched = [];
    const io = {
      waitMs: 0,
      writeFileSync: (file, text) => { touched.push(path.basename(file)); writeFileSync(file, text); },
      renameSync: (from, to) => { touched.push(`rename ${path.basename(from)}`); renameSync(from, to); },
    };
    const r = await main([q.path, '--print', dir, '--founder-said-go'], { dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, io });
    expect(r.code).toBe(EXIT.ok);
    // every write of the run, in order: the two write tests, the start, the print's other five files, the counts page
    expect(touched.map((f) => (f.startsWith('.sitting-write-test-') ? 'write test' : f))).toEqual(['write test', 'write test', 'started.json', 'counts.md', 'counts.json', 'load.txt', 'for-chat.md', 'sitting.json', path.basename(q.dry.countsPath)]);
    expect(readFileSync(path.join(dir, 'print.jsonl'), 'utf8').trim().split('\n')).toHaveLength(3);
    expect(readdirSync(dir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
  });
  /** Run with this machine's temporary folder set inside the made-up repository: the last place for a file is then never used. */
  async function withNoLastPlace(run) {
    const names = ['TEMP', 'TMP', 'TMPDIR'];
    const before = Object.fromEntries(names.map((k) => [k, process.env[k]]));
    const inside = path.join(repo, 'a-temp-folder-inside');
    mkdirSync(inside, { recursive: true });
    try {
      for (const k of names) process.env[k] = inside;
      expect(path.resolve(os.tmpdir())).toBe(path.resolve(inside));
      return await run(inside);
    } finally {
      for (const k of names) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; }
    }
  }
  /** An append that leaves half of the second line behind and fails once: the print must then be written again at the end. */
  const halfLine = (kept) => {
    let k = 0;
    return (file, text) => { k += 1; if (k === 2) { appendFileSync(file, text.slice(0, 40)); kept.push(text.slice(0, 40)); throw Object.assign(new Error('full'), { code: 'ENOSPC' }); } appendFileSync(file, text); kept.push(text); };
  };
  it('when the print must be written again, the lines added during the run stay as they are until the new file is whole: a write that cuts its file short and fails damages nothing', async () => {
    const q = quiet();
    const dir = fresh('p');
    const kept = [];
    const opened = [];
    const io = {
      waitMs: 0,
      appendFileSync: halfLine(kept),
      // the write of the whole print empties its file, writes a little and fails: every time
      writeFileSync: (file, text) => {
        if (path.basename(file).startsWith('print.jsonl')) { opened.push(path.basename(file)); writeFileSync(file, text.slice(0, 25)); throw Object.assign(new Error('WORDS-OF-A-FAILURE'), { code: 'ENOSPC' }); }
        writeFileSync(file, text);
      },
    };
    const r = await withNoLastPlace(() => main([q.path, '--print', dir, '--founder-said-go'], { dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, io }));
    expect(r.code).toBe(EXIT.stopped);
    expect(r.text).toContain('NOT WRITTEN: print.jsonl (Error ENOSPC)');
    // print.jsonl itself was never opened for writing: only the new file beside it, four times
    expect(opened).toEqual(['print.jsonl.new', 'print.jsonl.new', 'print.jsonl.new', 'print.jsonl.new']);
    const left = readFileSync(path.join(dir, 'print.jsonl'), 'utf8');
    expect(left).toBe(kept.join(''));
    expect(left.split('\n').filter((l) => l.endsWith('}'))).toHaveLength(3);
    // and the run says what is so: the lines are still there, the file beside them is not whole, and nothing is "in no file"
    // counted, not supposed: the half-written line is glued to the front of the second row, so that row is not a whole line
    expect(r.lines).toContain(`print.jsonl was not made whole: it holds 2 of the 3 finished cases (${path.join(realpathSync.native(dir), 'print.jsonl')})`);
    expect(r.lines).toContain('print.jsonl.new is not complete (0 of the 3 finished cases): do not use it');
    expect(r.lines).toContain('in NO file: 1 of the 3 finished cases of the print. Their results are only in the lines printed above');
    expect(r.text).not.toContain('every finished case is in the new file');
    expect(r.text).not.toContain('temporary folder instead');
    expect(r.text).not.toContain('WORDS-OF-A-FAILURE');
    expect(r.lines.at(-1)).toBe('Every pass ran every case, but not every file was written (the lines above).');
    expect(readFileSync(path.join(dir, 'print.jsonl.new'), 'utf8')).toHaveLength(25);
  });
  it('the new file takes the print\'s name only once it is whole: a name that cannot be taken at once is tried again, and one that never can leaves both files, said by name', async () => {
    // the name is refused twice (another program holds the file for a moment), then taken
    const q1 = quiet();
    const dir1 = fresh('p');
    let tries = 0;
    const r1 = await main([q1.path, '--print', dir1, '--founder-said-go'], {
      dry: { ...q1.dry, turn: D.dryTurnOf(pack.answers).turn },
      io: { waitMs: 0, appendFileSync: halfLine([]), renameSync: (from, to) => { tries += 1; if (tries <= 2) throw Object.assign(new Error('held'), { code: 'EPERM' }); renameSync(from, to); } },
    });
    expect(r1.code).toBe(EXIT.ok);
    expect(tries).toBe(3);
    expect(readdirSync(dir1).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
    const whole = readFileSync(path.join(dir1, 'print.jsonl'), 'utf8');
    expect(whole.trim().split('\n').map((l) => JSON.parse(l).passName)).toEqual(S.PASSES.map((p) => p.name));

    // the name can never be taken: four tries, the lines of the run stay, and the whole text is in the file beside them
    const started = Date.parse('2026-12-24T18:00:31Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    const q2 = quiet();
    const dir2 = fresh('p');
    const kept = [];
    let never = 0;
    try {
      const r2 = await main([q2.path, '--print', dir2, '--founder-said-go'], {
        dry: { ...q2.dry, turn: D.dryTurnOf(pack.answers).turn }, now: () => started,
        io: { waitMs: 0, appendFileSync: halfLine(kept), renameSync: () => { never += 1; throw Object.assign(new Error('held'), { code: 'EPERM' }); } },
      });
      expect(r2.code).toBe(EXIT.stopped);
      expect(never).toBe(4);
      expect(r2.text).toContain('NOT WRITTEN: print.jsonl (Error EPERM)');
      const beside = path.join(realpathSync.native(dir2), 'print.jsonl.new');
      expect(r2.lines).toContain(`every finished case is in the new file beside it, which could not take its name: ${beside}`);
      expect(r2.lines).toContain(`print.jsonl was not made whole: it holds 2 of the 3 finished cases (${path.join(realpathSync.native(dir2), 'print.jsonl')})`);
      const besideText = readFileSync(beside, 'utf8');
      expect(besideText.trim().split('\n').map((l) => JSON.parse(l).passName)).toEqual(S.PASSES.map((p) => p.name));
      expect(readFileSync(path.join(dir2, 'print.jsonl'), 'utf8')).toBe(kept.join(''));
      expect(kept.join('')).not.toBe(besideText);
      // and it went to the last place too
      expect(r2.lines.find((l) => l.startsWith('written to this machine\'s temporary folder instead (never committed): '))).toMatch(/\(print\.jsonl\)$/);
      expect(readFileSync(path.join(rescue, 'print.jsonl'), 'utf8')).toBe(besideText);
      expect(r2.text).not.toContain('in NO file');
    } finally { rmSync(rescue, { recursive: true, force: true }); }

    // no line of the run was ever written (every append fails, so the sitting stops on its first case), the name cannot
    // be taken, and there is no last place: the one counted case is whole in the file beside, so it is not "in no file"
    const q3 = quiet();
    const dir3 = fresh('p');
    const r3 = await withNoLastPlace(() => main([q3.path, '--print', dir3, '--founder-said-go'], {
      dry: { ...q3.dry, turn: D.dryTurnOf(pack.answers).turn },
      io: { waitMs: 0, appendFileSync: () => { throw Object.assign(new Error('held'), { code: 'EBUSY' }); }, renameSync: () => { throw Object.assign(new Error('held'), { code: 'EPERM' }); } },
    }));
    expect(r3.code).toBe(EXIT.stopped);
    expect(r3.lines.at(-1)).toMatch(/^STOPPED part way: pass sonnet-1, case 1 \(r01-n1\): print_not_written\. That case is counted\./);
    expect(existsSync(path.join(dir3, 'print.jsonl'))).toBe(false);
    expect(readFileSync(path.join(dir3, 'print.jsonl.new'), 'utf8').trim().split('\n')).toHaveLength(1);
    expect(r3.lines).toContain(`every finished case is in the new file beside it, which could not take its name: ${path.join(realpathSync.native(dir3), 'print.jsonl.new')}`);
    expect(r3.text).not.toContain('print.jsonl was not made whole');
    expect(r3.text).not.toContain('in NO file');
  });
  it('what the run says of a file it could not write is only what is so: where the counts page\'s text is, and what is in no file at all', async () => {
    const inPrint = (file, dir, name) => path.basename(path.dirname(file)) === path.basename(dir) && path.basename(file) === name;
    const isPage = (file, q) => path.basename(file) === path.basename(q.dry.countsPath);
    const no = () => Object.assign(new Error('no'), { code: 'EACCES' });
    const run = (q, dir, fails, extra = {}) => main([q.path, '--print', dir, '--founder-said-go'], {
      dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, ...extra,
      io: { waitMs: 0, writeFileSync: (file, text) => { if (fails(file)) throw no(); writeFileSync(file, text); } },
    });

    // the counts page AND counts.md in the print's folder fail; the last place takes counts.md: the run says where the text is
    const started = Date.parse('2026-12-24T18:00:37Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    try {
      const q = quiet();
      const dir = fresh('p');
      const r = await run(q, dir, (file) => isPage(file, q) || inPrint(file, dir, 'counts.md'), { now: () => started });
      expect(r.code).toBe(EXIT.stopped);
      expect(r.lines).toContain('the counts page was NOT written. Its text is counts.md, in this machine\'s temporary folder (below)');
      expect(r.lines.find((l) => l.startsWith('written to this machine\'s temporary folder instead (never committed): '))).toMatch(/\(counts\.md\)$/);
      expect(r.text).not.toContain('in NO file');
      expect(readdirSync(rescue)).toEqual(['counts.md']);
      expect(existsSync(q.dry.countsPath)).toBe(false);
    } finally { rmSync(rescue, { recursive: true, force: true }); }

    await withNoLastPlace(async () => {
      // both fail and there is no last place: the text is in no file, and the run does not point at one
      const q1 = quiet();
      const dir1 = fresh('p');
      const r1 = await run(q1, dir1, (file) => isPage(file, q1) || inPrint(file, dir1, 'counts.md'));
      expect(r1.code).toBe(EXIT.stopped);
      expect(r1.lines).toContain('the counts page was NOT written. Its text is in no file');
      expect(r1.lines).toContain('in NO file: counts.md. print.jsonl holds every finished case\'s record');
      expect(r1.text).not.toContain('Its text is counts.md');

      // only counts.md fails: its text is the counts page, which was written, so it is not "in no file"
      const q2 = quiet();
      const dir2 = fresh('p');
      const r2 = await run(q2, dir2, (file) => inPrint(file, dir2, 'counts.md'));
      expect(r2.code).toBe(EXIT.stopped);
      expect(r2.text).toContain('NOT WRITTEN: counts.md (Error EACCES)');
      expect(r2.lines).toContain('counts.md is not with the print. Its text is the counts page');
      expect(r2.text).not.toContain('in NO file');
      expect(existsSync(q2.dry.countsPath)).toBe(true);

      // another file of the print fails and there is no last place: that one is in no file, and is said so
      const q3 = quiet();
      const dir3 = fresh('p');
      const r3 = await run(q3, dir3, (file) => inPrint(file, dir3, 'for-chat.md'));
      expect(r3.lines).toContain('in NO file: for-chat.md. print.jsonl holds every finished case\'s record');
      expect(r3.text).not.toContain('counts.md is not with the print');
      expect(r3.text).not.toContain('print.jsonl was not made whole');
    });
  });
  it('what the run says of a print it could not make whole is counted from the files, not supposed: how many finished cases each holds, and how many are in no file', async () => {
    const full = () => Object.assign(new Error('WORDS-OF-A-FAILURE'), { code: 'ENOSPC' });
    // the disk fills as the second row is written: that append and every write after it fails, the last place too
    const started = Date.parse('2026-12-24T18:00:47Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    const q1 = quiet();
    const dir1 = fresh('p');
    let appends = 0;
    try {
      const r1 = await main([q1.path, '--print', dir1, '--founder-said-go'], {
        dry: { ...q1.dry, turn: D.dryTurnOf(pack.answers).turn }, now: () => started,
        io: {
          waitMs: 0,
          appendFileSync: (file, text) => { appends += 1; if (appends >= 2) throw full(); appendFileSync(file, text); },
          writeFileSync: (file, text) => { if (appends >= 2) throw full(); writeFileSync(file, text); },
        },
      });
      expect(r1.code).toBe(EXIT.stopped);
      expect(r1.lines.at(-1)).toMatch(/^STOPPED part way: pass sonnet-2, case 1 \(r01-n1\): print_not_written\. That case is counted\./);
      // two cases are counted; the file holds the first only, and nothing else took the second
      expect(readFileSync(path.join(dir1, 'print.jsonl'), 'utf8').trim().split('\n')).toHaveLength(1);
      expect(r1.lines).toContain(`print.jsonl was not made whole: it holds 1 of the 2 finished cases (${path.join(realpathSync.native(dir1), 'print.jsonl')})`);
      expect(r1.lines).toContain('in NO file: 1 of the 2 finished cases of the print. Their results are only in the lines printed above');
      expect(r1.lines).toContain('the counts page was NOT written. Its text is in no file');
      expect(r1.lines).toContain('in NO file: counts.md, counts.json, load.txt, for-chat.md, sitting.json');
      expect(r1.text).not.toContain('print.jsonl holds every finished case');
      expect(r1.text).not.toContain('temporary folder instead');
      expect(r1.text).not.toContain('print.jsonl.new');
      expect(r1.text).not.toContain('WORDS-OF-A-FAILURE');
    } finally { rmSync(rescue, { recursive: true, force: true }); }

    // the file went away after the first row and the next append began a new one; at the end the whole print can be
    // written nowhere: the file holds two of three, and the run says so
    const q2 = quiet();
    const dir2 = fresh('p');
    let rows = 0;
    const r2 = await withNoLastPlace(() => main([q2.path, '--print', dir2, '--founder-said-go'], {
      dry: { ...q2.dry, turn: D.dryTurnOf(pack.answers).turn },
      io: {
        waitMs: 0,
        appendFileSync: (file, text) => { rows += 1; if (rows === 2) rmSync(file); appendFileSync(file, text); },
        writeFileSync: (file, text) => { if (path.basename(file) === 'print.jsonl.new') throw full(); writeFileSync(file, text); },
      },
    }));
    expect(r2.code).toBe(EXIT.stopped);
    expect(r2.lines.at(-1)).toBe('Every pass ran every case, but not every file was written (the lines above).');
    expect(r2.text).toContain('NOT WRITTEN: print.jsonl (Error ENOSPC)');
    expect(r2.lines).toContain(`print.jsonl was not made whole: it holds 2 of the 3 finished cases (${path.join(realpathSync.native(dir2), 'print.jsonl')})`);
    expect(r2.lines).toContain('in NO file: 1 of the 3 finished cases of the print. Their results are only in the lines printed above');
    // every other file of the print was written, and none of them is said to be missing
    expect(r2.lines.filter((l) => l.startsWith('in NO file'))).toHaveLength(1);
  });
  it('the last place is written like every other: a write there that fails is tried again, four times in all', async () => {
    const no = () => Object.assign(new Error('held'), { code: 'EBUSY' });
    for (const [failures, ends] of [[2, 'rescued'], [99, 'in no file']]) {
      const started = Date.parse('2026-12-24T18:00:41Z') + failures;
      const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
      const q = quiet();
      const dir = fresh('p');
      let last = 0;
      const io = {
        waitMs: 0,
        writeFileSync: (file, text) => {
          if (path.basename(file) !== 'for-chat.md') { writeFileSync(file, text); return; }
          if (path.basename(path.dirname(file)) === path.basename(dir)) throw no();
          last += 1;
          if (last <= failures) throw no();
          writeFileSync(file, text);
        },
      };
      try {
        const r = await main([q.path, '--print', dir, '--founder-said-go'], { dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, io, now: () => started });
        expect(r.code).toBe(EXIT.stopped);
        expect(r.text).toContain('NOT WRITTEN: for-chat.md (Error EBUSY)');
        if (ends === 'rescued') {
          expect(last).toBe(3);
          expect(r.lines.find((l) => l.startsWith('written to this machine\'s temporary folder instead (never committed): '))).toMatch(/\(for-chat\.md\)$/);
          expect(readdirSync(rescue)).toEqual(['for-chat.md']);
          expect(r.text).not.toContain('in NO file');
        } else {
          expect(last).toBe(4);
          expect(r.text).not.toContain('temporary folder instead');
          expect(r.lines).toContain('in NO file: for-chat.md. print.jsonl holds every finished case\'s record');
        }
      } finally { rmSync(rescue, { recursive: true, force: true }); }
    }
  });
  it('a line that cannot be printed stops nothing: the sitting finishes and its files are whole', async () => {
    const d = dryOf();
    const dir = fresh('p');
    const silent = () => { throw new Error('the output is gone'); };
    const code = await sittingMain({ argv: [packPath, '--print', dir, '--founder-said-go'], env: {}, say: silent, checkout: repo, dry: d.dry, now: () => Date.parse('2026-12-24T18:00:00Z') });
    expect(code).toBe(EXIT.ok);
    expect(readdirSync(dir).sort()).toEqual(['counts.json', 'counts.md', 'for-chat.md', 'load.txt', 'print.jsonl', 'sitting.json', 'started.json']);
    expect(JSON.parse(readFileSync(path.join(dir, 'sitting.json'), 'utf8'))).toMatchObject({ stage: 'done', rows: 162 });
    expect(readFileSync(path.join(dir, 'load.txt'), 'utf8').trim().split('\n')).toHaveLength(54);
    expect(existsSync(d.dry.countsPath)).toBe(true);
    // a refusal that cannot be printed is still a refusal
    expect(await sittingMain({ argv: ['--no-such-option'], env: {}, say: silent, checkout: repo, dry: dryOf().dry })).toBe(EXIT.refused);
  }, LONG);
  it('the run\'s printed output may lose its reader: an error on the stream no longer ends the process', async () => {
    // a stream with nobody listening for its errors throws them; with keepPrinting it does not
    const bare = new EventEmitter();
    expect(() => bare.emit('error', new Error('EPIPE'))).toThrow('EPIPE');
    const kept = new EventEmitter();
    keepPrinting(kept);
    expect(() => kept.emit('error', new Error('EPIPE'))).not.toThrow();
    // and for real: a process that prints into a pipe whose reader goes away. Without keepPrinting it dies part way
    const script = path.join(outside, 'prints-into-a-pipe.mjs');
    // it prints until it is told (by a file) that its reader is gone, then fifty lines more, then says it finished.
    // It adds no listener of its own: without keepPrinting, the first error on its output ends it
    writeFileSync(script, [
      "import { existsSync, writeFileSync } from 'node:fs';",
      "import { pathToFileURL } from 'node:url';",
      'const [mainPath, marker, keep, flag] = process.argv.slice(2);',
      "if (keep === 'keep') { const { keepPrinting } = await import(pathToFileURL(mainPath).href); keepPrinting(process.stdout); keepPrinting(process.stderr); }",
      'const until = Date.now() + 20000;',
      'let after = 0;',
      "for (let k = 0; Date.now() < until && after < 50; k += 1) { process.stdout.write(`line ${k} ${'x'.repeat(300)}\\n`); if (existsSync(flag)) after += 1; await new Promise((r) => setTimeout(r, 4)); }",
      "writeFileSync(marker, after >= 50 ? 'finished after its reader went away' : 'was never told its reader went away');",
      '',
    ].join('\n'));
    const run = (keep) => new Promise((resolve) => {
      const marker = fresh('marker');
      const flag = fresh('reader-gone');
      const child = spawn(process.execPath, [script, path.join(HERE, 'main.mjs'), marker, keep, flag], { stdio: ['ignore', 'pipe', 'ignore'] });
      child.stdout.once('data', () => { child.stdout.destroy(); writeFileSync(flag, 'gone'); });
      child.on('exit', (code) => resolve({ code, said: existsSync(marker) ? readFileSync(marker, 'utf8') : null }));
    });
    expect(await run('keep')).toEqual({ code: 0, said: 'finished after its reader went away' });
    const bare2 = await run('no');
    expect(bare2.said).toBe(null);
    expect(bare2.code).not.toBe(0);
  }, LONG);
  it('without the go the key\'s line is only looked at: a line the paid run would refuse is found for free, and a good one goes nowhere', async () => {
    const q = quiet();
    const keys = path.join(outside, 'looked-at-keys.env');
    writeFileSync(keys, 'CLAUDE_API_KEY=made-up-key-only-looked-at\n');
    const env = { PATH: 'p' };
    const printDir = fresh('p');
    const ok = await main([q.path, '--print', printDir, '--keys', keys], { dry: q.dry, env });
    expect(ok.code).toBe(EXIT.ok);
    expect(ok.text).toContain('  CLAUDE_API_KEY: present (not used: no call is made without --founder-said-go)');
    expect(ok.lines.at(-1)).toBe('Every case loaded. Nothing was spent: the passes need --founder-said-go.');
    expect(ok.text).not.toContain('made-up-key-only-looked-at');
    expect(env).toEqual({ PATH: 'p' });
    // nothing is written without the go: no folder, no file
    expect(existsSync(printDir)).toBe(false);
    expect(existsSync(q.dry.countsPath)).toBe(false);
    for (const [text, words] of [
      [null, 'the keys file could not be read'],
      ['OTHER_SERVICE_KEY=made-up-other\n', 'CLAUDE_API_KEY is not in the keys file'],
      // a value pasted with a line break, as some tools write it: a backslash and an n inside the quotes
      ['CLAUDE_API_KEY="made-up-value\\n"\n', 'the line that sets CLAUDE_API_KEY is not in a form this runner reads with certainty'],
      ['CLAUDE_API_KEY=made-up-1\nCLAUDE_API_KEY=made-up-2\n', 'CLAUDE_API_KEY is set twice in the keys file, to two different values'],
    ]) {
      const q2 = quiet();
      const file = path.join(outside, text === null ? 'no-such-keys.env' : 'not-ready-keys.env');
      if (text !== null) writeFileSync(file, text);
      const r = await main([q2.path, '--print', fresh('p'), '--keys', file], { dry: q2.dry });
      expect(r.code).toBe(EXIT.refused);
      expect(r.text).toContain(`REFUSED: every case loaded, but the key is not ready: ${words}`);
      expect(r.text).toContain('The paid run would stop here, before any call');
      expect(r.lines.at(-1)).toBe('Nothing was spent.');
      expect(r.text).not.toMatch(/made-up-value|made-up-1|made-up-2|made-up-other/);
      expect(r.text).toContain('load 01/1  r01-n1  ok');
    }
    // the dry run, with its made-up turn, looks at no keys file at all
    const dry = await main([packPath, '--print', fresh('p'), '--keys', path.join(outside, 'no-such-keys.env')], dryOf());
    expect(dry.code).toBe(EXIT.ok);
    expect(dry.text).not.toContain('CLAUDE_API_KEY: present');
  }, LONG);
  it('the write test is tried again, like every other write: a folder that refuses the first try is still used', async () => {
    const q = quiet();
    let tries = 0;
    const held = (file) => { if (!path.basename(file).startsWith('.sitting-write-test-')) return false; tries += 1; return tries === 1 || tries === 3; };
    const io = { waitMs: 0, writeFileSync: (file, text) => { if (held(file)) throw Object.assign(new Error('held'), { code: 'EBUSY' }); writeFileSync(file, text); } };
    const dir = fresh('p');
    const r = await main([q.path, '--print', dir, '--founder-said-go'], { dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, io });
    expect(r.code).toBe(EXIT.ok);
    // the print's folder: refused once, then written; the counts page's folder: the same
    expect(tries).toBe(4);
    expect(r.lines.at(-1)).toBe('Finished: every pass ran every case.');
    expect(readdirSync(dir).filter((f) => f.startsWith('.sitting-write-test-'))).toEqual([]);
  });
  it('this machine\'s temporary folder is not touched when every file of the print was written', async () => {
    const started = Date.parse('2026-12-24T18:00:23Z');
    const rescue = path.join(os.tmpdir(), `plan-check-sitting-print-${started}`);
    rmSync(rescue, { recursive: true, force: true });
    const q = quiet();
    try {
      const r = await main([q.path, '--print', fresh('p'), '--founder-said-go'], { dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn }, now: () => started });
      expect(r.code).toBe(EXIT.ok);
      expect(existsSync(rescue)).toBe(false);
      expect(r.text).not.toContain('temporary folder');
    } finally { rmSync(rescue, { recursive: true, force: true }); }
  });
  it('a refused run takes away every folder it made for the print, and no folder that was there before', async () => {
    const q = quiet();
    const top = fresh('nest');
    mkdirSync(top);
    // the one-case file is not this pin's pack: refused on its size, with the go, after the folders were made
    const r = await main([q.path, '--print', path.join(top, 'n1', 'n2', 'print'), '--founder-said-go'], dryOf());
    refusedWith(r, 'this is not the pack: it is ');
    expect(readdirSync(top)).toEqual([]);
    expect(existsSync(top)).toBe(true);
  });
  it('a path on a drive that is not there is refused in plain words (Windows only)', async () => {
    if (process.platform !== 'win32') return;
    const letter = [...'ZYXWVUTSRQ'].find((l) => !existsSync(`${l}:\\`));
    if (!letter) return;
    refusedWith(await main([packPath, '--print', `${letter}:\\no-such-folder\\print`, '--founder-said-go'], dryOf()), 'the print\'s folder is on a drive or a path that cannot be reached (Error E');
  });
  it('a repository reached by a Windows short name is still the repository (shown only where the disk keeps short names)', async () => {
    const long = path.join(tmp, 'a-long-parent-folder-name');
    const short = path.join(tmp, 'A-LONG~1');
    mkdirSync(path.join(long, 'repo2', '.git'), { recursive: true });
    if (!existsSync(short)) return; // no short names on this disk, or not Windows: nothing to show here
    const viaShort = await main([packPath, '--print', path.join(short, 'repo2', 'print'), '--founder-said-go'], { ...dryOf(), checkout: path.join(long, 'repo2') });
    refusedWith(viaShort, 'the print\'s folder is inside the repository');
    const fromShort = await main([packPath, '--print', path.join(long, 'repo2', 'print'), '--founder-said-go'], { ...dryOf(), checkout: path.join(short, 'repo2') });
    refusedWith(fromShort, 'the print\'s folder is inside the repository');
  });
  it('a failure of the runner itself is said by its name, never its words, with what was spent: before any call, and after the passes', async () => {
    const before = await main([packPath, '--print', fresh('p'), '--founder-said-go'], { ...dryOf(), now: () => { throw new TypeError('WORDS-OF-A-FAILURE'); } });
    expect(before.code).toBe(EXIT.refused);
    expect(before.lines.slice(-2)).toEqual(['FAILED before any call: the runner itself (TypeError)', 'Nothing was spent.']);
    const q = quiet();
    let n = 0;
    const dir = fresh('p');
    const after = await main([q.path, '--print', dir, '--founder-said-go'], {
      dry: { ...q.dry, turn: D.dryTurnOf(pack.answers).turn },
      now: () => { n += 1; if (n === 2) throw new RangeError('WORDS-OF-A-FAILURE'); return Date.parse('2026-12-24T18:00:00Z'); },
    });
    expect(after.code).toBe(EXIT.stopped);
    expect(after.lines.at(-1)).toBe('FAILED: the runner itself (RangeError), after the passes started. Calls made 0; spent $0.0000 of the $5.00 cap. Do not start it again without a new go.');
    expect(`${before.text}${after.text}`).not.toContain('WORDS-OF-A-FAILURE');
    // what the passes wrote as they went is still there
    expect(readdirSync(dir).sort()).toEqual(['print.jsonl', 'started.json']);
  });
});

// ── 10 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('10. what the runner\'s files import', () => {
  const importsOf = (name) => importSpecifiersOf(textOf(name), name).sort();
  it('the library: the check\'s own replay, requests and words, the adapter\'s model names, the ledger\'s price row; no store, no ledger, no job', () => {
    expect(importsOf('sitting.mjs')).toEqual([
      '../../../api/_utils/modelPriceTable.js', '../../../api/_utils/planChecks/lines.js', '../../../api/_utils/planChecks/model.js', '../../../api/_utils/planChecks/paid.js',
      '../../../api/_utils/planChecks/replay.js', '../../../api/_utils/planChecks/spend.js', '../../../api/_utils/sharedResearch/formSpend.js', '../../../api/_utils/sharedResearch/modelTurn.js', 'node:crypto',
    ]);
  });
  it('the runner\'s main: files, paths, the library, and the model adapter only with the go', () => {
    expect(importsOf('main.mjs')).toEqual(['../../../api/_utils/sharedResearch/modelTurn.js', './files.mjs', './sitting.mjs', 'node:fs', 'node:os', 'node:path', 'node:url']);
    expect(importsOf('files.mjs')).toEqual(['node:path']);
    expect(importsOf('run.mjs')).toEqual(['./main.mjs']);
  });
  it('the dry run alone names the build\'s made-up cases, and the paid entry never loads the dry run', () => {
    expect(importsOf('dryPack.mjs')).toEqual([
      '../../../api/_utils/planChecks/__fixtures__/replayCases.js', '../../../api/_utils/planChecks/model.js', '../../../api/_utils/planChecks/replay.js',
      '../../../api/_utils/sharedResearch/formSpend.js', '../../../api/_utils/sharedResearch/modelTurn.js', 'node:crypto',
    ]);
    expect(importsOf('dry-run.mjs')).toEqual(['./dryPack.mjs', './files.mjs', './main.mjs', './sitting.mjs', 'node:fs', 'node:path']);
    for (const name of ['run.mjs', 'main.mjs', 'sitting.mjs', 'files.mjs']) expect(stripComments(textOf(name)), name).not.toMatch(/dryPack|dry-run|__fixtures__/);
  });
  it('no file of the runner names a database, a vendor, a search, the ledger, or a way onto the network', () => {
    for (const name of ['run.mjs', 'main.mjs', 'sitting.mjs', 'files.mjs', 'dryPack.mjs', 'dry-run.mjs']) {
      expect(stripComments(textOf(name)), name).not.toMatch(/firebase-admin|firestore|playerSpend|planChecks\/(?:run|store|reader|source|readings|night|gate)\.js|eodhdNews|exaSearch|\bfetch\s*\(|node:https?|node:net|child_process|XMLHttpRequest/);
    }
  });
  it('the paid entry writes in three places only: the print\'s folder, the counts page and its folder, and (only when the print\'s folder fails) this machine\'s temporary folder', () => {
    const code = stripComments(textOf('main.mjs'));
    // every call that makes, writes, renames or copies a file or a folder, with what it is first given
    const calls = [...code.matchAll(/(?<![.\w])(writeFileSync|appendFileSync|mkdirSync|renameSync|copyFileSync|cpSync|linkSync|symlinkSync|write|append|rename|put|putWhole|writeTest)\(\s*(path\.(?:join|dirname)\([^)]*\)|[A-Za-z_.]+)/g)].map((m) => `${m[1]}(${m[2]}`);
    expect(calls).toEqual([
      // the write test: one small file into the folder it is given, taken away again
      'writeTest(dir', 'write(file',
      // before anything is read or spent: the print's folder, and the counts page's folder
      'mkdirSync(printDir', 'writeTest(printDir', 'mkdirSync(path.dirname(countsPath)', 'writeTest(path.dirname(countsPath)',
      // as the sitting goes: the print's folder
      "write(path.join(printDir, 'started.json')", 'append(printFile',
      // at the end: `put` writes the file it is given
      'write(file',
      // the print's lines, only when the file does not hold them all: into a new file beside it, which then takes its name
      'put(beside', 'rename(beside', 'putWhole(printFile',
      // each other file of the print, in the print's folder
      'put(path.join(printDir, name)',
      // the last place for a file of the print that its own folder would not take
      'mkdirSync(dir', 'write(path.join(dir, name)',
      // and the counts page
      'put(countsPath',
    ]);
    expect(code).toContain('const dir = realOf(path.join(os.tmpdir(), `plan-check-sitting-print-${startedMs}`));');
    expect(code).toContain('if (!inRepository(roots, dir)) {');
    expect(code).toContain('const printFile = path.join(printDir, \'print.jsonl\');');
    // the new file is beside the print's own, and the print's own is never the one written
    expect(code).toContain('const beside = `${printFile}.new`;');
    expect(code).toContain('if (holds(file, text)) return true;');
    expect(code).toContain('const printMissed = !putWhole(printFile, printText);');
    expect(code).toContain('...printFiles.filter(([name, text]) => !put(path.join(printDir, name), text))];');
    // what it takes away: its own write test, and the folders it made itself for the print when nothing was spent
    // (each only while it is empty). Never a tree
    expect([...code.matchAll(/(?<![.\w])(unlinkSync|rmdirSync|rmSync|rm)\(\s*([A-Za-z_.]+)/g)].map((m) => `${m[1]}(${m[2]}`)).toEqual(['unlinkSync(file', 'rmdirSync(dir']);
    expect(code).toContain('for (const dir of state.made) { try { rmdirSync(dir); } catch {');
    expect(code).not.toMatch(/recursive:\s*true[^}]*force|rmSync/);
    for (const name of ['sitting.mjs', 'files.mjs', 'run.mjs']) expect(stripComments(textOf(name)), name).not.toMatch(/node:fs|writeFile|appendFile|mkdir/);
  });
});
