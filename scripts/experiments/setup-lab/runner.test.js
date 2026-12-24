// scripts/experiments/setup-lab/runner.test.js
//
// The offline setup lab, THE RUNNER, over a made-up market (__fixtures__/market.mjs) with the lab's own 36 cards.
//   the counts          every table against the fire rows counted again here: fires, stocks, per night, by month, by tier, by
//                       sector, could not be judged and why, two cards together
//   a fire's row        the stock, the night, the card's version and every reading used with its number and its sessions
//   independence        the scan's own rule (case.js), written out again here from its four lines
//   same answer         the same input gives the same tables, whatever part of the stocks or order of the cards (rule 2)
//   no outcomes         later bars planted: every fire up to the night is the same; no table names an outcome (rule 1)
//   the command         where it may write

import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { marketOf, SECTOR_FUNDS, SESSIONS, SPY, STOCKS } from './__fixtures__/market.mjs';
import { cardOf, cardsOf } from './cards.mjs';
import { LAB_VERSION, LabError, UNTESTED } from './constants.mjs';
import { argsOf, filesOf, outsideInput, outsideRepository, OWN_PACKS, readPacks, REPOSITORY } from './run.mjs';
import { CODE, independenceOf, medianOf, renderTables, runCards, tablesOf } from './runner.mjs';
import { INDEPENDENCE_THROUGH, LEVELS_RULE, LIST_VERSION, scheduleOf, sectorIdOf } from './source.mjs';

const cards = readPacks(OWN_PACKS);
const m = marketOf();
const N = m.sessions.length;
const run = runCards(m.input, cards, { grid: true });
const tables = tablesOf(run);
const rowsOf = (card, fires = run.fires) => fires.filter((f) => f.card === card.id);
const tally = (values) => values.reduce((t, v) => { t[v] = (t[v] ?? 0) + 1; return t; }, {});
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** A row that runs every card over a market again: a second on a quiet machine, more beside seven other workers. */
const SLOW = 60_000;

describe('the counts of a run', () => {
  it('the made-up market fires every card, and leaves each unjudged somewhere', () => {
    expect(tables.cards).toHaveLength(36);
    for (const t of tables.cards) {
      expect(t.fires, t.card).toBeGreaterThan(0);
      expect(t.couldNotBeJudged.total, t.card).toBeGreaterThan(0);
    }
    expect(tables.stockNights).toBe(STOCKS.length * N);
  });
  it.each(cards.map((c, n) => [c.ref, c, n]))('%s: its table is its fire rows counted again', (_, card, n) => {
    const t = tables.cards[n];
    const mine = rowsOf(card);
    // a night counts when the card could be judged on it for at least one stock
    const judged = m.sessions.map((_, i) => STOCKS.some((__, at) => run.grids[n][at * N + i] !== CODE.not_judged));
    const perNight = m.sessions.map((d) => mine.filter((f) => f.night === d).length).filter((_, i) => judged[i]);
    expect(t.fires).toBe(mine.length);
    expect(t.fires + t.judgedNo + t.couldNotBeJudged.total).toBe(STOCKS.length * N);
    expect(sum(t.couldNotBeJudged.byWhy)).toBe(t.couldNotBeJudged.total);
    expect(t.distinctStocks).toBe(new Set(mine.map((f) => f.symbol)).size);
    expect(t.firesPerNight).toEqual({ median: medianOf(perNight), highest: Math.max(...perNight), nightsWithAFire: perNight.filter((v) => v > 0).length, nightsJudged: perNight.length, nights: N });
    expect(perNight.reduce((a, b) => a + b, 0)).toBe(mine.length);
    expect(t.byMonth).toEqual(tally(mine.map((f) => f.night.slice(0, 7)).sort()));
    expect(Object.keys(t.byMonth)).toEqual(Object.keys(t.byMonth).slice().sort());
    expect(Object.fromEntries(Object.entries(t.bySector).sort())).toEqual(Object.fromEntries(Object.entries(tally(mine.map((f) => sectorIdOf(f.symbol)))).sort()));
    expect(sum(t.byLiquidityTier)).toBe(t.fires);
    for (const tier of Object.keys(t.byLiquidityTier)) expect(['deep', 'liquid', 'thin', 'very_thin', 'not_known']).toContain(tier);
    // and the grid of answers says the same: a fire where a row is, and nowhere else
    const fired = new Set(mine.map((f) => `${f.symbol}|${f.night}`));
    let fires = 0;
    let unjudged = 0;
    STOCKS.forEach((s, at) => m.sessions.forEach((d, i) => {
      const code = run.grids[n][at * N + i];
      expect(code === CODE.fire).toBe(fired.has(`${s}|${d}`));
      if (code === CODE.fire) fires += 1;
      if (code === CODE.not_judged) unjudged += 1;
    }));
    expect([fires, unjudged]).toEqual([t.fires, t.couldNotBeJudged.total]);
  });
  it('a night the card could be judged on for no stock is not a night of no fires (rule 4)', () => {
    // the close above its average of 100 sessions: the first 99 nights of the file cannot be judged for any stock
    const long = cardOf({
      id: 'long-avg', version: 1, family: 'test', archetype: 'unassigned', name: 'Above a long average', description: 'The close is above its average over 100 sessions.',
      status: UNTESTED, parent: null, readings: { close: { id: 'close' }, avg: { id: 'sma', params: { n: 100 } } }, conditions: { left: 'close', op: '>', right: 'avg' },
    });
    const alone = runCards(m.input, [long]);
    const t = tablesOf(alone).cards[0];
    const all = m.sessions.map((d) => alone.fires.filter((f) => f.night === d).length);
    expect(all.slice(0, 99).every((v) => v === 0)).toBe(true);
    expect([t.firesPerNight.nightsJudged, t.firesPerNight.nights]).toEqual([N - 99, N]);
    expect(t.firesPerNight.median).toBe(medianOf(all.slice(99)));
    // over every night of the file the middle night would be lower: the 99 unknown nights would have counted as none
    expect(medianOf(all)).toBeLessThan(t.firesPerNight.median);
    expect(renderTables(tablesOf(alone))).toContain(`on ${t.firesPerNight.nightsWithAFire} of the ${N - 99} nights the card could be judged on (the input holds ${N}).`);
  });
  it('the median of whole numbers', () => {
    expect([medianOf([]), medianOf([4]), medianOf([3, 1, 2]), medianOf([1, 3]), medianOf([0, 0, 5, 9])]).toEqual([null, 4, 2, 2, 2.5]);
  });
  it('how often two cards fire on the same stock and night', () => {
    const at = new Map();
    for (const f of run.fires) at.set(`${f.symbol}|${f.night}`, [...(at.get(`${f.symbol}|${f.night}`) ?? []), `${f.card}@${f.version}`]);
    const both = {};
    for (const refs of at.values()) for (const a of refs) for (const b of refs) if (cards.findIndex((c) => c.ref === a) < cards.findIndex((c) => c.ref === b)) both[`${a}|${b}`] = (both[`${a}|${b}`] ?? 0) + 1;
    expect(Object.fromEntries(tables.together.map((t) => [`${t.a}|${t.b}`, t.both]))).toEqual(both);
    expect(tables.together.length).toBeGreaterThan(50);
    expect(tables.together.map((t) => t.both)).toEqual(tables.together.map((t) => t.both).slice().sort((x, y) => y - x));
    for (const t of tables.together) expect([t.aFires, t.bFires]).toEqual([tables.cards.find((c) => `${c.card}@${c.version}` === t.a).fires, tables.cards.find((c) => `${c.card}@${c.version}` === t.b).fires]);
    // the Trend Follower's breakout is also Astra's card 2 (the same rule), so the two fire together every time
    expect(both['tf1-breakout@1|astra-2@1']).toBe(tables.cards[0].fires);
  });
});

describe('a fire\'s row', () => {
  it('the stock, the night, the card\'s version and every reading used, each with its number and the sessions it read', () => {
    for (const card of cards) {
      for (const f of rowsOf(card)) {
        expect(Object.keys(f)).toEqual(card.levelsRule === null ? ['card', 'version', 'symbol', 'night', 'readings', 'independence'] : ['card', 'version', 'symbol', 'night', 'readings', 'levelsRule', 'levels', 'levelsWhy', 'closeCheckPassed', 'independence']);
        expect([f.card, f.version]).toEqual([card.id, card.version]);
        expect(Object.keys(f.readings)).toEqual(card.used.map((u) => u.name));
        for (const [name, r] of Object.entries(f.readings)) {
          expect(Object.keys(r).filter((k) => k !== 'sessionsBefore'), name).toEqual(['id', 'params', 'value', 'from', 'to']);
          expect(typeof r.value, name).toBe('number');
          // no reading of a fire reaches past its night
          expect(r.from <= r.to && r.to <= f.night, `${card.ref} ${name}`).toBe(true);
        }
        expect(Object.keys(f.independence)).toEqual(['eligible', 'counts', 'coveredBy']);
      }
    }
  });
  it('a card that names a levels rule carries that rule\'s levels, made by the rule and not by the lab', () => {
    const pullback = cards.find((c) => c.id === 'tf1-pullback-resume');
    const mine = rowsOf(pullback);
    expect(mine.length).toBeGreaterThan(100);
    for (const f of mine) {
      expect(f.levelsRule).toBe(LEVELS_RULE);
      expect(f.levels === null).toBe(f.levelsWhy !== null);
      if (f.levels) expect(f.levels.rule).toBe(LEVELS_RULE);
      expect(f.closeCheckPassed).toBe(f.levels === null ? null : f.closeCheckPassed === true);
    }
    expect(tables.cards[1].independent.firesWithLevels).toBe(mine.filter((f) => f.levels !== null).length);
  });
});

describe('independence, by the scan\'s own rule', () => {
  const schedule = scheduleOf('2026-06-10');
  it('the scan\'s schedule: the buy is the next session, and a fire is covered through the sale session', () => {
    expect(INDEPENDENCE_THROUGH).toBe('saleSessionIfDue');
    expect(schedule.entrySession > '2026-06-10' && schedule[INDEPENDENCE_THROUGH] > schedule.entrySession).toBe(true);
  });
  it('the four lines of case.js: eligible and not covered counts; covered while the buy falls on or before the earlier fire\'s sale session', () => {
    const through = schedule[INDEPENDENCE_THROUGH];
    expect(independenceOf({ eligible: true, schedule, prior: null })).toEqual({ counts: true, eligible: true, first: null, through });
    expect(independenceOf({ eligible: false, schedule, prior: null })).toEqual({ counts: false, eligible: false, first: null, through: null });
    const covering = { night: '2026-06-01', through: schedule.entrySession };
    expect(independenceOf({ eligible: true, schedule, prior: covering })).toEqual({ counts: false, eligible: true, first: '2026-06-01', through: schedule.entrySession });
    expect(independenceOf({ eligible: false, schedule, prior: covering })).toEqual({ counts: false, eligible: false, first: '2026-06-01', through: schedule.entrySession });
    // an earlier fire that was sold by the night itself no longer covers: the buy is a session later
    expect(independenceOf({ eligible: true, schedule, prior: { night: '2026-06-01', through: '2026-06-10' } })).toEqual({ counts: true, eligible: true, first: null, through });
  });
  it.each(cards.map((c, n) => [c.ref, c, n]))('%s: each fire\'s mark, made again from the fires in order', (_, card, n) => {
    const mine = rowsOf(card);
    let eligible = 0;
    let independent = 0;
    for (const symbol of STOCKS) {
      let prior = null;
      for (const f of mine.filter((x) => x.symbol === symbol)) {
        const s = scheduleOf(f.night);
        const can = s !== null && (card.levelsRule === null || f.closeCheckPassed === true);
        const covered = prior !== null && s !== null && s.entrySession <= prior.through;
        expect(f.independence, `${symbol} ${f.night}`).toEqual({ eligible: can, counts: can && !covered, coveredBy: covered ? prior.night : null });
        if (can) eligible += 1;
        if (can && !covered) { independent += 1; prior = { night: f.night, through: s[INDEPENDENCE_THROUGH] }; }
      }
    }
    expect(tables.cards[n].independent).toMatchObject({ levelsRule: card.levelsRule, eligible, independent });
    // a card with no levels rule: every fire the calendar can schedule is eligible
    if (card.levelsRule === null) expect(eligible).toBe(mine.length);
    expect(independent).toBeGreaterThan(0);
    expect(independent).toBeLessThanOrEqual(eligible);
  });
  it('fires on nights in a row count once', () => {
    const packed = cards.map((c, n) => [c, tables.cards[n]]).filter(([, t]) => t.independent.independent < t.independent.eligible);
    expect(packed.length).toBeGreaterThan(10);
  });
});

describe('same input, same answer (rule 2)', () => {
  it('every table carries the input\'s SHA-256, the lab\'s version and the card\'s version, and says untested', () => {
    expect(tables).toMatchObject({ lab: LAB_VERSION, inputSha256: 'made-up-market', listVersion: LIST_VERSION });
    tables.cards.forEach((t, n) => expect(t).toMatchObject({ lab: LAB_VERSION, inputSha256: 'made-up-market', listVersion: LIST_VERSION, card: cards[n].id, version: cards[n].version, status: UNTESTED }));
    const page = renderTables(tables);
    expect(page).toContain('Input SHA-256 `made-up-market`');
    expect(page.match(/untested\./g).length).toBeGreaterThanOrEqual(36);
    for (const c of cards) expect(page).toContain(`## ${c.id}, version ${c.version}: `);
  });
  it('the four files of a run: the rows open with a line that says what they are, and the cards are kept exactly as run', () => {
    const files = filesOf(run, tables, cards);
    expect(Object.keys(files)).toEqual(['tables.json', 'tables.md', 'cards.json', 'fires.ndjson']);
    const lines = files['fires.ndjson'].trimEnd().split('\n').map((l) => JSON.parse(l));
    expect(lines[0]).toEqual({
      about: 'One row per fire follows: the stock, the night, the card and every reading it used. Counts of where a card fires; nothing dated after the night.',
      lab: LAB_VERSION, inputSha256: 'made-up-market', listVersion: LIST_VERSION, status: UNTESTED, cards: cards.map((c) => ({ id: c.id, version: c.version })), fires: run.fires.length,
    });
    expect(lines.slice(1)).toEqual(JSON.parse(JSON.stringify(run.fires)));
    expect(lines).toHaveLength(run.fires.length + 1);
    // the cards file loads again as the same cards: same ids, versions and conditions
    const again = cardsOf(JSON.parse(files['cards.json']));
    expect(again.map((c) => c.doc)).toEqual(cards.map((c) => c.doc));
    expect(JSON.parse(files['tables.json'])).toEqual(JSON.parse(JSON.stringify(tables)));
    expect(files['tables.md']).toBe(renderTables(tables));
  });
  it('a second run of the same input gives the same tables and rows, to the byte', () => {
    const again = runCards(marketOf().input, readPacks(OWN_PACKS), { grid: true });
    expect(JSON.stringify(tablesOf(again))).toBe(JSON.stringify(tables));
    expect(JSON.stringify(again.fires)).toBe(JSON.stringify(run.fires));
  }, SLOW);
  it('a part of the stocks gives those stocks\' rows, and the order of the cards changes no card\'s table', () => {
    const part = ['MSFT', 'XOM', 'NEE'];
    const some = runCards(marketOf().input, cards, { stocks: STOCKS.filter((s) => part.includes(s)) });
    expect(some.fires).toEqual(run.fires.filter((f) => part.includes(f.symbol)));
    const turned = tablesOf(runCards(marketOf().input, [...cards].reverse()));
    expect([...turned.cards].reverse()).toEqual(tables.cards);
  }, SLOW);
});

describe('no outcomes (rule 1)', () => {
  const CUT = 150;
  const after = (d) => d > SESSIONS[CUT];
  const upTo = (r) => ({ fires: r.fires.filter((f) => !after(f.night)), grids: r.grids.map((g) => STOCKS.map((_, at) => [...g.subarray(at * r.meta.nights.count, at * r.meta.nights.count + CUT + 1)])) });
  const base = upTo(run);
  it('later bars changed out of all recognition, later splits and later nights with no answer: every fire up to the night is the same', () => {
    const changed = marketOf({
      bars: (all) => { for (const list of all.values()) for (const x of list) if (after(x.date)) Object.assign(x, { open: x.open * 3, high: x.high * 9, low: x.low / 7, close: x.close * 5, volume: 0 }); },
      splits: Object.fromEntries([...STOCKS, ...SECTOR_FUNDS, SPY].map((s) => [s, [{ date: SESSIONS[CUT + 3], ratio: 4 }]])),
      nights: (nights) => { for (const d of nights.keys()) if (after(d)) nights.set(d, null); },
    });
    const other = runCards(changed.input, cards, { grid: true });
    expect(base.fires.length).toBeGreaterThan(500);
    expect(upTo(other)).toEqual(base);
    // the plant is seen after the cut: the later fires are not the same
    expect(other.fires.filter((f) => after(f.night))).not.toEqual(run.fires.filter((f) => after(f.night)));
  }, SLOW);
  it('later bars removed altogether: the same again', () => {
    const short = marketOf({ sessions: SESSIONS.slice(0, CUT + 1) });
    expect(upTo(runCards(short.input, cards, { grid: true }))).toEqual(base);
  }, SLOW);
  it('no table, row or page names an outcome', () => {
    const OUTCOME = /\b(returns?|profit\w*|wins?|won|loss(?:es)?|lost|outcomes?|endings?|pnl|drawdown|performance|payoff|expectancy|hit.rate|gain\w*|exit\w*|stopped|target hit)\b/i;
    const keys = new Set();
    const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v !== null && typeof v === 'object') for (const [k, x] of Object.entries(v)) { keys.add(k); walk(x); } };
    walk(tables);
    // a fire's levels are the levels rule's own document: the lab's own fields are what is read here
    walk(run.fires.map((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'levels'))));
    expect([...keys].filter((k) => OUTCOME.test(k))).toEqual([]);
    expect(renderTables(tables).split('\n').filter((line) => OUTCOME.test(line))).toEqual([]);
    expect(renderTables(tables)).toContain('Nothing here says what happened afterwards.');
    for (const planted of ['Average return 2.1%', 'wins 12, losses 9', 'the outcome', 'stopped out']) expect(OUTCOME.test(planted), planted).toBe(true);
    expect(Object.keys(tables.cards[0])).toEqual([
      'lab', 'inputSha256', 'listVersion', 'card', 'version', 'name', 'family', 'archetype', 'parent', 'status', 'stockNights', 'fires', 'distinctStocks', 'firesPerNight',
      'byMonth', 'byLiquidityTier', 'bySector', 'judgedNo', 'couldNotBeJudged', 'independent',
    ]);
  });
});

describe('the command: where it may write', () => {
  const input = path.join(path.parse(REPOSITORY).root, 'measurements', 'scan', 'snapshot.ndjson');
  const elsewhere = path.join(path.parse(REPOSITORY).root, 'measurements', 'lab-out');
  it('never beside the saved prices, and never inside the repository', () => {
    expect(outsideInput(path.dirname(input), input)).toBe(false);
    expect(outsideInput(path.join(path.dirname(input), 'run', 'lab'), input)).toBe(false);
    expect(outsideInput(elsewhere, input)).toBe(true);
    expect(outsideRepository(elsewhere)).toBe(true);
    for (const inside of ['api/_utils/setupEvaluator', 'src', 'scripts/experiments/setup-lab/out', '.']) expect(outsideRepository(path.join(REPOSITORY, inside)), inside).toBe(false);
    expect(() => argsOf(['--input', input, '--out', path.join(path.dirname(input), 'tables')])).toThrow(/is in the input's own folder/);
    expect(() => argsOf(['--input', input, '--out', path.join(REPOSITORY, 'api', '_utils', 'setupEvaluator')])).toThrow(/is inside the repository: the lab's tables are written outside it/);
  });
  it('its options, each said when it is wrong', () => {
    expect(argsOf(['--input', input, '--out', elsewhere, '--pack', 'a.json', '--pack', 'b.json', '--stocks', 'AAPL, MSFT'])).toEqual({ packs: ['a.json', 'b.json'], input, out: elsewhere, stocks: ['AAPL', 'MSFT'] });
    expect(() => argsOf(['--input', input])).toThrow(LabError);
    expect(() => argsOf(['--input', input])).toThrow(/give --input <the saved prices> and --out <a folder for the tables>/);
    expect(() => argsOf(['--in', input, '--out', elsewhere])).toThrow(/"--in" is not an option: --input, --out, --pack, --stocks/);
    expect(() => argsOf(['--input', '--out', elsewhere])).toThrow(/--input needs a value after it/);
  });
  it('a pack that is not JSON, or holds a card twice, is refused by name', () => {
    expect(() => readPacks([path.join(REPOSITORY, 'package.json')])).toThrow(/package\.json: a pack is written \{ "cards": \[ card, … \] \}/);
    expect(() => readPacks([OWN_PACKS[0], OWN_PACKS[0]])).toThrow(/card "tf1-breakout" version 1 is written twice/);
    expect(() => readPacks([path.join(REPOSITORY, 'CLAUDE.md')])).toThrow(/CLAUDE\.md: is not JSON/);
  });
});
