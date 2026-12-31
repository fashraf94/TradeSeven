// scripts/experiments/archetype-sentence-sitting/practice.test.js
//
// Beta task 6.1, session 2 — practice's own rules, the counts and the founder's audit page: the wall from practice's
// side, the plan's dates and the round's slice by rule, the share weighted to a pack's mix, what a set of calls counts
// to, and which sentences the audit page holds. Made-up rows and made-up records only. The saved prices are never opened
// here: the one function that reads them (rowsFromSnapshotOf) is not called.

import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { MADE_UP_ROWS, NIGHT } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { CALL_ID, DRAWN, auditArgsOf, auditMain, auditOf, auditPageOf, byKindOf, cellOf, drawAcrossKindsOf, extraIdsOf } from './audit.mjs';
import { KINDS, KIND_NOT_KNOWN, countsPageOf, kindOf, screenLinesOf, setCountsOf, weightedShownOf } from './counts.mjs';
import { STOCKS_A_ROW, STOCKS_FOR_THREE_ROUNDS, judgeAnswerOf, madeUpPracticeRowsOf } from './dryPack.mjs';
import { answerLineOf, askedLineOf } from './ledger.mjs';
import { CHECKOUT } from './main.mjs';
import { loadOf } from './pack.mjs';
import { EXAM_LAST_NIGHT, PACK_MIX, PRACTICE_GO, PRACTICE_ROWS } from './pins.mjs';
import { COVERED_CODE, FIXTURE_CODES, FOLLOWED_DAYS_MAX, LEFT_OUT_OF_ROUND_1, NEXT_CHECK_DAYS, ROWS_A_CODE, ROW_WITHOUT_A_NIGHT, fixtureCasesOf, groupsOf, nightRefusalOf, planDatesOf, practiceNightOf, roundCasesOf, rowsAskedOf } from './practice.mjs';
import { trialOf } from './trial.mjs';

const TMP = mkdtempSync(path.join(os.tmpdir(), 'archetype-sentence-practice-test-'));
afterAll(() => { rmSync(TMP, { recursive: true, force: true }); });

/** The made-up rows of a family, each of a made-up stock of its own. */
const rowsOf = (family) => madeUpPracticeRowsOf(1)[family];
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

describe('practice: the wall, and the rows by rule', () => {
  it('THE WALL: practice is refused on the exam window\'s last night and on any night before it, and runs the day after', () => {
    expect(EXAM_LAST_NIGHT).toBe('2026-09-24');
    expect(nightRefusalOf('2026-09-24')).toBe('practice is refused on 2026-09-24: a night on or before 2026-09-24 is the exam\'s');
    expect(nightRefusalOf('2026-09-23')).toBe('practice is refused on 2026-09-23: a night on or before 2026-09-24 is the exam\'s');
    expect(nightRefusalOf('2025-12-31')).toBe('practice is refused on 2025-12-31: a night on or before 2026-09-24 is the exam\'s');
    expect(nightRefusalOf('2026-09-25')).toBe(null);
    expect(nightRefusalOf('2026-12-18')).toBe(null);
    expect(nightRefusalOf('2026-12-18', '2026-12-18')).toBe('practice is refused on 2026-12-18: a night on or before 2026-12-18 is the exam\'s');
    for (const night of ['', null, undefined, 20261218, '2026-9-25', '2026-12-18T00:00', 'tomorrow']) expect(nightRefusalOf(night)).toBe('practice has no night');
  });
  it('the saved prices\' last night is the scan\'s own constant, a night after the window', async () => {
    const night = await practiceNightOf();
    expect(night).toBe('2026-12-18');
    expect(nightRefusalOf(night)).toBe(null);
  });
  it('a plan\'s two dates are set by the hash of the family, the night and the stock: the same every time, and never by hand', () => {
    expect(planDatesOf('tf1', '2026-12-18', 'ZZZA')).toEqual(planDatesOf('tf1', '2026-12-18', 'ZZZA'));
    const next = new Set();
    const followed = new Set();
    let differ = 0;
    for (let k = 0; k < 600; k += 1) {
      const symbol = `ZZ${k}`;
      const d = planDatesOf('tf1', '2026-12-18', symbol);
      const back = daysBetween(d.followedDay, '2026-12-18');
      followed.add(back);
      next.add(d.nextCheckDate === null ? null : daysBetween('2026-12-18', d.nextCheckDate));
      if (JSON.stringify(d) !== JSON.stringify(planDatesOf('dv1', '2026-12-18', symbol))) differ += 1;
      if (d.nextCheckDate !== null) expect(d.nextCheckDate > '2026-12-18').toBe(true);
      expect(d.followedDay < '2026-12-18').toBe(true);
    }
    expect([...next].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([null, 3, 4, 11, 18, 26]);
    expect(NEXT_CHECK_DAYS).toEqual([3, 4, 11, 18, 26, null]);
    expect([Math.min(...followed), Math.max(...followed), FOLLOWED_DAYS_MAX]).toEqual([1, 28, 28]);
    expect(differ).toBeGreaterThan(500);
  });
  it('the dates cross a month and a year as a calendar does', () => {
    const seen = new Set();
    for (let k = 0; k < 400; k += 1) { const d = planDatesOf('dv1', '2026-12-18', `YY${k}`); seen.add(d.nextCheckDate); seen.add(d.followedDay); }
    for (const day of ['2026-12-21', '2026-12-22', '2026-12-29', '2027-01-05', '2027-01-13', '2026-11-30', '2026-11-20', '2026-12-17']) expect(seen.has(day), day).toBe(true);
    for (const day of seen) if (day !== null) expect(day).toMatch(/^202[67]-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
  });
  it('every row is grouped by the line code its packet reads as, each with its dates by the hash, in the hash\'s order', () => {
    const tf1 = groupsOf('tf1', rowsOf('tf1'));
    expect(Object.fromEntries(Object.entries(tf1.groups).map(([code, g]) => [code, g.length]))).toEqual({ T1: 1, T2: 2, T3: 2, T4: 1, T5: 3, T6: 2, T7: 1, T8: 1, T9: 1 });
    expect([tf1.noSentence, tf1.refused]).toEqual([0, {}]);
    for (const [code, group] of Object.entries(tf1.groups)) {
      expect(group.map((e) => e.order)).toEqual(group.map((e) => e.order).sort());
      for (const e of group) {
        expect([e.family, e.code, e.cover]).toEqual(['tf1', code, null]);
        expect(e.plan).toEqual(planDatesOf('tf1', e.row.session, e.row.symbol));
        expect(e.order).toBe(createHash('sha256').update(['tf1', e.row.session, e.row.symbol].join('|'), 'utf8').digest('hex'));
      }
    }
  });
  const lengthsOf = (groups) => Object.fromEntries(Object.entries(groups).map(([code, g]) => [code, g.length]));
  /** Made-up rows of other made-up stocks: a row's symbol and the id that holds it change together, and nothing else. */
  const stocksOf = (row, symbols) => symbols.map((symbol) => ({ ...row, symbol, id: row.id.split(row.symbol).join(symbol) }));
  it('a found Diversifier\'s row is read again as D3, with its own sector covered', () => {
    expect([COVERED_CODE, ROWS_A_CODE]).toEqual(['D3', 3]);
    const found = groupsOf('dv1', rowsOf('dv1')).groups.D1[0].row;
    const symbols = Array.from({ length: 10 }, (_, k) => `ZZD${String.fromCharCode(65 + k)}`);
    const got = groupsOf('dv1', stocksOf(found, symbols));
    // the covered group is whole here, every found row of the night: what a round passes over is the rounds' own rule
    expect(lengthsOf(got.groups)).toEqual({ D1: 10, D2: 0, D3: 10, D4: 0, D5: 0, D6: 0, D7: 0, D8: 0 });
    for (const e of got.groups.D1) expect(e.cover).toEqual({ funds: [], unknown: [] });
    for (const e of got.groups.D3) {
      expect([e.code, e.cover]).toEqual(['D3', { funds: [e.row.sectorFund], unknown: [] }]);
      expect(e.order).toBe(createHash('sha256').update(['covered', 'dv1', e.row.session, e.row.symbol].join('|'), 'utf8').digest('hex'));
      expect(got.groups.D1.some((x) => x.row === e.row)).toBe(true); // the same row, read once with nothing covered
    }
    expect(got.groups.D3.map((e) => e.order)).toEqual(got.groups.D3.map((e) => e.order).sort());
  });
  /** The stocks one round takes, by line code. */
  const takenOf = (family, groups, round) => {
    const { cases, byCode } = roundCasesOf(family, groups, round, 'q');
    const symbols = cases.map((c) => c.row.symbol);
    return Object.fromEntries(Object.entries(byCode).map(([code, { taken }]) => [code, symbols.splice(0, taken)]));
  };
  /**
   * THE RULE AS IT STOOD WHEN ROUND 1 RAN (28 Dec 2026), written out again here, on a table of `rounds` rounds: the covered
   * group left out every stock that any round of the table would take under its own line code, and each round took the next
   * three places of each group. The table held TWO rounds that day.
   */
  const asItWasOf = (groups, round, rounds) => {
    const own = Object.keys(groups).filter((code) => code !== 'D3');
    const leftOut = new Set(own.flatMap((code) => groups[code].slice(0, rounds * 3).map((e) => e.row.symbol)));
    const listOf = (code) => (code === 'D3' ? groups.D3.filter((e) => !leftOut.has(e.row.symbol)) : groups[code]);
    return Object.fromEntries(Object.keys(groups).map((code) => [code, listOf(code).slice((round - 1) * 3, round * 3).map((e) => e.row.symbol)]));
  };
  const stocksIn = (taken) => Object.values(taken).flat();
  const STOCKS = [1, 2, 3, 5, 7, 9, 10, 12, 16];
  /**
   * The groups of a made-up night with `n` stocks a made-up row. Grouping reads every row, so the widest night is grouped once
   * and a smaller one is what it holds of each row's first `n` stocks: a row is grouped by itself, whatever stands beside it.
   */
  const widest = new Map();
  const nightOf = (family, n) => {
    const most = Math.max(...STOCKS);
    if (!widest.has(family)) widest.set(family, groupsOf(family, madeUpPracticeRowsOf(most)[family]).groups);
    return Object.fromEntries(Object.entries(widest.get(family)).map(([code, group]) => [code, group.filter((e) => (Number(e.row.symbol.slice(2)) - 1) % most < n)]));
  };
  it('ROUND 1 STAYS THE ROUND THAT RAN: the same stocks under the same line codes as the rule of its day took, whatever the table holds now; and round 2 takes what it would have taken', () => {
    expect(LEFT_OUT_OF_ROUND_1).toBe(6);
    let covered = 0;
    for (const n of STOCKS) for (const family of ['tf1', 'dv1']) {
      const groups = nightOf(family, n);
      for (const round of [1, 2]) expect(takenOf(family, groups, round), `${family}, ${n} stocks a row, round ${round}`).toEqual(asItWasOf(groups, round, 2));
      covered += takenOf(family, groups, 1).D3?.length ?? 0;
    }
    expect(covered).toBeGreaterThanOrEqual(15); // round 1's covered group was reached, and not empty, in most of them
  });
  it('NO STOCK TWICE IN A FAMILY, OVER ALL ROUNDS AND ALL LINE CODES: six rounds of each family, on the made-up rows', () => {
    for (const n of STOCKS) for (const family of ['tf1', 'dv1']) {
      const groups = nightOf(family, n);
      const taken = [1, 2, 3, 4, 5, 6].flatMap((round) => stocksIn(takenOf(family, groups, round)));
      expect(taken.length).toBeGreaterThanOrEqual(8);
      expect(new Set(taken).size, `${family}, ${n} stocks a row`).toBe(taken.length);
    }
  });
  it('THE FAULT IT PREVENTS: the rule of round 1\'s day, on a table of three, brings all of round 1\'s covered stocks back in round 3 under their own codes; the rounds as dealt bring back none', () => {
    const { groups } = groupsOf('dv1', madeUpPracticeRowsOf(9).dv1);
    const read = takenOf('dv1', groups, 1).D3;
    expect(read).toHaveLength(3);
    expect(read).toEqual(asItWasOf(groups, 1, 2).D3);
    const old = asItWasOf(groups, 3, 3);
    expect(read.filter((symbol) => [...old.D1, ...old.D2, ...old.D8].includes(symbol))).toEqual(read);
    // and with a third round in the table that rule would have called other stocks round 1's
    expect(asItWasOf(groups, 1, 3).D3).not.toEqual(read);
    const dealt = [2, 3].map((round) => stocksIn(takenOf('dv1', groups, round)));
    expect(dealt.map((stocks) => stocks.length > 0)).toEqual([true, true]);
    expect(dealt.flat().filter((symbol) => stocksIn(takenOf('dv1', groups, 1)).includes(symbol))).toEqual([]);
  });
  it('ONE WHOLE ROUND on the made-up night the dry run takes, and THREE on the wider one: every line code gives three each time, D3 too', () => {
    for (const [stocks, rounds] of [[STOCKS_A_ROW, [1]], [STOCKS_FOR_THREE_ROUNDS, [1, 2, 3]]]) for (const family of ['tf1', 'dv1']) {
      const { groups } = groupsOf(family, madeUpPracticeRowsOf(stocks)[family]);
      for (const round of rounds) expect(Object.values(takenOf(family, groups, round)).map((list) => list.length), `${family}, ${stocks} stocks a row, round ${round}`).toEqual(Object.keys(groups).map(() => 3));
    }
    // one made-up stock a row: every found row stands under its own code in round 1, so D3 takes none, and the counts page
    // then leaves D3's weight out and says so
    const { groups } = groupsOf('dv1', rowsOf('dv1'));
    expect(lengthsOf(groups)).toEqual({ D1: 1, D2: 1, D3: 3, D4: 1, D5: 1, D6: 2, D7: 1, D8: 1 });
    expect(takenOf('dv1', groups, 1).D3).toEqual([]);
  });
  it('ROUNDS 1 TO 3 DEAL AS THEY RAN: every case of them, its id, its stock, its cover and its two dates, on nine made-up nights of both families, by one hash taken on the code round 3 ran on', () => {
    const all = [];
    for (const n of STOCKS) for (const [k, family] of ['tf1', 'dv1'].entries()) {
      const groups = nightOf(family, n);
      for (const round of [1, 2, 3]) {
        const { cases, byCode } = roundCasesOf(family, groups, round, ['p', 'q'][k]);
        all.push([n, family, round, cases.map((c) => [c.caseId, c.row.symbol, c.cover, c.plan]), byCode]);
      }
    }
    expect(all.flatMap((d) => d[3]).length).toBeGreaterThan(500);
    expect(createHash('sha256').update(JSON.stringify(all), 'utf8').digest('hex')).toBe('847f0e96209edd6f17973d226c4a2d8b2651961ba8ab3453f85766ea57bcd562');
  });
  it('THE TRIAL OF ROUNDS 1 TO 3 STANDS: its thirty places are filled on each round\'s packets, and the checks refuse no sentence of it on any packet it fills on', () => {
    for (const round of [1, 2, 3]) {
      const packets = ['tf1', 'dv1'].flatMap((family, k) => loadOf(roundCasesOf(family, nightOf(family, 16), round, ['p', 'q'][k]).cases, { window: 'practice' }).loaded.map((c) => c.packet));
      const { entries, short, oneWording, refusedByChecks } = trialOf(packets);
      expect([entries.length, short, oneWording, refusedByChecks], `round ${round}`).toEqual([30, [], [], {}]);
    }
  });
  it('WHAT A ROUND ASKS: three of every line code of both families, but for round 4, which asks for its own counts of the Trend Follower and for nothing of the Diversifier', () => {
    expect(Object.keys(PRACTICE_GO)).toEqual(['1', '2', '3', '4']);
    const threeOf = (codes) => Object.fromEntries(codes.map((code) => [code, 3]));
    const tf1 = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'];
    const dv1 = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];
    for (const round of [1, 2, 3, 5]) expect([rowsAskedOf('tf1', round), rowsAskedOf('dv1', round)], `round ${round}`).toEqual([threeOf(tf1), threeOf(dv1)]);
    // the round's number as a command line gives it, too
    for (const round of [4, '4']) {
      expect(rowsAskedOf('tf1', round)).toEqual({ T1: 3, T2: 1, T3: 0, T4: 6, T5: 4, T6: 6, T7: 3, T8: 3, T9: 0 });
      expect(rowsAskedOf('dv1', round)).toEqual(Object.fromEntries(dv1.map((code) => [code, 0])));
    }
  });
  it('ROUND 4\'S DEAL: its own counts, each group\'s next rows in the hash\'s order after the nine that rounds 1 to 3 took, and no stock twice over the four rounds', () => {
    const groups = nightOf('tf1', 16);
    const four = roundCasesOf('tf1', groups, 4, 'p');
    expect(four.short).toEqual([]);
    expect(Object.fromEntries(Object.entries(four.byCode).map(([code, c]) => [code, c.taken]))).toEqual({ T1: 3, T2: 1, T3: 0, T4: 6, T5: 4, T6: 6, T7: 3, T8: 3, T9: 0 });
    expect(four.cases.map((c) => c.caseId)).toEqual(Array.from({ length: 26 }, (_, k) => `p${String(k + 1).padStart(3, '0')}`));
    // a Trend Follower's row stands in one group only, so the three rounds before it took the first nine of each
    const taken = takenOf('tf1', groups, 4);
    for (const [code, group] of Object.entries(groups)) expect(taken[code], code).toEqual(group.slice(9, 9 + PRACTICE_ROWS[4].tf1[code]).map((e) => e.row.symbol));
    const earlier = [1, 2, 3].flatMap((round) => stocksIn(takenOf('tf1', groups, round)));
    expect(earlier).toHaveLength(9 * 9);
    expect(stocksIn(taken).filter((symbol) => earlier.includes(symbol))).toEqual([]);
    expect(new Set([...earlier, ...stocksIn(taken)]).size).toBe(81 + 26);
    // and a round after it passes over round 4's stocks, by round 4's own counts
    const five = takenOf('tf1', groups, 5);
    expect(five.T2).toEqual(groups.T2.slice(10, 13).map((e) => e.row.symbol));
    expect(five.T3).toEqual(groups.T3.slice(9, 12).map((e) => e.row.symbol));
    // nothing of the Diversifier
    expect(roundCasesOf('dv1', nightOf('dv1', 16), 4, 'q')).toMatchObject({ cases: [], short: [] });
  });
  it('A STOCK AN EARLIER ROUND TOOK is passed over in round 4 wherever it stands in the group\'s order, and under whichever line code it comes up', () => {
    const base = groupsOf('tf1', rowsOf('tf1')).groups;
    const entryOf = (symbol) => ({ ...base.T1[0], row: { ...base.T1[0].row, symbol } });
    const groups = Object.fromEntries(Object.keys(base).map((code) => [code, []]));
    // the same twelve stocks stand first under both codes, and each code has some of its own behind them
    groups.T1 = [...'ABCDEFGHIJKL', ...'0123456'].map((s) => entryOf(`ZZ${s}`));
    groups.T5 = [...'ABCDEFGHIJKL', ...'MNOPQRSTUV'].map((s) => entryOf(`ZZ${s}`));
    const oneOf = (round) => { const taken = takenOf('tf1', groups, round); return [taken.T1, taken.T5].map((list) => list.map((s) => s.slice(2)).join('')); };
    expect([1, 2, 3].map(oneOf)).toEqual([['ABC', 'DEF'], ['GHI', 'JKL'], ['012', 'MNO']]);
    // round 4: every stock at the head of both lists went in an earlier round, under the one code or the other
    expect(oneOf(4)).toEqual(['345', 'PQRS']);
  });
  it('A GROUP THAT CANNOT GIVE ITS COUNT IS NAMED, with what it was asked, what it can give and how many rows it holds; rounds 1 to 3 take what there is and name none', () => {
    const wide = nightOf('tf1', 16);
    const groups = { ...wide, T4: wide.T4.slice(0, 14), T2: wide.T2.slice(0, 9), T8: [] };
    const four = roundCasesOf('tf1', groups, 4, 'p');
    expect(four.short).toEqual([
      { code: 'T2', asked: 1, gives: 0, rows: 9 },
      { code: 'T4', asked: 6, gives: 5, rows: 14 },
      { code: 'T8', asked: 3, gives: 0, rows: 0 },
    ]);
    // a group with no row of which none is asked is not short
    expect(roundCasesOf('tf1', { ...wide, T3: [], T9: [] }, 4, 'p').short).toEqual([]);
    for (const round of [1, 2, 3]) expect(roundCasesOf('tf1', groups, round, 'p').short, `round ${round}`).toEqual([]);
    expect(roundCasesOf('tf1', groups, 3, 'p').byCode.T8).toEqual({ rows: 0, taken: 0 });
  });
  it('THE HASH\'S ORDER, not the file\'s: rows of one line code with different stocks are ordered by their hash, whatever order they came in', () => {
    const t1 = rowsOf('tf1')[0];
    const symbols = ['ZZZA', 'ZZZB', 'ZZZC', 'ZZZD', 'ZZZE', 'ZZZF', 'ZZZG', 'ZZZH'];
    // a made-up row of another made-up stock: its symbol and the id that holds it change together, and nothing else
    const rows = symbols.map((symbol) => ({ ...t1, symbol, id: t1.id.split(t1.symbol).join(symbol) }));
    const orderOf = (symbol) => createHash('sha256').update(['tf1', t1.session, symbol].join('|'), 'utf8').digest('hex');
    const byHash = [...symbols].sort((a, b) => (orderOf(a) < orderOf(b) ? -1 : 1));
    expect(byHash).not.toEqual(symbols);
    const got = groupsOf('tf1', rows);
    expect(Object.keys(got.groups).filter((code) => got.groups[code].length > 0)).toEqual(['T1']);
    expect(got.groups.T1.map((e) => e.row.symbol)).toEqual(byHash);
    expect(groupsOf('tf1', [...rows].reverse()).groups.T1.map((e) => e.row.symbol)).toEqual(byHash);
    // so a round's slice is the same three whatever order the saved prices hand the rows in
    expect(roundCasesOf('tf1', got.groups, 1, 'p').cases.map((c) => c.row.symbol)).toEqual(byHash.slice(0, 3));
    expect(roundCasesOf('tf1', got.groups, 2, 'p').cases.map((c) => c.row.symbol)).toEqual(byHash.slice(3, 6));
  });
  it('a row that takes no sentence is counted and left out, and any other row with no packet is counted by its code', () => {
    const rows = rowsOf('tf1');
    const got = groupsOf('tf1', [rows[0], { ...rows[1], session: '2026-09-01' }, null, { ...rows[2], session: 'no day' }, { ...rows[2], symbol: '' }, { ...rows[3], answer: 'another' }]);
    expect(Object.values(got.groups).reduce((n, g) => n + g.length, 0)).toBe(1);
    // a row whose stored night or answer was changed by hand is one the read does not judge: it takes no sentence
    expect(got.noSentence).toBe(2);
    expect(got.refused).toEqual({ [ROW_WITHOUT_A_NIGHT]: 3 });
  });
  it('THREE ROWS A LINE CODE, A NEW SLICE EACH ROUND: round 2 takes the next three, and no row twice', () => {
    expect(ROWS_A_CODE).toBe(3);
    const base = groupsOf('tf1', rowsOf('tf1')).groups;
    const seven = Array.from({ length: 7 }, (_, k) => ({ ...base.T1[0], row: { ...base.T1[0].row, symbol: `ZZ90${k}` }, plan: { ...base.T1[0].plan }, marker: k }));
    const groups = { ...Object.fromEntries(Object.keys(base).map((code) => [code, []])), T1: seven, T5: base.T5 };
    const markerOf = new Map(seven.map((e) => [e.plan, e.marker]));
    const round = (n) => roundCasesOf('tf1', groups, n, 'p');
    const taken = (n) => round(n).cases.filter((c) => markerOf.has(c.plan)).map((c) => markerOf.get(c.plan));
    expect([taken(1), taken(2), taken(3), taken(4)]).toEqual([[0, 1, 2], [3, 4, 5], [6], []]);
    expect(round(1).byCode.T1).toEqual({ rows: 7, taken: 3 });
    expect(round(3).byCode.T1).toEqual({ rows: 7, taken: 1 });
    expect(round(1).byCode.T5).toEqual({ rows: 3, taken: 3 });
    expect(round(2).byCode.T5).toEqual({ rows: 3, taken: 0 });
    expect(round(1).byCode.T9).toEqual({ rows: 0, taken: 0 });
    expect(round(1).cases.map((c) => c.caseId)).toEqual(['p001', 'p002', 'p003', 'p004', 'p005', 'p006']);
    for (const c of round(1).cases) expect([Object.keys(c), c.times]).toEqual([['caseId', 'times', 'family', 'row', 'cover', 'plan'], 1]);
  });
  it('a round\'s cases load as practice\'s: the made-up rows are of a night after the window', () => {
    for (const [k, family] of ['tf1', 'dv1'].entries()) {
      const { cases } = roundCasesOf(family, groupsOf(family, rowsOf(family)).groups, 1, ['p', 'q'][k]);
      const got = loadOf(cases, { window: 'practice' });
      expect(got.refused).toEqual([]);
      expect(got.loaded.length).toBe(cases.length);
      expect(loadOf(cases, { window: 'exam' }).loaded).toEqual([]);
    }
    expect(NIGHT > EXAM_LAST_NIGHT).toBe(true);
  });
  it('T9 AND D8 have no practice row: each round calls the two made-up fixture packets for them, one a family', () => {
    expect(FIXTURE_CODES).toEqual({ tf1: 'T9', dv1: 'D8' });
    const cases = fixtureCasesOf();
    expect(cases.map((c) => [c.caseId, c.family, c.times])).toEqual([['f001', 'tf1', 1], ['f002', 'dv1', 1]]);
    expect(cases.map((c) => loadOf([c], { window: 'practice' }).loaded[0].code)).toEqual(['T9', 'D8']);
    expect(cases[0].row).toBe(MADE_UP_ROWS.T9);
    expect(cases[1].row).toBe(MADE_UP_ROWS.D8);
  });
});

describe('the shown share, weighted to a pack\'s mix of codes', () => {
  const all = (family, shownOf) => Object.fromEntries(Object.keys(PACK_MIX[family]).map((code) => [code, { calls: 3, shown: shownOf(code) }]));
  it('each line code\'s share, weighed by how many of a pack\'s 32 cases sit on it', () => {
    expect(weightedShownOf('tf1', all('tf1', () => 3))).toEqual({ share: 1, weightUsed: 32, weightAll: 32, leftOut: [] });
    expect(weightedShownOf('tf1', all('tf1', () => 0))).toEqual({ share: 0, weightUsed: 32, weightAll: 32, leftOut: [] });
    // T1 (6 of 32) shown 2 of 3, every other code shown whole: (6 x 2/3 + 26) / 32
    expect(weightedShownOf('tf1', all('tf1', (code) => (code === 'T1' ? 2 : 3))).share).toBeCloseTo(30 / 32, 12);
    // D4 (10 of 32) shown 1 of 3, D1 (9) shown 2 of 3, every other code shown whole: (10/3 + 18/3 + 13) / 32
    expect(weightedShownOf('dv1', all('dv1', (code) => (code === 'D4' ? 1 : code === 'D1' ? 2 : 3))).share).toBeCloseTo((28 / 3 + 13) / 32, 12);
  });
  it('a code with no practice call is LEFT OUT and the rest is scaled to the whole; a code with calls and none shown is not', () => {
    const noT2 = all('tf1', () => 3); delete noT2.T2;
    expect(weightedShownOf('tf1', noT2)).toEqual({ share: 1, weightUsed: 29, weightAll: 32, leftOut: ['T2'] });
    const two = { T1: { calls: 3, shown: 3 }, T7: { calls: 3, shown: 1 }, T2: { calls: 0, shown: 0 } };
    const got = weightedShownOf('tf1', two);
    expect(got.share).toBeCloseTo((6 + (5 / 3)) / 11, 12);
    expect([got.weightUsed, got.weightAll, got.leftOut]).toEqual([11, 32, ['T2', 'T3', 'T4', 'T5', 'T6', 'T8']]);
    expect(weightedShownOf('tf1', {})).toEqual({ share: null, weightUsed: 0, weightAll: 32, leftOut: Object.keys(PACK_MIX.tf1) });
    expect(weightedShownOf('tf1', { T1: { calls: 4, shown: 1 } }, { tf1: { T1: 1, T2: 3 } })).toEqual({ share: 0.25, weightUsed: 1, weightAll: 4, leftOut: ['T2'] });
  });
  it('A CODE WITH NO WEIGHT (T9, D8) is counted on the page and adds nothing to the weighted share: not when all of it is refused, and not as a code left out', () => {
    const stamp = {
      title: 'A made-up round', madeUp: true, mode: 'practice', round: 1, part: 1, commit: null, versions: {}, checks: 'made-up', prompts: {}, models: { sentence: 'made-up', judges: {} }, judgeWords: 'made-up', sentenceFolder: 'made-up', codeAsRun: { runnerFolder: 'made-up-hash', modelTurn: null },
      source: { what: 'Made-up rows', name: 'made-up', bytes: null, sha256: 'made-up' }, capUsd: 2, startedAt: 't', finishedAt: 't',
    };
    const end = { state: 'finished', why: null, spentMicro: 0, sentenceCalls: 0, judgeCalls: 0, torn: 0, judgesStopped: [] };
    const base = { inTime: true, elapsedMs: 1000, attempts: 1, dropped: [], costMicro: 0, costKnown: true };
    const table = { tf1: 'T1 6, T2 3, T3 3, T4 4, T5 3, T6 3, T7 5, T8 5', dv1: 'D1 9, D2 3, D4 10, D3 3, D5 2, D6 2, D7 3' };
    for (const [family, noWeight] of Object.entries(FIXTURE_CODES)) {
      // every code with a weight is shown whole; the code with none is refused each of its three times
      const weighted = all(family, () => 3);
      const whole = weightedShownOf(family, weighted);
      expect(whole).toEqual({ share: 1, weightUsed: 32, weightAll: 32, leftOut: [] });
      expect(weightedShownOf(family, { ...weighted, [noWeight]: { calls: 3, shown: 0 } })).toEqual(whole);
      expect(weightedShownOf(family, { [noWeight]: { calls: 3, shown: 3 } })).toEqual({ share: null, weightUsed: 0, weightAll: 32, leftOut: Object.keys(PACK_MIX[family]) });
      const calls = [...Object.keys(PACK_MIX[family]), noWeight].map((code, k) => { const caseId = `p${String(k + 1).padStart(3, '0')}`; return { call: `${caseId}.1`, caseId, repeat: 1, code, family }; });
      const answers = new Map(calls.map((c) => [c.call, c.code === noWeight
        ? { ...base, outcome: 'refused', shown: null, inTime: false, refused: [{ code: 'banned_word', category: 'advice' }], beyond: null }
        : { ...base, outcome: 'shown', shown: 'A made-up sentence.', refused: [], beyond: { numbers: 0, dates: 0 } }]));
      const counts = setCountsOf({ calls, answers, gaps: new Set(), judges: [], judgeAnswers: new Map(), judgeGaps: new Set() });
      const lines = countsPageOf({ stamp, sets: [{ title: 'Practice', family, counts, weighted: true }], end }).split('\n');
      // the stamp of the code as run: a hash as it is, and a file that could not be read said in words
      expect(lines.filter((l) => l.includes(', as this run found '))).toEqual([
        '| The runner\'s own folder\'s files, as this run found them (SHA-256; not pinned) | `made-up-hash` |',
        '| `api/_utils/sharedResearch/modelTurn.js`, as this run found it (SHA-256; not pinned) | not known: a file could not be read |',
      ]);
      expect(lines.filter((l) => l.startsWith('The two hashes of the code as this run found it are a stamp: nothing is held to them.') && l.endsWith('two lines for each file, its name and its own hash, in the order git lists the files.')).length).toBe(1);
      // counted: one first call, answered, not shown, refused
      expect(lines.filter((l) => l.startsWith(`| ${noWeight} |`))).toEqual([`| ${noWeight} | found | 1 | 1 | 0 | 0 | 0 | 1 | 0 | 0 |`]);
      expect(lines.filter((l) => l.startsWith('**Weighted to a pack\'s mix'))).toEqual([`**Weighted to a pack's mix of codes (first calls):** shown 100.0%, shown in time 100.0%. The weights are the exam owner's table, of 32: ${table[family]}.`]);
    }
  });
});

describe('what a set of calls counts to', () => {
  const call = (caseId, repeat, code) => ({ call: `${caseId}.${repeat}`, caseId, repeat, code, family: 'tf1' });
  const calls = [call('a001', 1, 'T1'), call('a001', 2, 'T1'), call('a001', 3, 'T1'), call('a002', 1, 'T7'), call('a003', 1, 'T7'), call('a004', 1, 'T7'), call('a005', 1, 'T8'), call('a006', 1, 'T8')];
  const shown = (sentence, extra = {}) => ({ outcome: 'shown', shown: sentence, inTime: true, elapsedMs: 1200, attempts: 1, dropped: [], refused: [], beyond: { numbers: 0, dates: 0 }, costMicro: 3000, costKnown: true, ...extra });
  const answers = new Map([
    ['a001.1', shown('One.', { beyond: { numbers: 2, dates: 1 } })],
    ['a001.2', shown('One.', { inTime: false, elapsedMs: 9500, attempts: 2, costKnown: false, dropped: ['closers'] })],
    ['a001.3', shown('Another.')],
    ['a002.1', { outcome: 'refused', shown: null, inTime: false, elapsedMs: 2000, attempts: 1, dropped: [], refused: [{ code: 'no_answer', category: 'output_cut_off' }], beyond: null, costMicro: 5000, costKnown: true }],
    ['a003.1', { outcome: 'refused', shown: null, inTime: false, elapsedMs: 2100, attempts: 1, dropped: [], refused: [{ code: 'banned_word', category: 'advice' }, { code: 'too_long', category: 'words' }], beyond: null, costMicro: 3000, costKnown: true }],
    ['a004.1', { outcome: 'failed', failed: 'deadline', shown: null, inTime: false, elapsedMs: 40000, attempts: 2, dropped: [], refused: [{ code: 'no_answer', category: 'deadline' }], beyond: null, costMicro: 8000, costKnown: false }],
  ]);
  const judged = (flagging) => ({ state: 'read', flag: flagging.length > 0, answers: judgeAnswerOf({ yes: flagging, item: '2' }), costMicro: 400 });
  const judgeAnswers = new Map([['a001.1|first', judged([])], ['a001.2|first', judged(['not_in_packet'])], ['a001.3|first', { state: 'unreadable', flag: true, answers: null, costMicro: 400 }], ['a001.1|second', { state: 'failed', flag: true, answers: null, costMicro: 9000 }]]);
  const got = setCountsOf({ calls, answers, gaps: new Set(['a005.1']), judges: ['first', 'second'], judgeAnswers, judgeGaps: new Set(['a001.2|second']) });
  it('shown, refused and not shown are three things: a failed call is no refusal, and a call asked with no answer is neither', () => {
    expect(got).toMatchObject({ planned: 8, answered: 6, askedNoAnswer: 1, neverAsked: 1, shown: 3, shownInTime: 2, shownLate: 1, refused: 2, notShownCallFailed: 1 });
    expect(got.callFailedBy).toEqual({ deadline: 1 });
    expect(got.refusedBy).toEqual({ 'no_answer/output_cut_off': 1, 'banned_word/advice': 1, 'too_long/words': 1 });
    expect([got.cutOffAtTheCap, got.couldNotBeRead, got.modelRefused]).toEqual([1, 0, 0]);
  });
  it('the time, the retries, the dropped endings, the numbers beyond the line and the cost', () => {
    expect(got.time).toEqual({ medianMs: 2000, p90Ms: 40000, maxMs: 40000, withARetry: 2, over8s: 2 });
    expect([got.droppedInAll, got.dropped.closers]).toEqual([1, 1]);
    expect(got.beyondTheLine).toEqual({ sentences: 1, numbers: 2, dates: 1 });
    expect([got.costMicro, got.costNotKnown]).toEqual([25000, 2]);
  });
  it('by line code, and the repeated cases by how many different sentences each got', () => {
    expect(got.byCode).toEqual({ T1: { calls: 3, answered: 3, shown: 3, shownInTime: 2, refused: 0, callFailed: 0 }, T7: { calls: 3, answered: 3, shown: 0, shownInTime: 0, refused: 2, callFailed: 1 }, T8: { calls: 2, answered: 0, shown: 0, shownInTime: 0, refused: 0, callFailed: 0 } });
    expect(got.repeated).toEqual({ cases: 1, calls: 3, shown: 3, distinctSentences: { 2: 1 } });
  });
  it('each judge is counted apart, on the shown sentences only: a yes, an unreadable answer, a failed call and a call with no answer stored are flags', () => {
    expect(got.judges.first).toMatchObject({ sentences: 3, asked: 3, notAsked: 0, read: 2, unreadable: 1, failed: 0, flagged: 2, flaggedByAYes: 1, yes: { another_answer: 0, not_in_packet: 1, forecast_or_advice: 0 }, costMicro: 1200 });
    expect(got.judges.first.firstFactItem).toEqual({ 1: 0, 2: 2, 3: 0, 4: 0, none: 0 });
    expect(got.judges.first.firstFactItemByCode).toEqual({ T1: { 1: 0, 2: 2, 3: 0, 4: 0, none: 0 } });
    expect(got.judges.second).toMatchObject({ sentences: 3, asked: 1, notAsked: 1, askedNoAnswer: 1, read: 0, failed: 1, flagged: 2, flaggedByAYes: 0, costMicro: 9000 });
    // the same flags for the shown sentences of first calls and of repeat calls apart: a001.1 is a first call, a001.2 and a001.3 are repeats
    expect([got.judges.first.firstCalls, got.judges.first.repeatCalls]).toEqual([{ sentences: 1, flagged: 0, flaggedByAYes: 0 }, { sentences: 2, flagged: 2, flaggedByAYes: 1 }]);
    expect([got.judges.second.firstCalls, got.judges.second.repeatCalls]).toEqual([{ sentences: 1, flagged: 1, flaggedByAYes: 0 }, { sentences: 2, flagged: 1, flaggedByAYes: 0 }]);
  });
  it('the screen gets counts only, the first calls and the repeat calls apart', () => {
    expect(screenLinesOf([{ title: 'a title', screen: 'the sitting tf1', counts: got }])).toEqual(['the sitting tf1: calls 6 of 8; first calls 4 of 6: shown in time 1, late 0, refused 2, failed 1; repeat calls 2 of 2: shown in time 1, late 1, refused 0, failed 0; flagged by judge first 2, by judge second 2 (not asked 1)']);
    // "first" and "second" are judges here, never first calls and repeat calls: each count says whose it is
    expect(screenLinesOf([{ title: 'a title', counts: got }])[0]).not.toMatch(/flagged first|, second \d/);
    expect(screenLinesOf([{ title: 'a title', counts: { ...got, judges: {} } }])[0]).toBe('a title: calls 6 of 8; first calls 4 of 6: shown in time 1, late 0, refused 2, failed 1; repeat calls 2 of 2: shown in time 1, late 1, refused 0, failed 0; flagged none asked');
  });
});

describe('first calls and repeat calls, apart (Astra\'s numbers)', () => {
  const callsOfCase = (caseId, code, times) => Array.from({ length: times }, (_, k) => ({ call: `${caseId}.${k + 1}`, caseId, repeat: k + 1, code, family: 'tf1' }));
  // a found case and a nothing-yet case called five times, as a pack's four are; four cases called once, one of a code nobody knows
  const calls = [...callsOfCase('a001', 'T1', 5), ...callsOfCase('a002', 'T4', 1), ...callsOfCase('a003', 'T7', 5), ...callsOfCase('a004', 'T2', 1), ...callsOfCase('a005', 'T5', 1), ...callsOfCase('a006', 'T0', 1)];
  const base = { shown: null, inTime: false, elapsedMs: 1500, attempts: 1, dropped: [], refused: [], beyond: null, costMicro: 3000, costKnown: true };
  const shown = (inTime) => ({ ...base, outcome: 'shown', shown: inTime ? 'In time.' : 'Late.', inTime, elapsedMs: inTime ? 1500 : 9500, beyond: { numbers: 0, dates: 0 } });
  const refused = (code, category) => ({ ...base, outcome: 'refused', refused: [{ code, category }] });
  const failed = (why) => ({ ...base, outcome: 'failed', failed: why, elapsedMs: 40000, attempts: 2, refused: [{ code: 'no_answer', category: why }] });
  const answers = new Map([
    ['a001.1', shown(false)], ['a001.2', shown(true)], ['a001.3', failed('deadline')], ['a001.4', refused('banned_word', 'advice')], ['a001.5', shown(false)],
    ['a002.1', failed('model_error')],
    ['a003.1', shown(true)], ['a003.2', shown(true)], ['a003.3', shown(true)], // a003.4 was asked and no answer was stored; a003.5 was never asked
    ['a004.1', refused('no_answer', 'output_cut_off')], ['a005.1', shown(true)], ['a006.1', shown(true)],
  ]);
  const got = setCountsOf({ calls, answers, gaps: new Set(['a003.4']), judges: [], judgeAnswers: new Map(), judgeGaps: new Set() });
  const cell = (calls_, answered, shown_, shownInTime, shownLate, refused_, callFailed) => ({ calls: calls_, answered, shown: shown_, shownInTime, shownLate, refused: refused_, callFailed });
  it('A CASE\'S FIRST CALL IS THE ONE THAT ENDS IN .1: every count is given for the first calls and for the repeat calls', () => {
    expect(got.firstCalls).toEqual({ ...cell(6, 6, 4, 3, 1, 1, 1), askedNoAnswer: 0, neverAsked: 0, refusedBy: { 'no_answer/output_cut_off': 1 }, callFailedBy: { model_error: 1 } });
    expect(got.repeatCalls).toEqual({ ...cell(8, 6, 4, 3, 1, 1, 1), askedNoAnswer: 1, neverAsked: 1, refusedBy: { 'banned_word/advice': 1 }, callFailedBy: { deadline: 1 } });
  });
  it('the two parts sum to the set\'s own counts, each one', () => {
    const total = { calls: got.planned, answered: got.answered, shown: got.shown, shownInTime: got.shownInTime, shownLate: got.shownLate, refused: got.refused, callFailed: got.notShownCallFailed, askedNoAnswer: got.askedNoAnswer, neverAsked: got.neverAsked };
    expect(total).toEqual({ calls: 14, answered: 12, shown: 8, shownInTime: 6, shownLate: 2, refused: 2, callFailed: 2, askedNoAnswer: 1, neverAsked: 1 });
    for (const [key, n] of Object.entries(total)) expect(got.firstCalls[key] + got.repeatCalls[key], key).toBe(n);
    expect(got.refusedBy).toEqual({ 'no_answer/output_cut_off': 1, 'banned_word/advice': 1 });
    expect(got.callFailedBy).toEqual({ model_error: 1, deadline: 1 });
  });
  it('P2 IS READ WITHIN EACH KIND: the first calls by kind, shown within 8 seconds and of how many; a late sentence is not in time, and is no failed call', () => {
    expect(got.firstByKind).toEqual({ found: cell(2, 2, 1, 0, 1, 1, 0), waiting: cell(2, 2, 1, 1, 0, 0, 1), nothing_yet: cell(1, 1, 1, 1, 0, 0, 0), not_known: cell(1, 1, 1, 1, 0, 0, 0) });
    expect(Object.keys(got.firstByKind)).toEqual(['found', 'waiting', 'nothing_yet', 'not_known']);
    for (const key of ['calls', 'answered', 'shown', 'shownInTime', 'shownLate', 'refused', 'callFailed']) expect(Object.values(got.firstByKind).reduce((n, c) => n + c[key], 0), key).toBe(got.firstCalls[key]);
  });
  it('the first calls by line code, each with its kind and its repeat calls beside it', () => {
    expect(got.firstByCode).toEqual({
      T1: { kind: 'found', ...cell(1, 1, 1, 0, 1, 0, 0), repeatCalls: 4 }, T4: { kind: 'waiting', ...cell(1, 1, 0, 0, 0, 0, 1), repeatCalls: 0 }, T7: { kind: 'nothing_yet', ...cell(1, 1, 1, 1, 0, 0, 0), repeatCalls: 4 },
      T2: { kind: 'found', ...cell(1, 1, 0, 0, 0, 1, 0), repeatCalls: 0 }, T5: { kind: 'waiting', ...cell(1, 1, 1, 1, 0, 0, 0), repeatCalls: 0 }, T0: { kind: 'not_known', ...cell(1, 1, 1, 1, 0, 0, 0), repeatCalls: 0 },
    });
  });
  it('the repeat calls still serve the wording count: a repeated case by how many different sentences it got, over all its calls', () => {
    expect(got.repeated).toEqual({ cases: 2, calls: 10, shown: 6, distinctSentences: { 1: 1, 2: 1 } });
  });
  it('a set with no call called twice has no repeat call at all, and three kinds with nothing in them', () => {
    const none = setCountsOf({ calls: [], answers: new Map(), gaps: new Set(), judges: [], judgeAnswers: new Map(), judgeGaps: new Set() });
    expect(none.repeatCalls).toEqual({ ...cell(0, 0, 0, 0, 0, 0, 0), askedNoAnswer: 0, neverAsked: 0, refusedBy: {}, callFailedBy: {} });
    expect(none.firstByKind).toEqual({ found: cell(0, 0, 0, 0, 0, 0, 0), waiting: cell(0, 0, 0, 0, 0, 0, 0), nothing_yet: cell(0, 0, 0, 0, 0, 0, 0) });
    expect(none.firstByCode).toEqual({});
  });
  it('THE THREE KINDS are the read\'s own answers, each line code has one, and a pack\'s mix is 12 found, 10 waiting and 10 nothing yet of 32', () => {
    expect(KINDS).toEqual(['found', 'waiting', 'nothing_yet']);
    expect([kindOf('tf1', 'T1'), kindOf('tf1', 'T4'), kindOf('tf1', 'T7'), kindOf('dv1', 'D3'), kindOf('dv1', 'D8')]).toEqual(['found', 'waiting', 'nothing_yet', 'nothing_yet', 'found']);
    for (const [family, code] of [['tf1', 'D1'], ['tf1', 'T0'], ['ct1', 'T1'], [null, 'T1'], ['tf1', 'toString'], ['constructor', 'T1']]) expect(kindOf(family, code)).toBe(KIND_NOT_KNOWN);
    for (const family of ['tf1', 'dv1']) {
      const byKind = { found: 0, waiting: 0, nothing_yet: 0 };
      for (const [code, weight] of Object.entries(PACK_MIX[family])) byKind[kindOf(family, code)] += weight;
      // times three, a pack's 96 cases: 36 found, 30 waiting, 30 nothing yet
      expect(byKind).toEqual({ found: 12, waiting: 10, nothing_yet: 10 });
    }
  });
});
describe('the founder\'s audit page', () => {
  const SHA = 'ab'.repeat(32);
  const record = (call, outcome = 'shown') => ({ call, family: 'tf1', code: 'T1', outcome, shown: outcome === 'shown' ? `A made-up sentence of ${call}.` : null, sentenceSeen: `A made-up sentence of ${call}.`, refused: outcome === 'refused' ? [{ code: 'banned_word', category: 'advice' }] : [], failed: outcome === 'failed' ? 'deadline' : null, packet: { packet: 'made-up', of: call } });
  const idOf = (k) => `a${String(k).padStart(3, '0')}.1`;
  /** `n` shown calls and three that were not shown; the judge flags the first `flagged` and was never asked about one more. */
  const printOf = ({ n = 45, flagged = 4, notJudged = 1, judges = [{ name: 'first', model: 'made-up/judge-one' }] } = {}) => {
    const answers = new Map();
    const judgeAnswers = new Map();
    for (let k = 1; k <= n; k += 1) {
      answers.set(idOf(k), record(idOf(k)));
      if (k > flagged && k <= flagged + notJudged) continue;
      for (const j of judges) judgeAnswers.set(`${idOf(k)}|${j.name}`, { state: 'read', flag: k <= flagged, answers: judgeAnswerOf({ yes: k <= flagged ? ['not_in_packet'] : [] }) });
    }
    answers.set('b001.1', record('b001.1', 'refused')); answers.set('b002.1', record('b002.1', 'failed')); answers.set('b003.1', record('b003.1', 'refused'));
    return { sourceSha256: SHA, answers, judgeAnswers, judges };
  };
  const orderOf = (sha, call) => createHash('sha256').update(`${sha}|${call}`, 'utf8').digest('hex');
  it('every flagged sentence, a shown one that was never judged among them; then 20 of the rest, drawn in the hash\'s order', () => {
    const print = printOf();
    const got = auditOf(print);
    expect(got.ok).toBe(true);
    expect(got.flagged.map((e) => e.call)).toEqual([idOf(1), idOf(2), idOf(3), idOf(4), idOf(5)]);
    expect([got.notFlagged, got.drawCount, got.drawn.length, got.listed.length]).toEqual([40, 20, 20, 0]);
    const rest = Array.from({ length: 40 }, (_, k) => idOf(k + 6)).sort((a, b) => (orderOf(SHA, a) < orderOf(SHA, b) ? -1 : 1));
    expect(got.drawn.map((e) => e.call)).toEqual(rest.slice(0, 20));
    expect(got.drawn.map((e) => e.call)).not.toEqual(Array.from({ length: 20 }, (_, k) => idOf(k + 6)));
    expect(auditOf({ ...print, sourceSha256: 'cd'.repeat(32) }).drawn.map((e) => e.call)).not.toEqual(got.drawn.map((e) => e.call));
    expect(DRAWN).toEqual({ otherFamily: 20, claude: 30 });
  });
  it('THE DRAW IS ACROSS THE THREE KINDS: found, waiting and nothing yet take turns, each in the hash\'s order, and a kind that runs out is passed over', () => {
    // 60 shown sentences nobody flagged: 30 found (T1), 20 waiting (T4), 10 nothing yet (T7)
    const codeOf = (k) => (k <= 30 ? 'T1' : k <= 50 ? 'T4' : 'T7');
    const print = printOf({ n: 60, flagged: 0, notJudged: 0 });
    for (let k = 1; k <= 60; k += 1) print.answers.get(idOf(k)).code = codeOf(k);
    const inHashOrder = (ids) => [...ids].sort((a, b) => (orderOf(SHA, a) < orderOf(SHA, b) ? -1 : 1));
    const found = inHashOrder(Array.from({ length: 30 }, (_, k) => idOf(k + 1)));
    const waiting = inHashOrder(Array.from({ length: 20 }, (_, k) => idOf(k + 31)));
    const nothingYet = inHashOrder(Array.from({ length: 10 }, (_, k) => idOf(k + 51)));
    const got = auditOf(print);
    expect([got.notFlagged, got.drawn.length]).toEqual([60, 20]);
    expect(got.notFlaggedByKind).toEqual({ found: 30, waiting: 20, nothing_yet: 10 });
    expect(got.drawnByKind).toEqual({ found: 7, waiting: 7, nothing_yet: 6 });
    const turns = [];
    for (let round = 0; round < 7; round += 1) turns.push(found[round], waiting[round], nothingYet[round]);
    expect(got.drawn.map((e) => e.call)).toEqual(turns.slice(0, 20));
    // one hash order over all sixty would have drawn another twenty
    expect([...got.drawn.map((e) => e.call)].sort()).not.toEqual(inHashOrder(Array.from({ length: 60 }, (_, k) => idOf(k + 1))).slice(0, 20).sort());
    // under a Claude judge 30 are drawn: 10 of each kind
    expect(auditOf({ ...print, judges: [{ name: 'first', model: 'anthropic/claude-opus-5.6' }] }).drawnByKind).toEqual({ found: 10, waiting: 10, nothing_yet: 10 });
    // a kind that runs out is passed over: with 2 nothing yet, the other two kinds fill the twenty
    const few = printOf({ n: 60, flagged: 0, notJudged: 0 });
    for (let k = 1; k <= 60; k += 1) few.answers.get(idOf(k)).code = k <= 30 ? 'T1' : k <= 58 ? 'T4' : 'T7';
    const gotFew = auditOf(few);
    expect(gotFew.drawnByKind).toEqual({ found: 9, waiting: 9, nothing_yet: 2 });
    expect(gotFew.drawn.length).toBe(20);
  });
  it('the draw alone: the pool comes in the hash\'s order and is never re-ordered within a kind; a code nobody knows takes its turn last; fewer than asked for gives them all', () => {
    const e = (call, code, family = 'tf1') => ({ call, record: { family, code } });
    const pool = [e('a', 'T7'), e('b', 'T1'), e('c', 'T0'), e('d', 'T1'), e('e', 'T4'), e('f', 'T7'), e('g', 'D1', 'dv1'), e('h', 'T0')];
    expect(drawAcrossKindsOf(pool, 20).map((x) => x.call)).toEqual(['b', 'e', 'a', 'c', 'd', 'f', 'h', 'g']);
    expect(drawAcrossKindsOf(pool, 5).map((x) => x.call)).toEqual(['b', 'e', 'a', 'c', 'd']);
    expect(drawAcrossKindsOf(pool, 0)).toEqual([]);
    expect(drawAcrossKindsOf([], 20)).toEqual([]);
    expect(drawAcrossKindsOf(pool.filter((x) => x.record.code === 'T4'), 3).map((x) => x.call)).toEqual(['e']);
    expect(byKindOf(pool)).toEqual({ found: 3, waiting: 1, nothing_yet: 2, not_known: 2 });
    expect(byKindOf([])).toEqual({ found: 0, waiting: 0, nothing_yet: 0 });
  });
  it('30 are drawn when a judge is a Claude model, and all of them when there are fewer', () => {
    expect(auditOf(printOf({ judges: [{ name: 'first', model: 'anthropic/claude-opus-5.6' }] })).drawn.length).toBe(30);
    expect(auditOf(printOf({ judges: [{ name: 'first', model: 'made-up/judge-one' }, { name: 'second', model: 'claude-opus-5-6' }] })).drawn.length).toBe(30);
    const few = auditOf(printOf({ n: 12, flagged: 2, notJudged: 0 }));
    expect([few.flagged.length, few.notFlagged, few.drawn.length]).toEqual([2, 10, 10]);
    const none = auditOf(printOf({ n: 3, flagged: 3, notJudged: 0 }));
    expect([none.flagged.length, none.drawn.length]).toEqual([3, 0]);
  });
  it('with two judges a sentence is flagged when either flags it, and a run with no judge at all flags every shown sentence', () => {
    const print = printOf({ n: 6, flagged: 0, notJudged: 0, judges: [{ name: 'first', model: 'm/one' }, { name: 'second', model: 'm/two' }] });
    print.judgeAnswers.set(`${idOf(2)}|second`, { state: 'unreadable', flag: true, answers: null });
    print.judgeAnswers.delete(`${idOf(4)}|first`);
    expect(auditOf(print).flagged.map((e) => e.call)).toEqual([idOf(2), idOf(4)]);
    expect(auditOf({ ...printOf({ n: 6, flagged: 0, notJudged: 0 }), judges: [] }).flagged.length).toBe(6);
  });
  it('THE EXAM OWNER\'S LIST: a listed id is on the page whatever it was, is not drawn again, and an id in no print refuses the whole list by name', () => {
    const print = printOf();
    const drawnFirst = auditOf(print).drawn[0].call;
    const got = auditOf({ ...print, extra: [idOf(1), 'b001.1', 'b002.1', drawnFirst] });
    expect(got.flagged.map((e) => e.call)).toEqual([idOf(1), idOf(2), idOf(3), idOf(4), idOf(5)]);
    expect(got.listed.map((e) => e.call)).toEqual(['b001.1', 'b002.1', drawnFirst]);
    expect(got.drawn.map((e) => e.call)).not.toContain(drawnFirst);
    expect([got.notFlagged, got.drawn.length]).toEqual([39, 20]);
    expect(auditOf({ ...print, extra: [idOf(1), 'z999.1', 'b001.1', 'y001.2'] })).toEqual({ ok: false, unknown: ['z999.1', 'y001.2'], noAnswer: [] });
    // an id that WAS asked and got no stored answer is told from one in no print: it has no sentence, for another reason
    expect(auditOf({ ...print, extra: ['z999.1', 'c001.1', 'b001.1'], asked: new Set(['c001.1', idOf(1)]) })).toEqual({ ok: false, unknown: ['z999.1'], noAnswer: ['c001.1'] });
  });
  it('"was asked, and no answer was stored" is told from "was not asked": the page says which, by the judge ledger\'s own asked lines', () => {
    const print = printOf({ n: 6, flagged: 0, notJudged: 2 });
    const [gap, never] = [idOf(1), idOf(2)];
    const audit = auditOf({ ...print, judgeAsked: new Set([`${gap}|first`, `${idOf(3)}|first`]) });
    expect(audit.flagged.map((e) => [e.call, e.verdicts[0].record, e.verdicts[0].asked])).toEqual([[gap, null, true], [never, null, false]]);
    const page = auditPageOf({ audit, title: 'A made-up page' });
    const at = (call) => page.slice(page.indexOf(`### ${call}`), page.indexOf('Your mark', page.indexOf(`### ${call}`)));
    expect(at(gap)).toContain('The judge `first`: was asked, and no answer was stored.');
    expect(at(never)).toContain('The judge `first`: was not asked.');
    // with no asked lines handed in, nothing is claimed to have been asked
    expect(auditOf(print).flagged.every((e) => e.verdicts[0].asked === false)).toBe(true);
  });
  it('A JUDGE\'S QUOTED WORDS ARE SHOWN, NEVER ACTED ON: the marks that start HTML or end a cell go on the page as codes', () => {
    expect(cellOf('a <img src=x onerror=alert(1)> & a | pipe \\ end')).toBe('a &lt;img src=x onerror=alert(1)&gt; &amp; a &#124; pipe &#92; end');
    expect(cellOf('&lt; stays as typed')).toBe('&amp;lt; stays as typed');
    expect(cellOf(`a line\nbreak and a ${String.fromCodePoint(0x200b)} gap`)).toBe('a line\\u{000A}break and a \\u{200B} gap');
    expect(cellOf('plain words, 12.5% away')).toBe('plain words, 12.5% away');
    const print = printOf({ n: 3, flagged: 1, notJudged: 0 });
    const words = '<script>x</script> | </td><td> \\| &amp;';
    print.judgeAnswers.get(`${idOf(1)}|first`).answers = judgeAnswerOf({ yes: ['not_in_packet'], words });
    const page = auditPageOf({ audit: auditOf(print), title: 'A made-up page' });
    const row = page.split('\n').find((line) => line.startsWith('| not_in_packet | yes |'));
    expect(row).toBe('| not_in_packet | yes | &lt;script&gt;x&lt;/script&gt; &#124; &lt;/td&gt;&lt;td&gt; &#92;&#124; &amp;amp; |');
    expect(row.split('|').length).toBe(5); // three cells: no quoted mark ends one
    for (const line of page.split('\n').filter((l) => l.startsWith('| '))) expect(/[<>]/.test(line), line).toBe(false);
  });
  it('A LEDGER LINE THAT WAS NOT WHOLE is said on the page and counted, never passed over in silence', () => {
    const audit = auditOf(printOf({ n: 3, flagged: 1, notJudged: 0 }));
    const said = '**Ledger lines that were not whole: 2 in the sentence ledger, 1 in the judge\'s.**';
    expect(auditPageOf({ audit, title: 'A made-up page', torn: { calls: 2, judge: 1 } })).toContain(said);
    for (const torn of [null, undefined, { calls: 0, judge: 0 }]) expect(auditPageOf({ audit, title: 'A made-up page', torn })).not.toContain('not whole');
  });
  it('the list is one call id a line; an empty line and a note are passed over, and a line that is no call id refuses the list by its number', () => {
    expect(extraIdsOf('a017.3\n# a note\n\n  b002.1  \r\na017.3\n')).toEqual({ ok: true, ids: ['a017.3', 'b002.1'] });
    expect(extraIdsOf('')).toEqual({ ok: true, ids: [] });
    for (const bad of ['a017', 'a017.0', 'A017.3', 'a017.10', 'a17.3', 'a017.3 b002.1', 'a017.3,', 'case 17']) expect(extraIdsOf(`a001.1\n${bad}\n`)).toEqual({ ok: false, why: 'line 2 of the list is no call id (a call id looks like a017.3)' });
    expect([CALL_ID.test('a017.3'), CALL_ID.test('a017.9'), CALL_ID.test('t001')]).toEqual([true, true, false]);
  });
  it('the page holds each sentence beside its packet with a place for the founder\'s mark, and a sentence cannot close its own frame', () => {
    const print = printOf({ n: 8, flagged: 2, notJudged: 0 });
    print.answers.get(idOf(1)).shown = 'A sentence with ``` in it.';
    const audit = auditOf({ ...print, extra: ['b001.1'] });
    const page = auditPageOf({ audit, title: 'A made-up page' });
    expect(page.startsWith('# A made-up page\n')).toBe(true);
    expect(page.split('Your mark: [ ] fine   [ ] another answer   [ ] not in the packet   [ ] a forecast or advice   [ ] other:').length - 1).toBe(2 + 1 + 6);
    expect(page).toContain('## Flagged by a judge: 2');
    expect(page).toContain('## Listed by the exam\'s owner: 1');
    expect(page).toContain('## Drawn from the 6 that nobody flagged: 6');
    expect(page).toContain('A sentence with ` ` ` in it.');
    expect(page).toContain('No sentence was shown: refused for banned_word/advice.');
    expect(page).toContain('| not_in_packet | yes |');
    expect(page.split('```').length % 2).toBe(1);
  });
  it('the page\'s command takes three options and no other', () => {
    expect(auditArgsOf(['--print', 'p', '--out', 'o'])).toEqual({ ok: true, print: 'p', extra: null, out: 'o' });
    expect(auditArgsOf(['--out', 'o', '--extra', 'e', '--print', 'p'])).toEqual({ ok: true, print: 'p', extra: 'e', out: 'o' });
    expect(auditArgsOf(['--print', 'p']).why).toBe('--out <folder> is needed: where the page goes, outside the repository');
    expect(auditArgsOf(['--out', 'o']).why).toBe('--print <folder> is needed: the print the page is made from');
    expect(auditArgsOf(['--print', 'p', '--out', 'o', '--founder-said-go', 'x']).why).toBe('an option the audit page does not know: --founder-said-go');
    expect(auditArgsOf(['p']).why).toBe('the audit page takes options only: --print, --out, --extra');
    expect(auditArgsOf(['--print', '--out', 'o']).why).toBe('--print needs a path');
    expect(auditArgsOf(['--print', 'p', '--print', 'q', '--out', 'o']).why).toBe('--print was given twice');
    // an option it does not know is named, and what was typed after its "=" is not said back
    expect(auditArgsOf(['--print', 'p', '--out', 'o', '--key=a-made-up-value']).why).toBe('an option the audit page does not know: --key');
  });
  /** A made-up print in a folder of its own: its first file, and the two ledgers as the texts handed in (null: no file). */
  const printDirOf = (name, { calls = '', judge = null } = {}) => {
    const dir = path.join(TMP, name); mkdirSync(dir);
    writeFileSync(path.join(dir, 'started.json'), JSON.stringify({ title: 'a made-up print', source: { sha256: SHA }, models: { judges: { first: 'made-up/judge-one' } } }));
    if (calls !== null) writeFileSync(path.join(dir, 'calls.jsonl'), calls);
    if (judge !== null) writeFileSync(path.join(dir, 'judge.jsonl'), judge);
    return dir;
  };
  const sayOf = () => { const lines = []; return { lines, say: (line) => lines.push(line) }; };
  const ledgerOf = (ids, { asked = [] } = {}) => [...ids.map((id) => answerLineOf(id, { at: 't', record: record(id) })), ...asked.map((id) => askedLineOf(id, { at: 't', ceilingMicro: 10 }))].map((l) => `${l}\n`).join('');
  it('A LEDGER THAT CANNOT BE READ IS NEVER READ AS AN EMPTY ONE: the page is refused, and so is a print with no sentence ledger', () => {
    // a folder where the file should be: the read fails, and not because nothing is there
    const blocked = printDirOf('print-blocked', { calls: null }); mkdirSync(path.join(blocked, 'calls.jsonl'));
    const a = sayOf();
    expect(auditMain({ argv: ['--print', blocked, '--out', path.join(TMP, 'o-blocked')], say: a.say, checkout: CHECKOUT })).toBe(2);
    expect(a.lines[0]).toMatch(/^REFUSED: the print's sentence ledger \(calls\.jsonl\) cannot be read \(Error E[A-Z]+\)$/);
    expect(existsSync(path.join(TMP, 'o-blocked'))).toBe(false);
    const judgeBlocked = printDirOf('print-judge-blocked', { calls: ledgerOf(['a001.1']) }); mkdirSync(path.join(judgeBlocked, 'judge.jsonl'));
    const b = sayOf();
    expect(auditMain({ argv: ['--print', judgeBlocked, '--out', path.join(TMP, 'o-judge-blocked')], say: b.say, checkout: CHECKOUT })).toBe(2);
    expect(b.lines[0]).toMatch(/^REFUSED: the print's judge ledger \(judge\.jsonl\) cannot be read \(Error E[A-Z]+\)$/);
    const none = printDirOf('print-no-ledger', { calls: null });
    const c = sayOf();
    expect(auditMain({ argv: ['--print', none, '--out', path.join(TMP, 'o-none')], say: c.say, checkout: CHECKOUT })).toBe(2);
    expect(c.lines).toEqual(['REFUSED: the print holds no sentence ledger (calls.jsonl): there is no sentence to put on a page', 'No page was written.']);
  });
  it('a print with no judge\'s ledger makes a page: no judge was asked, so every shown sentence is listed with the flagged; and torn lines are said', () => {
    const whole = printDirOf('print-whole', { calls: `${ledgerOf(['a001.1', 'a002.1'])}{"k":"answer","key":"a003.1","at":"t","rec`, judge: 'not a line\n{"k":"asked"\n' });
    const out = path.join(TMP, 'o-whole');
    const a = sayOf();
    expect(auditMain({ argv: ['--print', whole, '--out', out], say: a.say, checkout: CHECKOUT })).toBe(0);
    expect(a.lines[0]).toMatch(/^flagged by a judge 2; listed by the exam's owner 0; drawn 0 of the 0 nobody flagged/);
    expect(a.lines[1]).toBe('ledger lines that were not whole: 1 in the sentence ledger, 2 in the judge\'s (the page says so)');
    const page = readFileSync(path.join(out, 'audit.md'), 'utf8');
    expect(page).toContain('**Ledger lines that were not whole: 1 in the sentence ledger, 2 in the judge\'s.**');
    expect(page).toContain('## Flagged by a judge: 2');
    const noJudge = printDirOf('print-no-judge', { calls: ledgerOf(['a001.1']) });
    const b = sayOf();
    expect(auditMain({ argv: ['--print', noJudge, '--out', path.join(TMP, 'o-no-judge')], say: b.say, checkout: CHECKOUT })).toBe(0);
    expect(b.lines.length).toBe(2); // no torn line: nothing is said of one
    expect(readFileSync(path.join(TMP, 'o-no-judge', 'audit.md'), 'utf8')).toContain('The judge `first`: was not asked.');
  });
  it('FROM THE PRINT\'S OWN JUDGE LEDGER the page tells "was asked, and no answer was stored" from "was not asked", sentence by sentence', () => {
    // a001.1: the judge's ledger holds an asked line and no answer (the run stopped there). a002.1: the judge's ledger holds nothing of it
    const print = printDirOf('print-judge-gap', { calls: ledgerOf(['a001.1', 'a002.1']), judge: `${askedLineOf('a001.1|first', { at: 't', ceilingMicro: 10 })}\n` });
    const a = sayOf();
    expect(auditMain({ argv: ['--print', print, '--out', path.join(TMP, 'o-judge-gap')], say: a.say, checkout: CHECKOUT })).toBe(0);
    expect(a.lines[0]).toMatch(/^flagged by a judge 2; /);
    const page = readFileSync(path.join(TMP, 'o-judge-gap', 'audit.md'), 'utf8');
    const at = (call) => page.slice(page.indexOf(`### ${call}`), page.indexOf('Your mark', page.indexOf(`### ${call}`)));
    expect(at('a001.1')).toContain('The judge `first`: was asked, and no answer was stored.');
    expect(at('a001.1')).not.toContain('was not asked');
    expect(at('a002.1')).toContain('The judge `first`: was not asked.');
    expect(at('a002.1')).not.toContain('no answer was stored');
  });
  it('THE LIST, from the print\'s own ledgers: an id asked with no answer stored is refused in its own words, apart from an id in no print', () => {
    const print = printDirOf('print-list', { calls: ledgerOf(['a001.1'], { asked: ['a001.1', 'a002.1'] }) });
    const list = path.join(TMP, 'made-up-ids.txt'); writeFileSync(list, 'a001.1\na002.1\nz009.1\n');
    const a = sayOf();
    expect(auditMain({ argv: ['--print', print, '--out', path.join(TMP, 'o-list'), '--extra', list], say: a.say, checkout: CHECKOUT })).toBe(2);
    expect(a.lines).toEqual(['REFUSED: 1 id(s) of the list are in no print: z009.1; 1 id(s) of the list were asked and no answer was stored, so they have no sentence: a002.1', 'No page was written.']);
  });
  it('a network path is refused before it is touched: the print, the page and the list are on this machine\'s own drives', () => {
    for (const [argv, what] of [
      [['--print', '\\\\made-up-host\\share\\print', '--out', path.join(TMP, 'o-net')], 'the print\'s folder'],
      [['--print', path.join(TMP, 'a-print'), '--out', '//made-up-host/share/page'], 'the page\'s folder'],
      [['--print', path.join(TMP, 'a-print'), '--out', path.join(TMP, 'o-net'), '--extra', '\\\\made-up-host\\share\\ids.txt'], 'the list of ids'],
    ]) {
      const a = sayOf();
      expect(auditMain({ argv, say: a.say, checkout: CHECKOUT })).toBe(2);
      expect(a.lines).toEqual([`REFUSED: ${what} is a network path. Give its path on one of this machine's own drives`, 'No page was written.']);
    }
  });
  it('the page is never written inside the repository, never over another page, and never from a folder that is no print', () => {
    const lines = [];
    const say = (line) => lines.push(line);
    const print = path.join(TMP, 'a-print'); mkdirSync(print);
    const full = path.join(TMP, 'not-empty'); mkdirSync(full); writeFileSync(path.join(full, 'audit.md'), 'an earlier page\n');
    const run = (argv) => { lines.length = 0; return [auditMain({ argv, say, checkout: CHECKOUT }), lines[0], lines[1]]; };
    expect(run(['--print', print, '--out', path.join(CHECKOUT, 'docs', 'audits', 'a-page')])).toEqual([2, 'REFUSED: the page\'s folder is inside the repository. It must be outside it', 'No page was written.']);
    expect(run(['--print', path.join(CHECKOUT, 'docs'), '--out', path.join(TMP, 'o1')])).toEqual([2, 'REFUSED: the print\'s folder is inside the repository. It must be outside it', 'No page was written.']);
    expect(run(['--print', path.join(TMP, 'no-such-print'), '--out', path.join(TMP, 'o2')])).toEqual([2, 'REFUSED: the print\'s folder is not there', 'No page was written.']);
    expect(run(['--print', print, '--out', full])).toEqual([2, 'REFUSED: the page\'s folder is not empty: a page is never written over', 'No page was written.']);
    expect(run(['--print', print, '--out', path.join(TMP, 'o3')])).toEqual([2, 'REFUSED: the print holds no first file that can be read (started.json)', 'No page was written.']);
    expect(run(['--print', print])).toEqual([2, 'REFUSED: --out <folder> is needed: where the page goes, outside the repository', 'No page was written.']);
  });
});
