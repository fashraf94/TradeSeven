// scripts/census-film-room-section.test.js
//
// Film Room section, Phase 0 — the read-only census (Part D). Importing the
// module runs nothing and reads no credential (main() is guarded behind the
// CLI entrypoint); that passing load is the BUILD_RULES §4 dependency-surface
// guard for the script. The gate runs on the real files; the core runs on the
// Sep 23 tape the screen's harness uses and on small fixture tapes built here.
// No row reads Firestore.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import * as adminApp from 'firebase-admin/app';
import * as adminFirestore from 'firebase-admin/firestore';
import {
  WRITE_PATTERN, GATED_FILES, writeCallsIn, computeSectionCensus, renderSectionCensus,
  makerOf, MAKER_OF_MECHANISM, MAKERS, scoreAtSwap, stateOf, replayStateOf, readsPaths, verdictOf, inLastHour, tempoAtSwap, wholePoints, stampOf, argsOf, USAGE,
  CLOSE_RULES, GAP_STEPS, censusErrorLine, errorLineOf, jsonTargetProblem, vocab, bump, gateRefusal, jsonOf, registerNeverPrinted,
  currencyOf, placesOf, NO_GAP_REASONS,
} from './census-film-room-section.mjs';
import { EXIT_MECHANISMS, CANDLE_SELECTABLE_STATUSES, CANDLE_TERMINAL_STATUSES } from '../src/constants/filmTape.js';
import { replayBuiltFrom, replayBuiltFromV1 } from '../api/_utils/filmTape/candleInputs.js';
import { sessionFor } from '../api/_utils/filmTape/tapeTime.js';

// Review L2-1: firebase-admin is in the census's module graph (marketDataCache.js,
// loaded for isCryptoSymbol). Every entry point is replaced by a watch that
// returns nothing, so a row can show the core never reaches it.
vi.mock('firebase-admin/app', async (importOriginal) => ({
  ...(await importOriginal()), initializeApp: vi.fn(() => ({})), getApps: vi.fn(() => []), getApp: vi.fn(() => ({})), cert: vi.fn(() => ({})),
}));
vi.mock('firebase-admin/firestore', async (importOriginal) => ({ ...(await importOriginal()), getFirestore: vi.fn(() => null) }));
const adminCalls = () => [adminApp.initializeApp, adminApp.getApps, adminApp.getApp, adminApp.cert, adminFirestore.getFirestore].reduce((n, f) => n + f.mock.calls.length, 0);

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const SEP23 = JSON.parse(readFileSync(resolve(REPO, 'src/screens/filmRoomV2/__fixtures__/sep23.tape.json'), 'utf8'));
const clone = (v) => JSON.parse(JSON.stringify(v));

// ── small fixture tapes ─────────────────────────────────────────────────────
const chk = (tickSeq, at, total, opponent, extra = {}) => ({ tickSeq, at, rowSource: 'tick', state: 'completed', scores: { active: total, banked: 0, total, opponent }, ...extra });
// builtFrom 'auto' is filled by tape() with the fingerprint the candle pass would compute, so a fixture replay is current
const rep = (gap, missing = [], builtFrom = 'auto') => ({ ghost: { atClose: 0 }, bought: { atClose: 0 }, gapPoints: gap, missingInputs: missing, builtFrom, closeAt: '2026-10-14T20:00:00.000Z' });
const act = (o = {}) => ({ tickSeq: 2, at: '2026-10-14T15:00:05.000Z', mechanism: 'agent_decision', exitReason: 'haiku_decision', symbolOut: 'AAA', symbolIn: 'BBB', replayReason: null, replay: rep(5), ...o });
const fresh = (t) => {
  const session = sessionFor(t.etDate);
  for (const a of Array.isArray(t.actions) ? t.actions : []) if (a?.replay?.builtFrom === 'auto') a.replay.builtFrom = replayBuiltFrom(t, a, session);
  return t;
};
const tape = (o = {}) => fresh({
  ownerId: 'owner-one', etDate: '2026-10-14', gameMode: 'baggerbomb_agent',
  passes: { close: { status: 'written' }, candles: { status: 'written' } },
  score: { opponentBasis: 'cpu_portfolio' },
  battle: { status: 'completed', result: { value: 'win' }, final: { total: 10, opponent: 4 } },
  checks: [chk(1, '2026-10-14T14:45:20.000Z', 0, 0), chk(2, '2026-10-14T15:00:20.000Z', 30, 20)],
  actions: [act()],
  ...o,
});
const LEGACY = 'legacy (no stamp)';
const CORRECTED = 'measured stock model, corrected';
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
    // review L3-6: the gate's verdict stops the run (the refusal itself is gateRefusal's row)
    expect(main).toMatch(/const refusal = gateRefusal\(\(rel\) => readFileSync\(path\.join\(REPO, rel\), 'utf8'\)\);\n\s*if \(refusal\) stop\(refusal, 3\);/);
    expect(main.indexOf('gateRefusal(')).toBeGreaterThan(-1);
    expect(main.indexOf('gateRefusal(')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main.indexOf('argsOf(process.argv')).toBeGreaterThan(main.indexOf('gateRefusal('));
    expect(main.indexOf('if (!args) stop(USAGE')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main.indexOf('if (!args) stop(USAGE')).toBeGreaterThan(main.indexOf('argsOf(process.argv'));
    expect(main.indexOf('loadEnv()')).toBeLessThan(main.indexOf('getFirestore('));
    expect(main.match(/await db\./g)).toHaveLength(1);
    expect(main).not.toMatch(/getAll|\.doc\(/);
    // review L2-1: the handle is made once and used once, for the one read; it is handed to nothing
    expect(main.match(/\bdb\b/g)).toHaveLength(2);
    expect(main).toMatch(/const db = getFirestore\(/);
    expect(main).toMatch(/await db\.collectionGroup\('tape'\)\.get\(\)/);
    // review L2-3: the --json target is checked before any credential is read, and written only as a new file
    expect(main.indexOf('jsonTargetProblem(args.json)')).toBeGreaterThan(main.indexOf('if (!args) stop(USAGE'));
    expect(main.indexOf('jsonTargetProblem(args.json)')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main.indexOf('if (jsonProblem) stop(jsonProblem, 2);')).toBeGreaterThan(main.indexOf('jsonTargetProblem(args.json)'));
    expect(main.indexOf('if (jsonProblem) stop(jsonProblem, 2);')).toBeLessThan(main.indexOf('loadEnv()'));
    expect(main).toMatch(/writeFileSync\(args\.json, jsonOf\(result\), \{ flag: 'wx' \}\)/);
    expect(main.match(/writeFileSync\(/g)).toHaveLength(1);
    // review L2-4 and the credential question: the failure line is the scrubbed one; the run names its credential's source and target
    expect(src).toMatch(/failed: \$\{errorLineOf\(err\)\}/);
    expect(main.indexOf('credential: from ${source}')).toBeLessThan(main.indexOf('getFirestore('));
    // review L3-6 (M27): the credential's names are registered as never printed before the handle is made
    expect(main).toMatch(/registerNeverPrinted\(\[sa\.project_id, sa\.client_email, sa\.private_key_id, sa\.client_id\]\);/);
    expect(main.indexOf('registerNeverPrinted(')).toBeLessThan(main.indexOf('getFirestore('));
  });

  it('the gate refuses on a planted write call in either gated file, with the file and line, and passes the real ones (review L3-6)', () => {
    const real = (rel) => readFileSync(resolve(REPO, rel), 'utf8');
    expect(gateRefusal(real)).toBe(null);
    const planted = (target) => (rel) => (rel === target ? `${real(rel)}\nawait snap.docs[0].ref.update({ x: 1 });` : real(rel));
    for (const rel of GATED_FILES) {
      const why = gateRefusal(planted(rel));
      expect(why, rel).toMatch(new RegExp(`^write-grep gate: ${rel.replace(/[.]/g, '[.]')} has 1 line\\(s\\)`));
      expect(why).toMatch(/refusing to run$/);
    }
  });

  it('the --json text is the census result itself: counts and order labels, no id (review L3-6)', () => {
    const r = computeSectionCensus({ tapes: [doc('sep23-battle', clone(SEP23))] });
    const text = jsonOf(r);
    expect(JSON.parse(text)).toEqual(r);
    expect(text.endsWith('}\n')).toBe(true);
    for (const id of [SEP23.ownerId, SEP23.battleId, SEP23.agentId, 'sep23-battle']) expect(text.includes(id), 'an id in the JSON').toBe(false);
  });

  it('a registered credential name never reaches a failure line; an unregistered word does (review L3-6)', () => {
    registerNeverPrinted(['zeta']);
    expect(errorLineOf(new Error('project zeta denied'))).not.toMatch(/zeta/);
    expect(errorLineOf(new Error('project theta denied'))).toMatch(/theta/);
  });

  it('a --json target must be a new file in a folder that exists, and the reason never repeats the path (review L2-3)', () => {
    const at = (...present) => (p) => present.includes(p);
    const folder = resolve(REPO, 'scratch-folder-for-the-row');
    const file = join(folder, 'census.json');
    expect(jsonTargetProblem(file, at(folder))).toBe(null);
    expect(jsonTargetProblem(file, at(folder, file))).toMatch(/already exists/);
    expect(jsonTargetProblem(resolve(REPO, '.env.local'), at(REPO, resolve(REPO, '.env.local')))).toMatch(/already exists/);
    expect(jsonTargetProblem(file, at())).toMatch(/folder does not exist/);
    for (const why of [jsonTargetProblem(file, at(folder, file)), jsonTargetProblem(file, at())]) expect(why.includes('scratch-folder') || why.includes('census.json'), why).toBe(false);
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

  it('the census\'s own failure line also drops a Windows path, which the B1 rule keeps (review L2-4)', () => {
    const err = new Error('ENOENT: no such file or directory, open \'C:\\Users\\someone\\work\\out.json\'');
    expect(censusErrorLine(err)).toMatch(/someone/); // the gap the review found, in the imported sanitiser
    const line = errorLineOf(err);
    expect(line).not.toMatch(/someone|out\.json/);
    expect(line).toMatch(/ENOENT/);
    expect(errorLineOf(new Error('agentBattles/Xy12abCD34/tape/2026-10-14 for someone@example.com failed'))).not.toMatch(/Xy12abCD34|example\.com|agentBattles\//);
  });
});

describe('raw tape strings and the counters (review L2-2, L2-5)', () => {
  it('a value outside its vocabulary prints as "other", never as its text', () => {
    const MARK = 'MARKER-raw-text-9f3';
    const t = tape({ gameMode: MARK, passes: { close: { status: 'written' }, candles: { status: 'written' } }, battle: { status: 'completed', stockModel: { route: MARK } }, tags: { inputs: { tempoDesired: MARK, perCheck: [] } } });
    const odd = { path: 'agentBattles/b-odd/tape/2026-10-15', data: { ...tape({ etDate: '2026-10-15' }), passes: { close: { status: MARK } } } };
    const r = computeSectionCensus({ tapes: [doc('b-raw', t), odd] });
    const text = renderSectionCensus(r);
    expect(text.includes(MARK)).toBe(false);
    expect(JSON.stringify(r).includes(MARK)).toBe(false);
    expect(r.tapes.writtenByMode).toEqual({ other: 1 });
    expect(r.tapes.byCloseStatus).toEqual({ written: 1, other: 1 });
    expect(r.stamp.finishedGames).toEqual({ 'measured stock model, other': 1 });
    expect(r.tempo.desired).toEqual({ other: 1 });
    // control: the values of record print as themselves
    expect(vocab('baggerbomb_agent', ['baggerbomb_agent'])).toBe('baggerbomb_agent');
    expect(vocab(undefined, ['x'], 'none')).toBe('none');
    expect(vocab({ toString: () => MARK }, ['x'])).toBe('other');
  });

  it('a counter starts every key at zero, an inherited name included', () => {
    const o = {};
    for (const k of ['constructor', 'toString', 'written']) bump(o, k);
    bump(o, 'written', 2);
    expect(o).toEqual({ constructor: 1, toString: 1, written: 3 });
  });
});

describe('the core never reaches firebase-admin (review L2-1)', () => {
  it('the census over every fixture shape makes no firebase-admin call; the watch sees a call that does', () => {
    const before = adminCalls();
    const crypto = act({ symbolIn: 'BTC-USD', replayReason: 'crypto_not_supported', replay: null });
    const bare = act({ replay: null });
    const r = computeSectionCensus({ tapes: [{ path: 'agentBattles/b-s23/tape/2025-09-23', data: clone(SEP23) }, doc('b-cx', tape({ actions: [crypto, bare] }))] });
    renderSectionCensus(r);
    expect(r.swaps.total).toBeGreaterThan(3);
    expect(adminCalls()).toBe(before);
    // positive control: the watch counts a call (one that cannot write: the watched entry point itself, returning nothing)
    expect(vi.isMockFunction(adminFirestore.getFirestore)).toBe(true);
    expect(adminFirestore.getFirestore()).toBe(null);
    expect(adminCalls()).toBe(before + 1);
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
    expect(scoreAtSwap(tape(), act())).toEqual({ own: 30, opponent: 20, gap: 10, noGap: null });
    // the own tick is found by its number, wherever the row sits and whatever rows come before it
    const t = tape({ checks: [chk(3, '2026-10-14T15:15:20.000Z', 50, 0), chk(1, '2026-10-14T14:45:20.000Z', 0, 0), chk(2, '2026-10-14T15:00:20.000Z', 30, 20)] });
    expect(scoreAtSwap(t, act()).gap).toBe(10);
  });

  it('only the own tick: no tick, no check row for it, or an unscored check gives no gap, never an earlier check (review L1-1, L1-2)', () => {
    // a scored earlier check sits before the swap in every case; it is never taken
    const earlier = chk(1, '2026-10-14T14:45:20.000Z', 12, 7);
    expect(scoreAtSwap(tape({ checks: [earlier, chk(2, '2026-10-14T15:00:20.000Z', 30, 20)] }), act({ tickSeq: null }))).toEqual({ own: null, opponent: null, gap: null, noGap: 'swap_keyed_to_no_tick' });
    expect(scoreAtSwap(tape({ checks: [earlier] }), act())).toEqual({ own: null, opponent: null, gap: null, noGap: 'no_check_for_its_tick' });
    expect(scoreAtSwap(tape({ checks: [earlier, { ...chk(2, '2026-10-14T15:00:20.000Z', 0, 0), scores: null }] }), act())).toMatchObject({ gap: null, noGap: 'its_check_unscored' });
    // the evaluation row (no tickSeq: blankRow) and a deferred run row (scores null) are never the swap's check
    const entry = { ...chk(null, '2026-10-14T15:00:01.000Z', 30, null), rowSource: 'entry' };
    const run = { ...chk(null, '2026-10-14T15:00:02.000Z', 0, 0), rowSource: 'run', scores: null };
    expect(scoreAtSwap(tape({ checks: [earlier, entry, run] }), act())).toMatchObject({ noGap: 'no_check_for_its_tick' });
    expect(scoreAtSwap(tape({ checks: [earlier, entry, run] }), act({ tickSeq: null }))).toMatchObject({ noGap: 'swap_keyed_to_no_tick' });
  });

  it('no opponent score gives no gap, with its reason, and keeps the agent\'s own score', () => {
    const none = tape({ score: { opponentBasis: 'none' }, checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null)] });
    expect(scoreAtSwap(none, act())).toEqual({ own: 30, opponent: null, gap: null, noGap: 'battle_without_opponent' });
    const old = tape({ score: {}, checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null)] });
    expect(scoreAtSwap(old, act())).toMatchObject({ gap: null, noGap: 'tape_before_opponent_copied' });
    // review L3-2: a cpu_portfolio battle whose opponent read gave none (tapeAssemble.js opponentReader)
    const unread = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, null)] });
    expect(scoreAtSwap(unread, act())).toMatchObject({ gap: null, noGap: 'opponent_not_recorded' });
    expect(NO_GAP_REASONS).toEqual(['swap_keyed_to_no_tick', 'no_check_for_its_tick', 'its_check_unscored', 'battle_without_opponent', 'tape_before_opponent_copied', 'opponent_not_recorded']);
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
    const { cells, gap } = r.byStamp[LEGACY];
    expect(cells[10].close.own.swaps).toBe(1);
    expect(cells[10].ahead.own.swaps).toBe(1);
    expect(cells[25].close.own.swaps).toBe(2);
    expect(gap.within[10]).toBe(1);
    expect(gap.within[25]).toBe(2);
  });

  it('the gap distribution: which side, level, and beyond the last step (review L3-5)', () => {
    const at = (total, opponent, tickSeq) => chk(tickSeq, `2026-10-14T15:0${tickSeq}:20.000Z`, total, opponent);
    const t = tape({
      checks: [at(0, 40, 1), at(0, 30, 2), at(5, 5, 3), at(0, 100, 4), at(100.01, 0, 5)],
      actions: [1, 2, 3, 4, 5].map((n) => act({ tickSeq: n, at: `2026-10-14T15:0${n}:05.000Z` })),
    });
    const { gap } = computeSectionCensus({ tapes: [doc('b-1', t)] }).byStamp[LEGACY];
    expect(gap).toEqual({ measured: 5, within: { 10: 1, 25: 1, 50: 3, 100: 4 }, beyond: 1, behind: 3, ahead: 1, level: 1 });
  });
});

describe('a swap\'s replay', () => {
  // the swap as it sits on its tape, so its replay's fingerprint is the one tape() filled
  const on = (o = {}, t = {}) => { const tp = tape({ actions: [act(o)], ...t }); return [tp, tp.actions[0]]; };

  it('complete: a gap and no missing input; the sign is the verdict; zero is even', () => {
    expect(replayStateOf(...on())).toEqual({ state: 'complete', reason: null, gap: 5, currency: 'current' });
    expect(verdictOf(5)).toBe('beat');
    expect(verdictOf(-0.5)).toBe('trailed');
    expect(verdictOf(0)).toBe('even');
    expect(verdictOf(null)).toBeNull();
  });

  it('partial: split by whether the missing input is a sample of either path (the writer\'s names, tapeReplay.js; review L3-3)', () => {
    const reasonOf = (missing, gap = 5) => replayStateOf(...on({ replay: rep(gap, missing) })).reason;
    // outside the paths: the comparables and the sale's split (the bought name's swap price feeds only the split)
    expect(reasonOf(['bars:SPY', 'price:RSP@close', 'exitPrice'])).toBe('outside_the_paths_only');
    expect(reasonOf(['price:BBB@swap', 'inBasis.price'])).toBe('outside_the_paths_only');
    // on a path: the sold name at the swap (its ghost leg starts there), at a later check or instant; the bought name after the swap
    for (const m of ['price:AAA@swap', 'price:AAA@7', 'price:AAA@2026-10-14T15:30:00.000Z', 'price:BBB@7', 'price:BBB@2026-10-14T15:30:00.000Z', 'lockedPoints', 'ghost.atr', 'bought.atr', 'replayInputs.ghost']) {
      expect(reasonOf([m]), m).toBe('a_path_sample_missing');
    }
    // one path sample among inputs outside the paths is enough
    expect(reasonOf(['bars:SPY', 'price:AAA@7', 'exitPrice'])).toBe('a_path_sample_missing');
    expect(readsPaths('bars:AAA', act())).toBe(true);
    expect(readsPaths('bars:BBB', act())).toBe(true);
    expect(readsPaths('bars:SPY', act())).toBe(false);
  });

  it('partial with no gap: one leg built (the writer\'s shape, the other leg null); none built is unavailable (review L3-4)', () => {
    const oneLeg = { ghost: { atClose: 0 }, bought: null, gapPoints: null, missingInputs: ['bars:BBB'], builtFrom: 'auto', closeAt: null };
    expect(replayStateOf(...on({ replay: oneLeg }))).toMatchObject({ state: 'partial', reason: 'no_gap', gap: null });
    const otherLeg = { ghost: null, bought: { atClose: 0 }, gapPoints: null, missingInputs: ['bars:AAA'], builtFrom: 'auto', closeAt: null };
    expect(replayStateOf(...on({ replay: otherLeg }))).toMatchObject({ state: 'partial', reason: 'no_gap' });
    const noLeg = { ghost: null, bought: null, gapPoints: null, missingInputs: ['bars:AAA', 'bars:BBB'], builtFrom: 'auto', closeAt: null };
    expect(replayStateOf(...on({ replay: noLeg }))).toMatchObject({ state: 'unavailable', reason: 'no_leg_built' });
  });

  it('unavailable: crypto, the candle pass to come, closed or skipped, or none written (review L1-6, L3-7)', () => {
    const reasonAt = (status) => replayStateOf(...on({ replay: null }, { passes: { close: { status: 'written' }, candles: { status } } })).reason;
    expect(replayStateOf(...on({ replayReason: 'crypto_not_supported', replay: null }))).toMatchObject({ state: 'unavailable', reason: 'crypto' });
    expect(CANDLE_SELECTABLE_STATUSES.length).toBeGreaterThan(0);
    expect(CANDLE_TERMINAL_STATUSES.length).toBeGreaterThan(0);
    for (const s of CANDLE_SELECTABLE_STATUSES) expect(reasonAt(s), s).toBe('candle_pass_to_come');
    for (const s of CANDLE_TERMINAL_STATUSES) expect(reasonAt(s), s).toBe('candle_pass_closed');
    expect(reasonAt('skipped')).toBe('candle_pass_skipped'); // outside_candle_window (tapeAssemble.js)
    expect(reasonAt('written')).toBe('no_replay_written');
    expect(reasonAt(undefined)).toBe('no_replay_written');
  });

  it('currency, by the candle pass\'s own test: current, stale, built by the earlier logic from these inputs, or unknown (review L1-10)', () => {
    const t = clone(SEP23);
    expect(t.actions.map((a) => currencyOf(t, a))).toEqual(['current', 'current', 'current']);
    // an input the fingerprint reads changes: stale, though the replay still reads complete
    t.actions[0].lockedPoints = (t.actions[0].lockedPoints ?? 0) + 1;
    expect(currencyOf(t, t.actions[0])).toBe('stale');
    expect(replayStateOf(t, t.actions[0])).toMatchObject({ state: 'complete', currency: 'stale' });
    // the earlier logic's fingerprint of these same inputs (BA-38): built by earlier logic, not stale
    const u = clone(SEP23);
    const session = sessionFor(u.etDate);
    u.actions[1].replay.builtFrom = replayBuiltFromV1(u, u.actions[1], session);
    expect(currencyOf(u, u.actions[1])).toBe('earlier_logic');
    u.actions[2].replay.builtFrom = 'a1hash-of-other-inputs';
    expect(currencyOf(u, u.actions[2])).toBe('stale');
    expect(currencyOf({ ...u, etDate: '2026-10-17' }, u.actions[0])).toBe('unknown'); // a Saturday: no session
    expect(currencyOf(u, { ...u.actions[0], replay: null })).toBe(null);
    const r = computeSectionCensus({ tapes: [doc('b-u', u)] });
    expect(r.replay.currency).toEqual({ current: 1, earlier_logic: 1, stale: 1 });
    expect(r.byStamp[LEGACY].cells[50].close.stall_rule.fromNotCurrent).toBe(1);
    expect(r.byStamp[LEGACY].cells[50].close.own.fromNotCurrent).toBe(1);
  });
});

describe('the last hour and the tempo', () => {
  it('the last hour is the 60 minutes before the calendar\'s close, both edges included, a half day included', () => {
    expect(inLastHour('2026-10-14', '2026-10-14T19:00:00.000Z')).toBe(true); // 15:00 ET, close 16:00
    expect(inLastHour('2026-10-14', '2026-10-14T18:59:59.000Z')).toBe(false);
    expect(inLastHour('2026-10-14', '2026-10-14T20:00:00.000Z')).toBe(true); // review L3-8: the close itself
    expect(inLastHour('2026-10-14', '2026-10-14T20:00:01.000Z')).toBe(false);
    expect(inLastHour('2026-11-27', '2026-11-27T17:30:00.000Z')).toBe(true); // half day: 12:30 ET, close 13:00
    expect(inLastHour('2026-11-27', '2026-11-27T16:30:00.000Z')).toBe(false);
    expect(inLastHour('2026-11-27', '2026-11-27T18:30:00.000Z')).toBe(false); // after the half day's close
    expect(inLastHour('2026-10-14', null)).toBeNull();
  });

  it('the tempo is the tape\'s tags: the desired value and the multiplier at the swap\'s own tick (review L3-9)', () => {
    const tags = { inputs: { tempoDesired: 'measured', perCheck: [{ tickSeq: 1, tempoMultiplier: 1.25, basis: 'tick_controls' }, { tickSeq: 2, tempoMultiplier: 1.5, basis: 'tick_controls' }, { tickSeq: null, tempoMultiplier: 2 }] } };
    expect(tempoAtSwap(tape({ tags }), act())).toEqual({ desired: 'measured', multiplier: 'x1.5' });
    expect(tempoAtSwap(tape({ tags }), act({ tickSeq: 1 }))).toEqual({ desired: 'measured', multiplier: 'x1.25' });
    expect(tempoAtSwap(tape({ tags }), act({ tickSeq: null }))).toEqual({ desired: 'measured', multiplier: 'no row for the swap tick' });
    expect(tempoAtSwap(tape({ tags: { inputs: { perCheck: [] } } }), act())).toEqual({ desired: 'none (standard by default)', multiplier: 'no row for the swap tick' });
  });

  it('no tags section is "not recorded"; a tagger that could not tag or threw is "unavailable" (review L1-7)', () => {
    expect(tempoAtSwap(tape(), act())).toEqual({ desired: 'tags not recorded', multiplier: 'tags not recorded' });
    for (const tags of [{ inputs: { archetypeCodeId: 'x' } }, { inputs: null }, {}]) expect(tempoAtSwap(tape({ tags }), act()), JSON.stringify(tags)).toEqual({ desired: 'tags unavailable', multiplier: 'tags unavailable' });
  });
});

describe('the census over the Sep 23 tape', () => {
  const r = computeSectionCensus({ tapes: [doc('sep23-battle', clone(SEP23))] });
  const grid = (rule) => r.byStamp[LEGACY].cells[rule];
  it('counts its three swaps: two by the stall rule, one its own, every replay complete and current', () => {
    expect(r.tapes).toMatchObject({ read: 1, written: 1, battles: 1, finishedBattles: 1, finishedMissingADay: 0, owners: 1, etDates: 1 });
    expect(r.swaps).toEqual({ total: 3, byMaker: { stall_rule: 2, own: 1 } });
    expect(r.replay.byState).toEqual({ complete: 3 });
    expect(r.replay.currency).toEqual({ current: 3 });
    expect(r.noGap).toEqual({ withGap: 3, without: 0, reasons: {} });
    expect(Object.keys(r.byStamp)).toEqual([LEGACY]);
  });

  it('places each swap by the score gap at its tick (+16 stall, +11 own, +7 stall), with its verdict (-4, -20, +9 against holding; review L3-13)', () => {
    const blank = { swaps: 0, beat: 0, trailed: 0, even: 0, noAnswer: 0, fromPathPartial: 0, fromOutsidePartial: 0, fromNotCurrent: 0 };
    expect(grid(10)).toEqual({
      behind: { own: blank, stall_rule: blank },
      close: { own: blank, stall_rule: { ...blank, swaps: 1, beat: 1 } },
      ahead: { own: { ...blank, swaps: 1, trailed: 1 }, stall_rule: { ...blank, swaps: 1, trailed: 1 } },
    });
    for (const rule of [25, 50]) {
      expect(grid(rule), `rule ${rule}`).toEqual({
        behind: { own: blank, stall_rule: blank },
        close: { own: { ...blank, swaps: 1, trailed: 1 }, stall_rule: { ...blank, swaps: 2, beat: 1, trailed: 1 } },
        ahead: { own: blank, stall_rule: blank },
      });
    }
    const lh = r.byStamp[LEGACY].lastHour;
    expect(lh).toMatchObject({ swaps: 1, unknown: 0 });
    expect(lh.byTrack.stall_rule.lastHour).toMatchObject({ swaps: 1, beat: 1 });
    expect(lh.byTrack.stall_rule.earlier).toMatchObject({ swaps: 1, trailed: 1 });
    expect(lh.byTrack.own.earlier).toMatchObject({ swaps: 1, trailed: 1 });
  });

  it('its tags are the could-not-tag shape: the tempo reads "tags unavailable" (review L3-15)', () => {
    expect(r.tempo).toEqual({ desired: { 'tags unavailable': 3 }, multiplier: { 'tags unavailable': 3 } });
  });

  it('measures the tape\'s size and its game summary with the fields the report lists (review L1-9), and prints no id', () => {
    expect(r.size.tapeBytes.n).toBe(1);
    expect(r.size.tapeBytes.most).toBeGreaterThan(10_000);
    expect(r.size.gameSummaryBytes).toMatchObject({ n: 1, most: 1873 });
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
  const unfinished = tape({ ownerId: 'owner-aaa', etDate: '2026-10-16', battle: { status: 'active' }, checks: [chk(2, '2026-10-16T15:00:20.000Z', 30, 20)], actions: [act({ at: '2026-10-16T15:00:05.000Z' })] });
  const skipped = { ownerId: 'owner-aaa', etDate: '2026-10-14', gameMode: 'baggerbomb_tournament', passes: { close: { status: 'skipped_mode' } } };
  const tapes = [doc('b-zz1', g1), doc('b-aa2', g2), doc('b-aa3', g3a), doc('b-aa3', g3b), doc('b-aa4', unfinished), doc('b-aa5', skipped), { path: 'elsewhere/x/tape/2026-10-14', data: g2 }];
  const r = computeSectionCensus({ tapes });
  // read inside each row, so a census that lacks the stamp fails a row, not the file's collection
  const cells = () => r.byStamp[LEGACY].cells;

  it('counts written days only, and an invalid path apart', () => {
    expect(r.tapes).toMatchObject({ read: 7, invalidPath: 1, written: 5, battles: 4, finishedBattles: 3, owners: 2, etDates: 4 });
    expect(r.tapes.byCloseStatus).toEqual({ written: 5, skipped_mode: 1 });
    expect(r.swaps.byMaker).toEqual({ stall_rule: 3, own: 5, platform: 1 });
  });

  it('swaps a finished game sum every day of the game and keep the game with none (0, 3, 5 → middle 3, p90 5)', () => {
    expect(r.perGame).toEqual({ n: 3, least: 0, middle: 3, p90: 5, most: 5, withNoSwap: 1 });
  });

  it('a cell adds up, with each partial kind and the last hour\'s two buckets apart', () => {
    expect(cells()[10].behind.stall_rule).toEqual({ swaps: 3, beat: 1, trailed: 1, even: 1, noAnswer: 0, fromPathPartial: 0, fromOutsidePartial: 1, fromNotCurrent: 0 });
    expect(cells()[10].ahead.own).toEqual({ swaps: 4, beat: 2, trailed: 0, even: 0, noAnswer: 2, fromPathPartial: 0, fromOutsidePartial: 0, fromNotCurrent: 0 });
    expect(cells()[10].close.own).toMatchObject({ swaps: 1, beat: 1 });
    expect(cells()[50].close.stall_rule).toMatchObject({ swaps: 3 });
    expect(r.replay.partialReasons).toEqual({ outside_the_paths_only: 1 });
    expect(r.replay.unavailableReasons).toEqual({ crypto: 1, no_replay_written: 1 });
    // every swap here is at 11:00 ET: the "earlier" buckets hold them all (review L3-10)
    const lh = r.byStamp[LEGACY].lastHour;
    expect(lh).toMatchObject({ swaps: 0, unknown: 0 });
    expect(lh.byTrack.stall_rule.earlier.swaps).toBe(3);
    expect(lh.byTrack.own.earlier.swaps).toBe(5);
  });

  it('owners are labelled by order of appearance, not by id; the fullest cell under FQ-2\'s three rules', () => {
    expect(r.owners.map((o) => o.label)).toEqual(['owner #1', 'owner #2']);
    expect(r.owners[0]).toMatchObject({ finishedGames: 1, swaps: 3 });
    expect(r.owners[0].fullest[LEGACY][10]).toEqual({ cell: 'Behind · stall rule', places: { a: 3, b: 3, c: 2 }, notCurrent: 0, swaps: 3 });
    expect(r.owners[1]).toMatchObject({ finishedGames: 2, battles: 3, swaps: 6 });
    expect(r.owners[1].fullest[LEGACY][10]).toEqual({ cell: 'Ahead · its own', places: { a: 2, b: 2, c: 2 }, notCurrent: 0, swaps: 4 });
    const text = renderSectionCensus(r);
    for (const id of ['owner-zzz', 'owner-aaa', 'b-zz1', 'b-aa2', 'b-aa3', 'b-aa4', 'b-aa5']) expect(text.includes(id), id).toBe(false);
  });

  it('the order of the input changes nothing: labels follow ET date, then battle (review L3-11, L3-17)', () => {
    const reversed = computeSectionCensus({ tapes: [...tapes].reverse() });
    expect(reversed).toEqual(r);
    expect(renderSectionCensus(reversed)).toBe(renderSectionCensus(r));
  });
});

describe('the fullest cell and the spread (review L3-10)', () => {
  it('the fullest cell is the one with the most answered places, not the most swaps; a tie keeps the first in reading order', () => {
    // three own swaps Close with no answer; one own swap Ahead, answered
    const t = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 30, 25), chk(3, '2026-10-14T15:15:20.000Z', 60, 0)], actions: [
      act({ replay: null }), act({ at: '2026-10-14T15:00:06.000Z', replay: null }), act({ at: '2026-10-14T15:00:07.000Z', replay: null }),
      act({ tickSeq: 3, at: '2026-10-14T15:15:05.000Z' }),
    ] });
    const [o] = computeSectionCensus({ tapes: [doc('b-1', t)] }).owners;
    expect(o.fullest[LEGACY][10]).toMatchObject({ cell: 'Ahead · its own', places: { a: 1 }, swaps: 1 });
    // a tie: one answered swap Behind (own) and one Ahead (stall rule); Behind reads first
    const u = tape({ checks: [chk(2, '2026-10-14T15:00:20.000Z', 0, 60), chk(3, '2026-10-14T15:15:20.000Z', 60, 0)], actions: [
      act(), act({ tickSeq: 3, at: '2026-10-14T15:15:05.000Z', mechanism: 'archetype_rotation', exitReason: 'stagnation' }),
    ] });
    const [p] = computeSectionCensus({ tapes: [doc('b-2', u)] }).owners;
    expect(p.fullest[LEGACY][10]).toMatchObject({ cell: 'Behind · its own', places: { a: 1 } });
    expect(placesOf({ beat: 2, trailed: 1, even: 1, fromPathPartial: 1, fromOutsidePartial: 2 })).toEqual({ a: 4, b: 3, c: 1 });
  });

  it('an even count of games takes the mean of the two middles', () => {
    const game = (id, date, n) => doc(id, tape({ etDate: date, actions: Array.from({ length: n }, (_, i) => act({ at: `${date}T15:00:0${i}.000Z` })) }));
    const r = computeSectionCensus({ tapes: [game('b-1', '2026-10-13', 1), game('b-2', '2026-10-14', 2), game('b-3', '2026-10-15', 4), game('b-4', '2026-10-16', 7)] });
    expect(r.perGame).toEqual({ n: 4, least: 1, middle: 3, p90: 7, most: 7, withNoSwap: 0 });
  });
});

describe('the scoring stamp, missing days and whole points', () => {
  it('whole points round half away from zero and never give -0', () => {
    expect([10.4, 10.5, 10.6, -10.5, -10.4, 0.3, -0.3, 0].map(wholePoints)).toEqual([10, 11, 11, -11, -10, 0, 0, 0]);
    expect(Object.is(wholePoints(-0.3), 0)).toBe(true);
    expect(wholePoints(null)).toBe(null);
    expect(wholePoints(Number.NaN)).toBe(null);
  });

  it('the stamp is the battle block\'s stock model route, else legacy', () => {
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: { route: 'corrected', modelId: 'm' } } }))).toBe(CORRECTED);
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: { route: 'unavailable' } } }))).toBe('measured stock model, unavailable');
    expect(stampOf(tape())).toBe(LEGACY);
    // a block with no route is still a stamped battle (BB-13 keeps it apart from legacy); an unknown route is "other"
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: {} } }))).toBe('measured stock model, route not recorded');
    expect(stampOf(tape({ battle: { status: 'completed', stockModel: { route: 'something-else' } } }))).toBe('measured stock model, other');
    expect(stampOf({})).toBe(LEGACY);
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
  const legacy = tape({ etDate: '2026-10-21', checks: [chk(2, '2026-10-21T15:00:20.000Z', 30, 25)], actions: [act({ at: '2026-10-21T15:00:05.000Z' })] });
  const r = computeSectionCensus({ tapes: [doc('b-st1', stamped), doc('b-lg1', legacy)] });

  it('counts finished games and their swaps by stamp', () => {
    expect(r.stamp.finishedGames).toEqual({ [CORRECTED]: 1, [LEGACY]: 1 });
    expect(r.stamp.swaps).toEqual({ [CORRECTED]: 4, [LEGACY]: 1 });
  });

  it('never pools stamps: the gap, the cells, the last hour and each owner\'s fullest cell are per stamp (review L1-4)', () => {
    expect(Object.keys(r.byStamp).sort()).toEqual([LEGACY, CORRECTED].sort());
    expect(r.byStamp[CORRECTED].swaps).toBe(4);
    expect(r.byStamp[LEGACY].swaps).toBe(1);
    expect(r.byStamp[CORRECTED].cells[10].close.own.swaps).toBe(0);
    expect(r.byStamp[CORRECTED].cells[25].close.own.swaps).toBe(4);
    expect(r.byStamp[LEGACY].cells[10].close.own.swaps).toBe(1);
    expect(r.byStamp[LEGACY].cells[25].close.own.swaps).toBe(1);
    expect(r.byStamp[CORRECTED].gap.measured).toBe(4);
    expect(r.byStamp[LEGACY].gap.measured).toBe(1);
    const [o] = r.owners;
    expect(Object.keys(o.fullest).sort()).toEqual([LEGACY, CORRECTED].sort());
    expect(o.fullest[CORRECTED][25]).toMatchObject({ cell: 'Close · its own', places: { a: 4 } });
    expect(o.fullest[LEGACY][25]).toMatchObject({ cell: 'Close · its own', places: { a: 1 } });
    const text = renderSectionCensus(r);
    expect(text).toMatch(new RegExp(`### ${CORRECTED} · Close = within 25\\n- Behind · its own: 0 swaps`));
    expect(text).toMatch(/### legacy \(no stamp\) — 1 measured/);
  });

  it('counts replay results that read 0 at whole points, and the states that move (10.4 moves; 10.6 and -10.5 do not)', () => {
    expect(r.whole).toEqual({ replayReadsZero: 3, replayReadsZeroNotExact: 2, stateMoves: { 10: 2, 25: 0, 50: 0 } });
    const text = renderSectionCensus(r);
    expect(text).toMatch(/results that read 0 at whole points: 3 \(not exactly 0 in hundredths: 2\)/);
    expect(text).toMatch(/state moves if the score gap is read at whole points: within 10: 2 · within 25: 0 · within 50: 0/);
    expect(text).toMatch(/by scoring stamp \(BB-13: never compared across stamps\): /);
    for (const id of ['b-st1', 'b-lg1', 'owner-one']) expect(text.includes(id), id).toBe(false);
  });

  it('a finished game whose final day\'s number is above its written days is missing a day (review L1-8)', () => {
    const day = (date, n, final) => tape({ etDate: date, dayNumber: n, isFinalDay: final, battle: final ? { status: 'completed' } : { status: 'active' }, actions: [] });
    const gappy = [doc('b-g', day('2026-10-13', 1, false)), doc('b-g', day('2026-10-15', 3, true))];
    const whole = [doc('b-w', day('2026-10-13', 1, false)), doc('b-w', day('2026-10-14', 2, true))];
    expect(computeSectionCensus({ tapes: [...gappy, ...whole] }).tapes).toMatchObject({ finishedBattles: 2, finishedMissingADay: 1 });
    // a day whose close pass failed holds no rows: the game is missing it too
    const failed = { ...day('2026-10-14', 2, false), passes: { close: { status: 'failed' } } };
    expect(computeSectionCensus({ tapes: [...whole, doc('b-f', day('2026-10-13', 1, false)), doc('b-f', failed), doc('b-f', day('2026-10-15', 3, true))] }).tapes.finishedMissingADay).toBe(1);
  });
});
