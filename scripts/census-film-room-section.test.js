// scripts/census-film-room-section.test.js
//
// Film Room section, Phase 0 — the read-only census (Part D). Importing the
// module runs nothing and reads no credential (main() is guarded behind the
// CLI entrypoint); that passing load is the BUILD_RULES §4 dependency-surface
// guard for the script. The gate runs on the real files; the core runs on the
// Sep 23 tape the screen's harness uses and on small fixture tapes built here.
// No row reads Firestore.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  WRITE_PATTERN, GATED_FILES, writeCallsIn, computeSectionCensus, renderSectionCensus,
  makerOf, MAKER_OF_MECHANISM, MAKERS, scoreAtSwap, stateOf, replayStateOf, readsPaths, verdictOf, inLastHour, tempoAtSwap, wholePoints, stampOf, argsOf, USAGE,
  CLOSE_RULES, GAP_STEPS, censusErrorLine,
} from './census-film-room-section.mjs';
import { EXIT_MECHANISMS } from '../src/constants/filmTape.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const SEP23 = JSON.parse(readFileSync(resolve(REPO, 'src/screens/filmRoomV2/__fixtures__/sep23.tape.json'), 'utf8'));
const clone = (v) => JSON.parse(JSON.stringify(v));

// ── small fixture tapes ─────────────────────────────────────────────────────
const chk = (tickSeq, at, total, opponent, extra = {}) => ({ tickSeq, at, rowSource: 'tick', state: 'completed', scores: { active: total, banked: 0, total, opponent }, ...extra });
const rep = (gap, missing = [], builtFrom = 'replay-v2:fixture') => ({ ghost: { atClose: 0 }, bought: { atClose: 0 }, gapPoints: gap, missingInputs: missing, builtFrom, closeAt: null });
const act = (o = {}) => ({ tickSeq: 2, at: '2026-10-14T15:00:05.000Z', mechanism: 'agent_decision', exitReason: 'haiku_decision', symbolOut: 'AAA', symbolIn: 'BBB', replayReason: null, replay: rep(5), ...o });
const tape = (o = {}) => ({
  ownerId: 'owner-one', etDate: '2026-10-14', gameMode: 'baggerbomb_agent',
  passes: { close: { status: 'written' }, candles: { status: 'written' } },
  score: { opponentBasis: 'cpu_portfolio' },
  battle: { status: 'completed', result: { value: 'win' }, final: { total: 10, opponent: 4 } },
  checks: [chk(1, '2026-10-14T14:45:20.000Z', 0, 0), chk(2, '2026-10-14T15:00:20.000Z', 30, 20)],
  actions: [act()],
  ...o,
});
const doc = (battleId, t) => ({ path: `agentBattles/${battleId}/tape/${t.etDate}`, data: t });

describe('the write-grep gate (the B1 census\'s, imported)', () => {
  it('bites every write form and no read form', () => {
    for (const w of ['ref.set({})', 'ref.update ({})', 'col.add(x)', 'ref.delete()', 'ref.create({})', 'db.run' + 'Transaction(f)', 'db.batch()', 'db.bulk' + 'Writer()', 'write' + 'Batch(db)', 'Field' + 'Value.increment(1)', 'db.recursive' + 'Delete(ref)']) {
      expect(WRITE_PATTERN.test(w), w).toBe(true);
    }
    for (const r of ['ref.get()', 'db.collectionGroup(t).get()', 'q.where(a, b, c)', 'writeFileSync(p, s)']) expect(WRITE_PATTERN.test(r), r).toBe(false);
  });

  it('the census script and the B1 module it imports carry no write call', () => {
    expect(GATED_FILES).toEqual(['scripts/census-film-room-section.mjs', 'scripts/census-film-room-b1.mjs']);
    for (const rel of GATED_FILES) expect(writeCallsIn(readFileSync(resolve(REPO, rel), 'utf8')), rel).toEqual([]);
  });

  it('a planted write call trips it, with its line', () => {
    const src = readFileSync(resolve(REPO, GATED_FILES[0]), 'utf8');
    const anchor = 'const snap = await db.collectionGroup(\'tape\').get();';
    expect(src.includes(anchor)).toBe(true);
    const hits = writeCallsIn(src.replace(anchor, `${anchor} await snap.docs[0].ref.update({ x: 1 });`));
    expect(hits).toHaveLength(1);
    expect(hits[0][1]).toMatch(/ref\.update\(/);
  });

  it('main() runs the gate before it reads a credential, and makes one collection group read', () => {
    const src = readFileSync(resolve(REPO, GATED_FILES[0]), 'utf8');
    const main = src.slice(src.indexOf('async function main()'));
    expect(main.indexOf('writeCallsIn(')).toBeGreaterThan(-1);
    expect(main.indexOf('writeCallsIn(')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main.indexOf('argsOf(process.argv')).toBeGreaterThan(main.indexOf('writeCallsIn('));
    expect(main.indexOf('if (!args) stop(USAGE')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main.indexOf('if (!args) stop(USAGE')).toBeGreaterThan(main.indexOf('argsOf(process.argv'));
    expect(main.indexOf('loadEnv()')).toBeLessThan(main.indexOf('getFirestore('));
    expect(main.match(/await db\./g)).toHaveLength(1);
    expect(main).not.toMatch(/getAll|\.doc\(/);
  });

  it('takes no argument or --json and a path; anything else, --help included, is a usage error', () => {
    expect(argsOf([])).toEqual({ json: null });
    expect(argsOf(['--json', 'out.json'])).toEqual({ json: 'out.json' });
    for (const bad of [['--help'], ['-h'], ['--json'], ['--json', ''], ['--json', '--help'], ['--json', 'a', 'b'], ['out.json'], ['--dry-run']]) expect(argsOf(bad), bad.join(' ')).toBe(null);
    expect(USAGE.startsWith('usage: node scripts/census-film-room-section.mjs [--json <path>]')).toBe(true);
  });

  it('a failure line carries no id, address or key (the B1 census\'s sanitiser)', () => {
    const line = censusErrorLine(new Error('agentBattles/Xy12abCD34/tape/2026-10-14 for someone@example.com failed'));
    expect(line).not.toMatch(/Xy12abCD34|example\.com|agentBattles\//);
  });
});

describe('the maker of a swap', () => {
  it('every mechanism the tape writer records is read as a maker, and only stagnation is the stall rule', () => {
    for (const mech of new Set(Object.values(EXIT_MECHANISMS))) expect(Object.keys(MAKER_OF_MECHANISM), mech).toContain(mech);
    const stall = Object.entries(EXIT_MECHANISMS).filter(([, m]) => MAKER_OF_MECHANISM[m] === 'stall_rule').map(([reason]) => reason);
    expect(stall).toEqual(['stagnation']);
    expect(makerOf({ mechanism: 'agent_decision' })).toBe('own');
    expect(makerOf({ mechanism: 'archetype_rotation' })).toBe('stall_rule');
    expect(makerOf({ mechanism: 'platform_risk_manager' })).toBe('platform');
    expect(makerOf({ mechanism: 'guardrail' })).toBe('platform');
    expect(makerOf({ mechanism: 'gameplan_meeting' })).toBe('gameplan');
  });

  it('an unknown, missing or prototype-named mechanism is unrecorded, never guessed', () => {
    for (const m of ['unrecorded', 'something_new', undefined, null, 'constructor', 'toString', '__proto__']) expect(makerOf({ mechanism: m }), String(m)).toBe('unrecorded');
    expect(MAKERS).toEqual(['own', 'stall_rule', 'platform', 'gameplan', 'unrecorded']);
  });
});

describe('the score at a swap', () => {
  it('reads the check of the swap\'s own tick', () => {
    const s = scoreAtSwap(tape(), act());
    expect(s).toMatchObject({ basis: 'same_tick', own: 30, opponent: 20, gap: 10, noOpponent: null });
  });

  it('an action with no tickSeq takes the last scored check at or before its instant, and says so', () => {
    const s = scoreAtSwap(tape(), act({ tickSeq: null, at: '2026-10-14T14:50:00.000Z' }));
    expect(s).toMatchObject({ basis: 'earlier_check', own: 0, opponent: 0, gap: 0 });
    expect(scoreAtSwap(tape(), act({ tickSeq: null, at: '2026-10-14T14:00:00.000Z' }))).toMatchObject({ basis: 'none', gap: null, noOpponent: 'no_scored_check' });
  });

  it('no opponent score gives no gap, with its reason', () => {
    const none = tape({ score: { opponentBasis: 'none' }, checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null)] });
    expect(scoreAtSwap(none, act())).toMatchObject({ gap: null, noOpponent: 'battle_without_opponent' });
    const old = tape({ score: {}, checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null)] });
    expect(scoreAtSwap(old, act())).toMatchObject({ gap: null, noOpponent: 'tape_before_opponent_copied' });
    const entry = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null, { rowSource: 'entry' })] });
    expect(scoreAtSwap(entry, act())).toMatchObject({ gap: null, noOpponent: 'check_rebuilt_from_entry' });
  });

  it('the gap is rounded to the recorded hundredths, so a boundary is not lost to float error', () => {
    const t = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 20.3, 10.3)] });
    expect(scoreAtSwap(t, act()).gap).toBe(10);
  });
});

describe('Behind, Close and Ahead', () => {
  it('within the rule is Close, inclusive at each boundary', () => {
    for (const r of CLOSE_RULES) {
      expect(stateOf(r, r), `+${r}`).toBe('close');
      expect(stateOf(-r, r), `-${r}`).toBe('close');
      expect(stateOf(r + 0.01, r)).toBe('ahead');
      expect(stateOf(-(r + 0.01), r)).toBe('behind');
    }
    expect(stateOf(0, 10)).toBe('close');
    expect(stateOf(null, 10)).toBeNull();
    expect(CLOSE_RULES).toEqual([10, 25, 50]);
    expect(GAP_STEPS).toEqual([10, 25, 50, 100]);
  });

  it('the census places a gap of exactly 10 in Close under "within 10", and 10.01 in Ahead', () => {
    const at10 = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, 20)] });
    const past = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 30.01, 20)] });
    const r = computeSectionCensus({ tapes: [doc('b-1', at10), doc('b-2', past)] });
    expect(r.cells[10].close.own.swaps).toBe(1);
    expect(r.cells[10].ahead.own.swaps).toBe(1);
    expect(r.cells[25].close.own.swaps).toBe(2);
    expect(r.gap.within[10]).toBe(1);
    expect(r.gap.within[25]).toBe(2);
  });
});

describe('a swap\'s replay', () => {
  it('complete: a gap and no missing input; the sign is the verdict; zero is even', () => {
    expect(replayStateOf(tape(), act())).toMatchObject({ state: 'complete', gap: 5, outdated: false });
    expect(verdictOf(5)).toBe('beat');
    expect(verdictOf(-0.5)).toBe('trailed');
    expect(verdictOf(0)).toBe('even');
    expect(verdictOf(null)).toBeNull();
  });

  it('partial: split by whether the missing input is on either path', () => {
    const a = (missing, gap = 5) => act({ replay: rep(gap, missing) });
    expect(replayStateOf(tape(), a(['bars:SPY', 'price:RSP@close', 'exitPrice'])).reason).toBe('outside_the_paths_only');
    expect(replayStateOf(tape(), a(['price:BBB@swap', 'inBasis.price'])).reason).toBe('outside_the_paths_only');
    expect(replayStateOf(tape(), a(['price:AAA@7'])).reason).toBe('a_path_sample_missing');
    expect(replayStateOf(tape(), a(['price:BBB@close'])).reason).toBe('a_path_sample_missing');
    expect(replayStateOf(tape(), a(['bars:AAA'], null))).toMatchObject({ state: 'partial', reason: 'no_gap' });
    expect(readsPaths('lockedPoints', act())).toBe(true);
    expect(readsPaths('ghost.atr', act())).toBe(true);
  });

  it('unavailable: crypto, the candle pass to come or closed, none written, or no leg built', () => {
    expect(replayStateOf(tape(), act({ replayReason: 'crypto_not_supported', replay: null }))).toMatchObject({ state: 'unavailable', reason: 'crypto' });
    expect(replayStateOf(tape({ passes: { close: { status: 'written' }, candles: { status: 'pending' } } }), act({ replay: null })).reason).toBe('candle_pass_to_come');
    expect(replayStateOf(tape({ passes: { close: { status: 'written' }, candles: { status: 'expired' } } }), act({ replay: null })).reason).toBe('candle_pass_closed');
    expect(replayStateOf(tape(), act({ replay: null })).reason).toBe('no_replay_written');
    expect(replayStateOf(tape(), act({ replay: { ghost: null, bought: null, gapPoints: null, missingInputs: ['bars:AAA', 'bars:BBB'] } })).reason).toBe('no_leg_built');
  });

  it('a replay built by the earlier logic (no version prefix) is flagged', () => {
    expect(replayStateOf(tape(), act({ replay: rep(5, [], 'a1hash') })).outdated).toBe(true);
  });
});

describe('the last hour and the tempo', () => {
  it('the last hour is the 60 minutes before the calendar\'s close, a half day included', () => {
    expect(inLastHour('2026-10-14', '2026-10-14T19:00:00.000Z')).toBe(true); // 15:00 ET, close 16:00
    expect(inLastHour('2026-10-14', '2026-10-14T18:59:59.000Z')).toBe(false);
    expect(inLastHour('2026-11-27', '2026-11-27T17:30:00.000Z')).toBe(true); // half day: 12:30 ET, close 13:00
    expect(inLastHour('2026-11-27', '2026-11-27T16:30:00.000Z')).toBe(false);
    expect(inLastHour('2026-10-14', null)).toBeNull();
  });

  it('the tempo is the tape\'s tags: the desired value and the multiplier at the swap\'s tick', () => {
    const tags = { inputs: { tempoDesired: 'measured', perCheck: [{ tickSeq: 2, tempoMultiplier: 1.5, basis: 'tick_controls' }] } };
    expect(tempoAtSwap(tape({ tags }), act())).toEqual({ desired: 'measured', multiplier: 'x1.5' });
    expect(tempoAtSwap(tape({ tags: { inputs: { perCheck: [] } } }), act())).toEqual({ desired: 'none (standard by default)', multiplier: 'no row for the swap tick' });
    expect(tempoAtSwap(tape(), act())).toEqual({ desired: 'tags not recorded', multiplier: 'tags not recorded' });
  });
});

describe('the census over the Sep 23 tape', () => {
  const r = computeSectionCensus({ tapes: [doc('sep23-battle', clone(SEP23))] });
  it('counts its three swaps: two by the stall rule, one its own, every replay complete', () => {
    expect(r.tapes).toMatchObject({ read: 1, written: 1, battles: 1, finishedBattles: 1, owners: 1, etDates: 1 });
    expect(r.swaps).toEqual({ total: 3, byMaker: { stall_rule: 2, own: 1 } });
    expect(r.replay.byState).toEqual({ complete: 3 });
    expect(r.opponent.checkBasis).toEqual({ same_tick: 3 });
  });

  it('places them by the score at each swap, with its verdict (gaps -4, -20 and +9 points against holding)', () => {
    const gaps = SEP23.actions.map((a) => a.replay.gapPoints);
    expect(gaps).toEqual([-4, -20, 9]);
    const all = (rule) => Object.values(r.cells[rule]).flatMap((byTrack) => Object.values(byTrack));
    for (const rule of CLOSE_RULES) {
      const sum = all(rule).reduce((n, c) => n + c.swaps, 0);
      expect(sum, `rule ${rule}`).toBe(3);
      expect(all(rule).reduce((n, c) => n + c.beat, 0)).toBe(1);
      expect(all(rule).reduce((n, c) => n + c.trailed, 0)).toBe(2);
    }
    expect(r.lastHour.swaps).toBe(1);
    expect(r.lastHour.byTrack.stall_rule.lastHour).toMatchObject({ swaps: 1, beat: 1 });
  });

  it('measures the tape\'s size and prints no id', () => {
    expect(r.size.tapeBytes.n).toBe(1);
    expect(r.size.tapeBytes.most).toBeGreaterThan(10_000);
    const text = renderSectionCensus(r);
    for (const id of [SEP23.ownerId, SEP23.battleId, SEP23.agentId, 'sep23-battle']) expect(text.includes(id), 'an id printed').toBe(false);
    expect(text).toMatch(/owner #1/);
  });
});

describe('the census over several games', () => {
  const g1 = tape({ ownerId: 'owner-zzz', etDate: '2026-10-13', checks: [chk(2, '2026-10-13T15:00:20.000Z', 0, 40)], actions: [
    act({ at: '2026-10-13T15:00:05.000Z', mechanism: 'archetype_rotation', exitReason: 'stagnation', replay: rep(-3) }),
    act({ at: '2026-10-13T15:00:06.000Z', mechanism: 'archetype_rotation', exitReason: 'stagnation', replay: rep(4, ['bars:SPY']) }),
    act({ at: '2026-10-13T15:00:07.000Z', mechanism: 'archetype_rotation', exitReason: 'stagnation', replay: rep(0) }),
  ] });
  const g2 = tape({ ownerId: 'owner-aaa', etDate: '2026-10-14', actions: [] });
  const g3a = tape({ ownerId: 'owner-aaa', etDate: '2026-10-15', battle: { status: 'active' }, checks: [chk(2, '2026-10-15T15:00:20.000Z', 25, 0)], actions: [
    act({ at: '2026-10-15T15:00:05.000Z' }), act({ at: '2026-10-15T15:00:06.000Z', mechanism: 'guardrail', exitReason: 'guardrail_stopLoss' }),
  ] });
  const g3b = tape({ ownerId: 'owner-aaa', etDate: '2026-10-16', checks: [chk(2, '2026-10-16T15:00:20.000Z', 25, 0)], actions: [
    act({ at: '2026-10-16T15:00:05.000Z', replay: null, replayReason: 'crypto_not_supported' }), act({ at: '2026-10-16T15:00:06.000Z', replay: null }), act({ at: '2026-10-16T15:00:07.000Z' }),
  ] });
  const unfinished = tape({ ownerId: 'owner-aaa', etDate: '2026-10-16', battle: { status: 'active' }, actions: [act({ at: '2026-10-16T15:00:05.000Z' })] });
  const skipped = { ownerId: 'owner-aaa', etDate: '2026-10-14', gameMode: 'flat6', passes: { close: { status: 'skipped_mode' } } };
  const tapes = [doc('b-zz1', g1), doc('b-aa2', g2), doc('b-aa3', g3a), doc('b-aa3', g3b), doc('b-aa4', unfinished), doc('b-aa5', skipped), { path: 'elsewhere/x/tape/2026-10-14', data: g2 }];
  const r = computeSectionCensus({ tapes });

  it('counts written days only, and an invalid path apart', () => {
    expect(r.tapes).toMatchObject({ read: 7, invalidPath: 1, written: 5, battles: 4, finishedBattles: 3, owners: 2, etDates: 4 });
    expect(r.tapes.byCloseStatus).toEqual({ written: 5, skipped_mode: 1 });
    expect(r.swaps.byMaker).toEqual({ stall_rule: 3, own: 5, platform: 1 });
  });

  it('swaps a finished game sum every day of the game and keep the game with none (0, 3, 5 → middle 3)', () => {
    expect(r.perGame).toMatchObject({ n: 3, least: 0, middle: 3, most: 5, withNoSwap: 1 });
  });

  it('a cell adds up: beat, trailed, even and no answer, with the partial answers shown apart', () => {
    const behindStall = r.cells[10].behind.stall_rule;
    expect(behindStall).toEqual({ swaps: 3, beat: 1, trailed: 1, even: 1, noAnswer: 0, answeredFromPartial: 1 });
    const aheadOwn = r.cells[10].ahead.own;
    expect(aheadOwn.swaps).toBe(4);
    expect(aheadOwn.noAnswer).toBe(2);
    expect(aheadOwn.beat + aheadOwn.trailed + aheadOwn.even + aheadOwn.noAnswer).toBe(aheadOwn.swaps);
    expect(r.replay.partialReasons).toEqual({ outside_the_paths_only: 1 });
    expect(r.replay.unavailableReasons).toEqual({ crypto: 1, no_replay_written: 1 });
  });

  it('owners are labelled by order of appearance, not by id', () => {
    expect(r.owners.map((o) => o.label)).toEqual(['owner #1', 'owner #2']);
    expect(r.owners[0]).toMatchObject({ finishedGames: 1, swaps: 3 });
    expect(r.owners[0].fullest[10]).toMatchObject({ cell: 'Behind · stall rule', places: 3, fromComplete: 2 });
    expect(r.owners[1]).toMatchObject({ finishedGames: 2, swaps: 6 });
    const text = renderSectionCensus(r);
    for (const id of ['owner-zzz', 'owner-aaa', 'b-zz1', 'b-aa2', 'b-aa3', 'b-aa4', 'b-aa5']) expect(text.includes(id), id).toBe(false);
  });
});

describe('the scoring stamp and whole points', () => {
  it('whole points round half away from zero and never give -0', () => {
    expect([10.4, 10.5, 10.6, -10.5, -10.4, 0.3, -0.3, 0].map(wholePoints)).toEqual([10, 11, 11, -11, -10, 0, 0, 0]);
    expect(Object.is(wholePoints(-0.3), 0)).toBe(true);
    expect(wholePoints(null)).toBe(null);
    expect(wholePoints(Number.NaN)).toBe(null);
  });

  it('the stamp is the battle block\'s stock model route, else legacy', () => {
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: { route: 'corrected', modelId: 'm' } } }))).toBe('measured stock model, corrected');
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: { route: 'unavailable' } } }))).toBe('measured stock model, unavailable');
    expect(stampOf(tape())).toBe('legacy (no stamp)');
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: {} } }))).toBe('legacy (no stamp)');
    expect(stampOf({})).toBe('legacy (no stamp)');
  });

  const stamped = tape({
    etDate: '2026-10-20', battle: { status: 'completed', stockModel: { route: 'corrected' } },
    checks: [chk(2, '2026-10-20T15:00:20.000Z', 10.4, 0), chk(3, '2026-10-20T15:15:20.000Z', 10.6, 0), chk(4, '2026-10-20T15:30:20.000Z', 0, 10.5)],
    actions: [
      act({ tickSeq: 2, at: '2026-10-20T15:00:05.000Z', replay: rep(0.3) }),
      act({ tickSeq: 2, at: '2026-10-20T15:00:06.000Z', replay: rep(0) }),
      act({ tickSeq: 3, at: '2026-10-20T15:15:05.000Z', replay: rep(-0.5) }),
      act({ tickSeq: 4, at: '2026-10-20T15:30:05.000Z', replay: rep(-0.49) }),
    ],
  });
  const legacy = tape({ etDate: '2026-10-21', actions: [] });
  const r = computeSectionCensus({ tapes: [doc('b-st1', stamped), doc('b-lg1', legacy)] });

  it('counts finished games and their swaps by stamp', () => {
    expect(r.stamp.finishedGames).toEqual({ 'measured stock model, corrected': 1, 'legacy (no stamp)': 1 });
    expect(r.stamp.swaps).toEqual({ 'measured stock model, corrected': 4, 'legacy (no stamp)': 0 });
  });

  it('counts replay results that read 0 at whole points, and the states that move (10.4 moves; 10.6 and -10.5 do not)', () => {
    expect(r.whole).toEqual({ replayReadsZero: 3, replayReadsZeroNotExact: 2, stateMoves: { 10: 2, 25: 0, 50: 0 } });
    const text = renderSectionCensus(r);
    expect(text).toMatch(/results that read 0 at whole points: 3 \(not exactly 0 in hundredths: 2\)/);
    expect(text).toMatch(/state moves if the score gap is read at whole points: within 10: 2 · within 25: 0 · within 50: 0/);
    expect(text).toMatch(/by scoring stamp \(BB-13: never compared across stamps\): /);
    for (const id of ['b-st1', 'b-lg1', 'owner-one']) expect(text.includes(id), id).toBe(false);
  });
});
