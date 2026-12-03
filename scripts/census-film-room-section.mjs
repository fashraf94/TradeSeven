// scripts/census-film-room-section.mjs
//
// Film Room section, Phase 0 — the READ-ONLY census for the BaggerBomb tab
// (docs/design/20261203_DISCOVERY_PROMPT_FILM_ROOM_SECTION_BAGGERBOMB_TAB.md,
// Part D; report docs/audits/20261203_PHASE0_FILM_ROOM_SECTION.md). It reads
// every stored tape day with ONE collection group query and nothing else (no
// battle, tick or agent document), and prints COUNTS ONLY: owners and battles
// are labelled by order of appearance (ET date, then battle), never by id.
//
// THE COUNTING RULES (each one is the report's Part C, with its citations):
//
//   rows       only tape days whose close pass wrote them (passes.close.status
//              'written'); a flat6 or tournament day is 'skipped_mode' and holds
//              no rows (api/_utils/filmTape/tapeAssemble.js assembleSkippedModeTape).
//   maker      the tape's recorded `mechanism` on the action row, read as five
//              makers: agent_decision is the agent's own swap; archetype_rotation
//              (exitReason stagnation, the only reason that maps to it) is the
//              stall rule; platform_risk_manager and guardrail are the platform;
//              gameplan_meeting is the game plan; anything else is unrecorded.
//              The screen's exitMakerOf folds the stall rule into "platform", so
//              it is not used here.
//   score      the check whose tickSeq is the action's own, and only that one
//              (review L1-1, L1-2: an earlier check is a different frame, and the
//              same tick's evaluation row never carries the opponent). What that
//              check holds differs by stamp (review L1-3): on a legacy battle,
//              the scores captured at the tick's scoring step, before the risk
//              pass and the decision; on a stamped battle, the frame of the
//              tick's last corrected commit, so after the tick's swaps. The gap
//              is the agent's total less the opponent's, in points. No gap, by
//              its reason: the swap is keyed to no tick; its tick has no check
//              row; the check is unscored (a stamped frame without a quote); no
//              opponent score in it (a battle created without one, a tape
//              written before the opponent was copied, or a read that gave
//              none). A swap with no gap takes no game state.
//   state      for a rule R: within R (the gap's size at most R, inclusive) is
//              Close; below it, Behind; above it, Ahead.
//   replay     per swap, by the candle pass's own section rule applied to one
//              action: complete is a gap with no missing input; partial is a
//              replay with a leg but a missing input, split into "no gap", "a
//              sample of either path missing" and "only inputs outside the two
//              paths missing" (the market and sector comparables, the sale's
//              split); unavailable is no replay (crypto, the candle pass still
//              to come, closed, skipped outside its window, or none written) or
//              a replay with no leg. Each cell keeps the two partial kinds
//              apart (FQ-2's three rules read from it). The candle pass's
//              section rule also needs a replay to be current (built from the
//              inputs the tape holds now, by the current logic); a replay that
//              is not is counted apart, as stale or as built by earlier logic,
//              by the candle pass's own test (candlePass.js, BA-31 and BA-38).
//   holding    the sign of replay.gapPoints, in points at the session close:
//              above zero beat holding, below zero trailed, zero is even and
//              counted on its own.
//   last hour  the swap's instant within the 60 minutes before the session's
//              close by the calendar of record (a half day closes early).
//   tempo      the tape's tags: tags.inputs.tempoDesired (one per battle) and
//              the multiplier on the perCheck row of the swap's own tick. No
//              tags section is "not recorded"; a tags section without per-check
//              inputs (the tagger could not tag, or threw) is "unavailable".
//   stamp      the scoring stamp on the tape's battle block (battle.stockModel,
//              present only on a battle stamped with the measured stock model);
//              none is "legacy". BB-13: battles under different stamps are
//              never compared, so everything that reads a score (the gap, the
//              six cells, the last hour, each owner's fullest cell) is counted
//              per stamp, as are finished games and their swaps.
//   days       a finished game whose final day's number is above the count of
//              its written tape days is missing a day, and is counted.
//   whole      the mock-up draws points as whole numbers. Counted apart: replay
//              results that read 0 at whole points (half away from zero), and
//              the swaps whose state moves when the score gap is read at whole
//              points instead of the recorded hundredths (10.4 is Ahead of
//              "within 10" in hundredths, Close at whole points).
//
// READ-ONLY, held by four things, none of them a proof on its own (review
// L2-1, docs/audits/20261203_PHASE0_FILM_ROOM_SECTION_REVIEW.md):
//   1. the B1 census's write-grep gate (imported, never copied:
//      scripts/census-film-room-b1.mjs WRITE_PATTERN): before anything else
//      main() greps this file and the B1 module for a Firestore write call and
//      refuses to run on any match (exit 3). It is a line regex over those two
//      files, not over everything they load. Plain objects and arrays only (the
//      gate would read a Map's or a Set's mutators as writes).
//   2. the handle: `db` is created inside main() and used once, for the one
//      collection group get; a test row counts its uses.
//   3. the core: the other local modules are handed plain data only. One
//      loaded module can write (api/_utils/marketDataCache.js, which
//      candleInputs.js and tapeAssemble.js import for its pure isCryptoSymbol);
//      nothing of it is called, and a test row runs the core with firebase-admin
//      watched and sees no call. firebase-admin is in the module graph through
//      that import; main()'s dynamic import keeps the handle, not the SDK, in main().
//   4. no other read: no battle, tick or agent document.
// Credentials load only inside main(): the B1 census's lookup (the environment,
// this tree's .env.local, then the primary checkout's). The run prints where
// the credential came from and whether FIRESTORE_EMULATOR_HOST is set, by name
// only; values are never printed, the project id included. A failure prints
// only the B1 census's sanitised line (censusErrorLine, imported), with a
// backslash path also removed (errorLineOf). --json writes only a new file in
// a folder that exists, checked before any credential is read.
//
// USAGE (repo root; the founder or a session with the credential):
//   node scripts/census-film-room-section.mjs [--json <path>]
// Those are the only arguments. Anything else (--help included) prints this
// usage and stops before any credential is read: the B1 census's parser
// ignores an unknown argument and runs, which is how this script was once run
// against production by mistake (report, preamble).

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WRITE_PATTERN, writeCallsIn, censusErrorLine, registerNeverPrinted, tapeIdsOf } from './census-film-room-b1.mjs';
import { EXIT_MECHANISMS, CANDLE_SELECTABLE_STATUSES, CANDLE_TERMINAL_STATUSES } from '../src/constants/filmTape.js';
import { sessionFor, toMs } from '../api/_utils/filmTape/tapeTime.js';
import { replayLogicVersionOf, REPLAY_LOGIC_VERSION, replayBuiltFrom, replayBuiltFromV1 } from '../api/_utils/filmTape/candleInputs.js';
import { tapeDocumentBytes, firestoreValueBytes } from '../api/_utils/filmTape/tapeSize.js';
import { TIERED_GAME_MODE, FLAT6_GAME_MODE } from '../src/constants/agentGameModes.js';
import { VALID_TEMPO_VALUES } from '../api/_utils/tempoDialBands.js';

export { WRITE_PATTERN, writeCallsIn, censusErrorLine, registerNeverPrinted };

export const USAGE = 'usage: node scripts/census-film-room-section.mjs [--json <path>]  (reads every tape document once; prints counts only)';

/** The only arguments: none, or --json and a path. Anything else is null: a usage error, decided before any credential is read. */
export function argsOf(argv) {
  const list = Array.isArray(argv) ? argv : [];
  if (list.length === 0) return { json: null };
  if (list.length === 2 && list[0] === '--json' && typeof list[1] === 'string' && list[1] !== '' && !list[1].startsWith('-')) return { json: list[1] };
  return null;
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');

/** The files the gate reads: this script and the B1 census module it imports. */
export const GATED_FILES = Object.freeze(['scripts/census-film-room-section.mjs', 'scripts/census-film-room-b1.mjs']);

// ── the vocabulary ──────────────────────────────────────────────────────────

/** Three provisional rules for where "Close" ends, in points (inclusive). */
export const CLOSE_RULES = Object.freeze([10, 25, 50]);
/** The gap distribution's steps, in points (cumulative: "within N"). */
export const GAP_STEPS = Object.freeze([10, 25, 50, 100]);
export const LAST_HOUR_MS = 60 * 60_000;
export const MAKERS = Object.freeze(['own', 'stall_rule', 'platform', 'gameplan', 'unrecorded']);
/** The two tracks the design draws: "Its own swaps" and "Stall-rule swaps". */
export const TRACKS = Object.freeze(['own', 'stall_rule']);
export const STATES = Object.freeze(['behind', 'close', 'ahead']);
/** The recorded mechanism (EXIT_MECHANISMS' values) read as a maker; any other value is unrecorded. */
export const MAKER_OF_MECHANISM = Object.freeze({
  agent_decision: 'own',
  [EXIT_MECHANISMS.stagnation]: 'stall_rule',
  platform_risk_manager: 'platform',
  guardrail: 'platform',
  gameplan_meeting: 'gameplan',
});
/** The close pass's statuses of record (tapeAssemble.js written and skipped_mode, writeTapeDay.js failed). */
export const CLOSE_STATUSES = Object.freeze(['written', 'skipped_mode', 'failed']);
/** The two stored game modes (src/constants/agentGameModes.js). */
export const GAME_MODES = Object.freeze([TIERED_GAME_MODE, FLAT6_GAME_MODE]);
/** The routes a stamped battle's block records (stockModelRoute's statuses; legacy has no block). */
export const STAMP_ROUTES = Object.freeze(['corrected', 'unavailable']);
const WORDS = Object.freeze({
  own: 'its own', stall_rule: 'stall rule', platform: 'platform', gameplan: 'game plan', unrecorded: 'unrecorded',
  behind: 'Behind', close: 'Close', ahead: 'Ahead',
});

// ── the core (pure) ─────────────────────────────────────────────────────────

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const rows = (v) => (Array.isArray(v) ? v.filter(isObj) : []);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// own keys only: an inherited name (constructor, toString) starts at 0 like any other
export const bump = (o, k, by = 1) => { o[k] = (has(o, k) ? o[k] : 0) + by; };
const round2 = (v) => Math.round(v * 100) / 100;

/**
 * A raw tape string read through its closed vocabulary: a known value prints as
 * itself, a missing one as `missing`, anything else as 'other' (never its text;
 * the B1 census's LC-6 rule, report Part D).
 */
export const vocab = (v, known, missing = '(none)') => (v === undefined || v === null ? missing : typeof v === 'string' && known.includes(v) ? v : 'other');

/** The maker of a swap from its recorded mechanism. */
export function makerOf(action) {
  const m = action?.mechanism;
  return typeof m === 'string' && has(MAKER_OF_MECHANISM, m) ? MAKER_OF_MECHANISM[m] : 'unrecorded';
}

/** Why a swap has no gap: the closed list, in the order they are tested. */
export const NO_GAP_REASONS = Object.freeze([
  'swap_keyed_to_no_tick', 'no_check_for_its_tick', 'its_check_unscored',
  'battle_without_opponent', 'tape_before_opponent_copied', 'opponent_not_recorded',
]);

/**
 * The score at a swap: the check of the swap's own tick, and only that one
 * (only tick rows carry a tickSeq: tapeAssemble.js tickRow; entry and run rows
 * are blankRow's null). `noGap` names why a gap is missing.
 */
export function scoreAtSwap(tape, action) {
  const none = (noGap, own = null) => ({ own, opponent: null, gap: null, noGap });
  if (!Number.isInteger(action?.tickSeq)) return none('swap_keyed_to_no_tick');
  const check = rows(tape?.checks).find((c) => c.tickSeq === action.tickSeq) ?? null;
  if (!check) return none('no_check_for_its_tick');
  if (!isObj(check.scores) || !isNum(check.scores.total)) return none('its_check_unscored');
  const own = check.scores.total;
  const opponent = isNum(check.scores.opponent) ? check.scores.opponent : null;
  if (opponent !== null) return { own, opponent, gap: round2(own - opponent), noGap: null };
  const ob = tape?.score?.opponentBasis;
  return none(ob === 'none' ? 'battle_without_opponent' : ob === undefined ? 'tape_before_opponent_copied' : 'opponent_not_recorded', own);
}

/** Behind, Close or Ahead for a gap under rule `r` (within r, inclusive, is Close); null without a gap. */
export function stateOf(gap, r) {
  if (!isNum(gap)) return null;
  if (Math.abs(gap) <= r) return 'close';
  return gap < 0 ? 'behind' : 'ahead';
}

/** Does a missing replay input name something either path reads (and so the gap's own history)? */
export function readsPaths(name, action) {
  if (typeof name !== 'string') return false;
  if (name === 'lockedPoints' || /^(ghost|bought|replayInputs)\./.test(name)) return true;
  const out = action?.symbolOut;
  const inn = action?.symbolIn;
  if (name === `bars:${out}` || name === `bars:${inn}`) return true;
  if (typeof out === 'string' && name.startsWith(`price:${out}@`)) return true;
  // the bought name's price at the swap instant feeds only the sale's split, never its path
  return typeof inn === 'string' && name.startsWith(`price:${inn}@`) && name !== `price:${inn}@swap`;
}

/**
 * Is a stored replay current, by the candle pass's own test (candlePass.js,
 * BA-31 and BA-38): 'current' (built from the inputs the tape holds now),
 * 'earlier_logic' (an earlier replay logic built it from these same inputs),
 * 'stale' (built from other inputs), or 'unknown' (no session for the date).
 * Null without a replay.
 */
export function currencyOf(tape, action) {
  const r = isObj(action?.replay) ? action.replay : null;
  if (!r) return null;
  const session = sessionFor(tape?.etDate);
  if (!session?.isTradingDay || !isNum(session.closeMs)) return 'unknown';
  if (r.builtFrom === replayBuiltFrom(tape, action, session)) return 'current';
  const versionOnly = replayLogicVersionOf(r.builtFrom) < REPLAY_LOGIC_VERSION && r.builtFrom === replayBuiltFromV1(tape, action, session);
  return versionOnly ? 'earlier_logic' : 'stale';
}

/** A swap's replay coverage, by the candle pass's section rule applied to one action (its currency is counted apart). */
export function replayStateOf(tape, action) {
  const r = isObj(action?.replay) ? action.replay : null;
  if (action?.replayReason === 'crypto_not_supported') return { state: 'unavailable', reason: 'crypto', gap: null, currency: null };
  if (!r) {
    const cs = tape?.passes?.candles?.status;
    const reason = CANDLE_SELECTABLE_STATUSES.includes(cs) ? 'candle_pass_to_come'
      : CANDLE_TERMINAL_STATUSES.includes(cs) ? 'candle_pass_closed'
        : cs === 'skipped' ? 'candle_pass_skipped' : 'no_replay_written';
    return { state: 'unavailable', reason, gap: null, currency: null };
  }
  const gap = isNum(r.gapPoints) ? r.gapPoints : null;
  const missing = Array.isArray(r.missingInputs) ? r.missingInputs.filter((n) => typeof n === 'string') : [];
  const currency = currencyOf(tape, action);
  if (gap !== null && missing.length === 0) return { state: 'complete', reason: null, gap, currency };
  if (gap === null && !isObj(r.ghost) && !isObj(r.bought)) return { state: 'unavailable', reason: 'no_leg_built', gap: null, currency };
  const reason = gap === null ? 'no_gap' : missing.some((n) => readsPaths(n, action)) ? 'a_path_sample_missing' : 'outside_the_paths_only';
  return { state: 'partial', reason, gap, currency };
}

/** Beat holding, trailed or even from a gap in points; null without one. */
export function verdictOf(gap) {
  if (!isNum(gap)) return null;
  return gap > 0 ? 'beat' : gap < 0 ? 'trailed' : 'even';
}

/** A number in whole points, as the mock-up draws it: half away from zero, never -0. Null for a non-number. */
export function wholePoints(v) {
  if (!isNum(v)) return null;
  const w = Math.sign(v) * Math.round(Math.abs(v));
  return w === 0 ? 0 : w;
}

/** The scoring stamp on a tape's battle block: the measured stock model's route, else legacy. */
export function stampOf(tape) {
  const sm = isObj(tape?.battle) && isObj(tape.battle.stockModel) ? tape.battle.stockModel : null;
  return sm ? `measured stock model, ${vocab(sm.route, STAMP_ROUTES, 'route not recorded')}` : 'legacy (no stamp)';
}

/** Is the swap inside the session's last hour (calendar of record; the replay's close as a fallback)? Null when unknowable. */
export function inLastHour(etDate, at, closeAtFallback = null) {
  const atMs = toMs(at);
  if (atMs === null) return null;
  const s = sessionFor(etDate);
  const close = isNum(s?.closeMs) ? s.closeMs : toMs(closeAtFallback);
  if (!isNum(close)) return null;
  return atMs >= close - LAST_HOUR_MS && atMs <= close;
}

/** The tempo at a swap from the tape's tags. */
export function tempoAtSwap(tape, action) {
  if (!isObj(tape?.tags)) return { desired: 'tags not recorded', multiplier: 'tags not recorded' };
  const inputs = isObj(tape.tags.inputs) ? tape.tags.inputs : null;
  // the tagger ran but could not tag ({ archetypeCodeId } only) or threw (inputs null): tapeTags.js
  if (!inputs || !Array.isArray(inputs.perCheck)) return { desired: 'tags unavailable', multiplier: 'tags unavailable' };
  const desired = vocab(inputs.tempoDesired, VALID_TEMPO_VALUES, 'none (standard by default)');
  const pc = Number.isInteger(action?.tickSeq) ? rows(inputs.perCheck).find((p) => p.tickSeq === action.tickSeq) : null;
  return { desired, multiplier: pc && isNum(pc.tempoMultiplier) ? `x${pc.tempoMultiplier}` : 'no row for the swap tick' };
}

const blankCell = () => ({ swaps: 0, beat: 0, trailed: 0, even: 0, noAnswer: 0, fromPathPartial: 0, fromOutsidePartial: 0, fromNotCurrent: 0 });
/** One swap into a cell: its verdict, and where an answer came from (FQ-2 reads the partial kinds apart). */
const tally = (cell, s) => {
  cell.swaps += 1;
  if (s.verdict === null) { cell.noAnswer += 1; return; }
  cell[s.verdict] += 1;
  if (s.replay.reason === 'a_path_sample_missing') cell.fromPathPartial += 1;
  if (s.replay.reason === 'outside_the_paths_only') cell.fromOutsidePartial += 1;
  if (s.replay.currency !== null && s.replay.currency !== 'current') cell.fromNotCurrent += 1;
};
const blankGrid = () => Object.fromEntries(STATES.map((st) => [st, Object.fromEntries(TRACKS.map((t) => [t, blankCell()]))]));
const blankGap = () => ({ measured: 0, within: Object.fromEntries(GAP_STEPS.map((n) => [n, 0])), beyond: 0, behind: 0, ahead: 0, level: 0 });
const blankLastHour = () => ({ swaps: 0, unknown: 0, cell: blankCell(), byTrack: Object.fromEntries(TRACKS.map((t) => [t, { lastHour: blankCell(), earlier: blankCell() }])) });
/** Everything that reads a score, for one scoring stamp (BB-13: never compared across stamps). */
const blankStamp = (closeRules) => ({ swaps: 0, gap: blankGap(), cells: Object.fromEntries(closeRules.map((r) => [r, blankGrid()])), lastHour: blankLastHour() });
/** The middle of a sorted list of numbers (the mean of the two middles for an even count). */
const middleOf = (sorted) => (sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : null);
const spread = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return { n: s.length, least: s.length ? s[0] : null, middle: middleOf(s), p90: s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)] : null, most: s.length ? s[s.length - 1] : null };
};
/**
 * The places a cell fills under FQ-2's three rules, lettered as the report's
 * FQ-2: (a) a complete replay only, (b) also a partial one missing only inputs
 * outside the two paths, (c) any replay with a gap.
 */
export const placesOf = (cell) => {
  const any = cell.beat + cell.trailed + cell.even;
  return { a: any - cell.fromPathPartial - cell.fromOutsidePartial, b: any - cell.fromPathPartial, c: any };
};

/**
 * The census over plain tape documents.
 *
 * @param {object} p
 * @param {{ path: string, data: object }[]} p.tapes  every stored tape document, with its path
 * @param {number[]} [p.closeRules]
 */
export function computeSectionCensus({ tapes, closeRules = CLOSE_RULES }) {
  const out = {
    tapes: { read: 0, invalidPath: 0, byCloseStatus: {}, written: 0, writtenByMode: {}, etDates: 0, battles: 0, finishedBattles: 0, finishedMissingADay: 0, owners: 0 },
    size: { tapeBytes: null, gameSummaryBytes: null },
    swaps: { total: 0, byMaker: {} },
    replay: { byState: {}, partialReasons: {}, unavailableReasons: {}, currency: {} },
    noGap: { withGap: 0, without: 0, reasons: {} },
    byStamp: {},
    perGame: null,
    tempo: { desired: {}, multiplier: {} },
    stamp: { finishedGames: {}, swaps: {} },
    whole: { replayReadsZero: 0, replayReadsZeroNotExact: 0, stateMoves: Object.fromEntries(closeRules.map((r) => [r, 0])) },
    owners: [],
  };
  const ownerLabel = {};
  const battleLabel = {};
  const label = (map, id, prefix) => { if (!has(map, id)) map[id] = `${prefix} #${Object.keys(map).length + 1}`; return map[id]; };

  const valid = [];
  for (const t of Array.isArray(tapes) ? tapes : []) {
    out.tapes.read += 1;
    const ids = tapeIdsOf(t?.path);
    if (!ids || !isObj(t?.data)) { out.tapes.invalidPath += 1; continue; }
    valid.push({ ...ids, data: t.data });
  }
  // order of appearance: ET date, then battle (Firestore returns a collection group by path, battle first)
  valid.sort((a, b) => (a.etDate < b.etDate ? -1 : a.etDate > b.etDate ? 1 : (a.battleId < b.battleId ? -1 : a.battleId > b.battleId ? 1 : 0)));
  for (const v of valid) bump(out.tapes.byCloseStatus, vocab(v.data.passes?.close?.status, CLOSE_STATUSES, 'none'));
  const written = valid.filter((v) => v.data.passes?.close?.status === 'written');

  const days = {};
  const games = {};
  const owners = {};
  const tapeBytes = [];
  const stampBlock = (stamp) => { if (!has(out.byStamp, stamp)) out.byStamp[stamp] = blankStamp(closeRules); return out.byStamp[stamp]; };
  for (const v of written) {
    const tape = v.data;
    out.tapes.written += 1;
    bump(out.tapes.writtenByMode, vocab(tape.gameMode, GAME_MODES));
    days[v.etDate] = true;
    tapeBytes.push(tapeDocumentBytes(tape));
    const battle = label(battleLabel, v.battleId, 'battle');
    const owner = label(ownerLabel, typeof tape.ownerId === 'string' && tape.ownerId ? tape.ownerId : '(not recorded)', 'owner');
    if (!has(owners, owner)) owners[owner] = { label: owner, battles: {}, swaps: 0, grids: {} };
    const o = owners[owner];
    o.battles[battle] = true;
    if (!has(games, battle)) games[battle] = { owner, finished: false, swaps: 0, writtenDays: 0, finalDayNumber: null, summary: { result: null, final: null, stamp: null, dates: [], swaps: [], lines: [] } };
    const g = games[battle];
    const stamp = stampOf(tape);
    const sb = stampBlock(stamp);
    if (!has(o.grids, stamp)) o.grids[stamp] = Object.fromEntries(closeRules.map((r) => [r, blankGrid()]));
    g.stamp = stamp;
    g.summary.stamp = stamp;
    g.summary.dates.push(v.etDate);
    g.writtenDays += 1;
    if (tape.isFinalDay === true && Number.isInteger(tape.dayNumber)) g.finalDayNumber = tape.dayNumber;
    if (tape.battle?.status === 'completed') {
      g.finished = true;
      g.summary.result = tape.battle?.result?.value ?? null;
      g.summary.final = isObj(tape.battle?.final) ? { total: tape.battle.final.total ?? null, opponent: tape.battle.final.opponent ?? null } : null;
    }
    // the strip's small picture: the two score lines, one point per scored check
    for (const c of rows(tape.checks)) {
      if (isObj(c.scores) && isNum(c.scores.total)) g.summary.lines.push({ at: c.at ?? null, own: c.scores.total, opponent: isNum(c.scores.opponent) ? c.scores.opponent : null });
    }

    for (const a of rows(tape.actions)) {
      const maker = makerOf(a);
      const score = scoreAtSwap(tape, a);
      const replay = replayStateOf(tape, a);
      const verdict = verdictOf(replay.gap);
      const s = { maker, score, replay, verdict };
      out.swaps.total += 1;
      bump(out.swaps.byMaker, maker);
      g.swaps += 1;
      o.swaps += 1;
      sb.swaps += 1;

      bump(out.replay.byState, replay.state);
      if (replay.state === 'partial') bump(out.replay.partialReasons, replay.reason);
      if (replay.state === 'unavailable') bump(out.replay.unavailableReasons, replay.reason);
      if (replay.currency !== null) bump(out.replay.currency, replay.currency);

      if (score.gap === null) { out.noGap.without += 1; bump(out.noGap.reasons, score.noGap); } else {
        out.noGap.withGap += 1;
        const gp = sb.gap;
        gp.measured += 1;
        const size = Math.abs(score.gap);
        for (const n of GAP_STEPS) if (size <= n) gp.within[n] += 1;
        if (size > GAP_STEPS[GAP_STEPS.length - 1]) gp.beyond += 1;
        if (score.gap < 0) gp.behind += 1; else if (score.gap > 0) gp.ahead += 1; else gp.level += 1;
      }

      if (TRACKS.includes(maker)) {
        for (const r of closeRules) {
          const st = stateOf(score.gap, r);
          if (st === null) continue;
          tally(sb.cells[r][st][maker], s);
          tally(o.grids[stamp][r][st][maker], s);
          if (stateOf(wholePoints(score.gap), r) !== st) out.whole.stateMoves[r] += 1;
        }
      }
      if (replay.gap !== null && wholePoints(replay.gap) === 0) {
        out.whole.replayReadsZero += 1;
        if (replay.gap !== 0) out.whole.replayReadsZeroNotExact += 1;
      }

      const lh = inLastHour(v.etDate, a.at, a.replay?.closeAt);
      if (lh === null) sb.lastHour.unknown += 1;
      if (lh === true) { sb.lastHour.swaps += 1; tally(sb.lastHour.cell, s); }
      if (TRACKS.includes(maker) && lh !== null) tally(sb.lastHour.byTrack[maker][lh ? 'lastHour' : 'earlier'], s);

      const tempo = tempoAtSwap(tape, a);
      bump(out.tempo.desired, tempo.desired);
      bump(out.tempo.multiplier, tempo.multiplier);

      g.summary.swaps.push({ at: a.at ?? null, tickSeq: Number.isInteger(a.tickSeq) ? a.tickSeq : null, maker, own: score.own, opponent: score.opponent, gap: replay.gap, replayState: replay.state, lastHour: lh, tempo: tempo.desired });
    }
  }

  const finished = Object.values(games).filter((g) => g.finished);
  out.tapes.etDates = Object.keys(days).length;
  out.tapes.battles = Object.keys(games).length;
  out.tapes.finishedBattles = finished.length;
  out.tapes.finishedMissingADay = finished.filter((g) => g.finalDayNumber !== null && g.finalDayNumber > g.writtenDays).length;
  out.tapes.owners = Object.keys(owners).length;
  out.size.tapeBytes = spread(tapeBytes);
  out.size.gameSummaryBytes = spread(finished.map((g) => firestoreValueBytes(g.summary)));
  out.perGame = { ...spread(finished.map((g) => g.swaps)), withNoSwap: finished.filter((g) => g.swaps === 0).length };
  for (const g of finished) { bump(out.stamp.finishedGames, g.stamp); bump(out.stamp.swaps, g.stamp, g.swaps); }

  for (const o of Object.values(owners)) {
    const mine = finished.filter((g) => g.owner === o.label);
    const fullest = {};
    for (const [stamp, grids] of Object.entries(o.grids)) {
      fullest[stamp] = {};
      for (const r of closeRules) {
        let best = null;
        for (const st of STATES) {
          for (const t of TRACKS) {
            const c = grids[r][st][t];
            const p = placesOf(c);
            if (best === null || p.c > best.places.c) best = { cell: `${WORDS[st]} · ${WORDS[t]}`, places: p, notCurrent: c.fromNotCurrent, swaps: c.swaps };
          }
        }
        fullest[stamp][r] = best;
      }
    }
    out.owners.push({ label: o.label, finishedGames: mine.length, battles: Object.keys(o.battles).length, swaps: o.swaps, fullest });
  }
  return out;
}

/** The census as text: counts only, labels by order. */
export function renderSectionCensus(r) {
  const kv = (o) => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([k, n]) => `${k}: ${n}`).join(' · ') || '—';
  const cellText = (c) => `${c.swaps} swaps · beat ${c.beat} · trailed ${c.trailed} · even ${c.even} · no answer ${c.noAnswer} (answered from a partial replay, a path sample missing: ${c.fromPathPartial}; only inputs outside the paths missing: ${c.fromOutsidePartial}; from a replay not current: ${c.fromNotCurrent})`;
  const sp = (x, unit = '') => (x && x.n ? `least ${x.least}${unit} · middle ${x.middle}${unit} · p90 ${x.p90}${unit} · most ${x.most}${unit} (of ${x.n})` : 'none');
  const stamps = Object.keys(r.byStamp).sort();
  const L = [];
  L.push('# Film Room section census (read-only)');
  L.push('');
  L.push(`## 1. tapes — documents read ${r.tapes.read} (close status: ${kv(r.tapes.byCloseStatus)}; invalid paths ${r.tapes.invalidPath})`);
  L.push(`written tape days ${r.tapes.written} (by mode: ${kv(r.tapes.writtenByMode)}) · ET dates ${r.tapes.etDates} · taped battles ${r.tapes.battles} · finished taped battles ${r.tapes.finishedBattles} (missing a taped day: ${r.tapes.finishedMissingADay}) · owners ${r.tapes.owners}`);
  L.push(`a written tape day's estimated size, bytes: ${sp(r.size.tapeBytes)}`);
  L.push(`a finished game's summary (result, stamp, dates, swaps, the two score lines), estimated bytes: ${sp(r.size.gameSummaryBytes)}`);
  L.push(`finished taped games by scoring stamp (BB-13: never compared across stamps): ${kv(r.stamp.finishedGames)} · their swaps: ${kv(r.stamp.swaps)}`);
  L.push('');
  L.push(`## 2. swaps — ${r.swaps.total} · by maker: ${kv(r.swaps.byMaker)}`);
  L.push(`## 3. replay coverage — ${kv(r.replay.byState)}`);
  L.push(`   partial, why: ${kv(r.replay.partialReasons)}`);
  L.push(`   unavailable, why: ${kv(r.replay.unavailableReasons)}`);
  L.push(`   stored replays by currency (the candle pass's test; only current ones count toward its complete): ${kv(r.replay.currency)}`);
  L.push(`   results that read 0 at whole points: ${r.whole.replayReadsZero} (not exactly 0 in hundredths: ${r.whole.replayReadsZeroNotExact})`);
  L.push(`## 4. no gap at the swap (the score of its own tick, both sides) — ${r.noGap.without} of ${r.swaps.total} · why: ${kv(r.noGap.reasons)}`);
  L.push(`## 5. the gap between the two scores at a swap, per scoring stamp (cumulative, inclusive)`);
  for (const st of stamps) {
    const gp = r.byStamp[st].gap;
    L.push(`### ${st} — ${gp.measured} measured`);
    L.push(`   ${Object.entries(gp.within).map(([n, c]) => `within ${n}: ${c}`).join(' · ')} · beyond ${GAP_STEPS[GAP_STEPS.length - 1]}: ${gp.beyond}`);
    L.push(`   the agent behind ${gp.behind} · ahead ${gp.ahead} · level ${gp.level}`);
  }
  L.push('## 6. the six cells, per scoring stamp, for three provisional rules for Close (within N points, inclusive)');
  L.push(`   swaps whose state moves if the score gap is read at whole points: ${Object.entries(r.whole.stateMoves).map(([n, c]) => `within ${n}: ${c}`).join(' · ')}`);
  for (const st of stamps) {
    for (const [rule, grid] of Object.entries(r.byStamp[st].cells)) {
      L.push(`### ${st} · Close = within ${rule}`);
      for (const s of STATES) for (const t of TRACKS) L.push(`- ${WORDS[s]} · ${WORDS[t]}: ${cellText(grid[s][t])}`);
    }
  }
  L.push(`## 7. swaps a finished game — ${sp(r.perGame)} · games with no swap ${r.perGame.withNoSwap}`);
  L.push('## 8. swaps in the session\'s last hour, per scoring stamp');
  for (const st of stamps) {
    const lh = r.byStamp[st].lastHour;
    L.push(`### ${st} — ${lh.swaps} of ${r.byStamp[st].swaps} (time unknown ${lh.unknown}) · ${cellText(lh.cell)}`);
    for (const t of TRACKS) {
      L.push(`   ${WORDS[t]}, last hour: ${cellText(lh.byTrack[t].lastHour)}`);
      L.push(`   ${WORDS[t]}, earlier: ${cellText(lh.byTrack[t].earlier)}`);
    }
  }
  L.push(`## 9. tempo at swaps — desired: ${kv(r.tempo.desired)}`);
  L.push(`   multiplier at the swap's tick: ${kv(r.tempo.multiplier)}`);
  L.push('## 10. each owner, by order of appearance (finished taped games · swaps · per stamp, the fullest of the six cells: places filled under FQ-2 (a) a complete replay only, (b) also a partial one missing only inputs outside the paths, (c) any replay with a gap)');
  for (const o of r.owners) {
    L.push(`- ${o.label}: games ${o.finishedGames} (taped battles ${o.battles}) · swaps ${o.swaps}`);
    for (const st of Object.keys(o.fullest).sort()) {
      const f = Object.entries(o.fullest[st]).map(([rule, c]) => `within ${rule}: ${c.cell} (a) ${c.places.a} (b) ${c.places.b} (c) ${c.places.c} (not current ${c.notCurrent}; ${c.swaps} swaps)`).join(' | ');
      L.push(`  - ${st}: ${f}`);
    }
  }
  return L.join('\n');
}

/** The --json file's text: the census result as it is, counts and order labels only. */
export const jsonOf = (result) => `${JSON.stringify(result, null, 2)}\n`;

/** The gate's refusal over the gated files' texts (`read(rel)` gives one), or null when no line matches a write call. */
export function gateRefusal(read, files = GATED_FILES) {
  for (const rel of files) {
    const hits = writeCallsIn(read(rel));
    if (hits.length) return `write-grep gate: ${rel} has ${hits.length} line(s) matching a write call (${hits.map(([n]) => n).join(', ')}) — refusing to run`;
  }
  return null;
}

// ── main (credentials and reads live only here) ─────────────────────────────

function parseEnvText(text) {
  const out = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!m) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

/**
 * The B1 census's lookup order: the environment, this tree's .env.local, then
 * the primary checkout's. `from` names where each value came from (a place,
 * never the value), so the run can say which credential it used.
 */
function loadEnv() {
  const files = [[path.join(REPO, '.env.local'), 'this tree\'s .env.local']];
  const parts = REPO.split(path.sep);
  const i = parts.lastIndexOf('worktrees');
  if (i >= 1 && parts[i - 1] === '.claude') files.push([path.join(parts.slice(0, i - 1).join(path.sep) || path.sep, '.env.local'), 'the primary checkout\'s .env.local']);
  const env = {};
  const from = {};
  for (const [f, place] of files) {
    if (!existsSync(f)) continue;
    for (const [k, v] of Object.entries(parseEnvText(readFileSync(f, 'utf8')))) if (env[k] === undefined) { env[k] = v; from[k] = place; }
  }
  for (const [k, v] of Object.entries(process.env)) if (v) { env[k] = v; from[k] = 'the environment'; }
  return { env, from };
}

/**
 * Why a --json path cannot be used, or null. It must name a new file in a
 * folder that exists: checked before any credential is read, and written with
 * the 'wx' flag, so the census never replaces a file (.env.local, say). The
 * reason never repeats the path.
 */
export function jsonTargetProblem(p, exists = existsSync) {
  const abs = path.resolve(p);
  if (exists(abs)) return 'the --json file already exists (the census writes only a new file); give a new name';
  if (!exists(path.dirname(abs))) return 'the --json file\'s folder does not exist';
  return null;
}

/**
 * The B1 census's sanitised failure line, with any word holding a backslash
 * also removed: B1's path rule takes only forward slashes, and Node echoes a
 * Windows path as typed (a user name in it included).
 */
export const errorLineOf = (err) => censusErrorLine(err).replace(/\S*\\\S*/g, '[path]');

function stop(message, code = 2) {
  console.error(`STOP: ${message}`);
  process.exit(code);
}

async function main() {
  // THE GATE, before anything else: no credential is read and no read is made if it trips.
  const refusal = gateRefusal((rel) => readFileSync(path.join(REPO, rel), 'utf8'));
  if (refusal) stop(refusal, 3);
  console.log(`[census-section] gate: ${GATED_FILES.join(', ')} — no write call`);
  const args = argsOf(process.argv.slice(2));
  if (!args) stop(USAGE, 2);
  const jsonProblem = args.json ? jsonTargetProblem(args.json) : null;
  if (jsonProblem) stop(jsonProblem, 2);
  const { env, from } = loadEnv();
  let sa = null;
  let source = null;
  try { sa = env.FIREBASE_ADMIN_CREDENTIALS ? JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS) : null; } catch { sa = null; }
  if (sa) source = from.FIREBASE_ADMIN_CREDENTIALS;
  if (!sa && env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    sa = { project_id: env.FIREBASE_PROJECT_ID, client_email: env.FIREBASE_CLIENT_EMAIL, private_key: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') };
    source = from.FIREBASE_PRIVATE_KEY;
  }
  if (!sa || typeof sa.private_key !== 'string') stop('no Firebase service account (checked the environment, this tree\'s .env.local, then the primary checkout\'s; value not printed)');
  // where the credential came from and which Firestore it reaches, by name only (the SDK honours an emulator host from the process environment alone)
  console.log(`[census-section] credential: from ${source} (value not printed) · target: ${process.env.FIRESTORE_EMULATOR_HOST ? 'the emulator (FIRESTORE_EMULATOR_HOST is set; value not printed)' : 'the service account\'s project (FIRESTORE_EMULATOR_HOST is not set)'}`);
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  registerNeverPrinted([sa.project_id, sa.client_email, sa.private_key_id, sa.client_id]);
  const db = getFirestore(initializeApp({ credential: cert(sa) }, 'census-film-room-section'));

  const snap = await db.collectionGroup('tape').get();
  const tapes = snap.docs.map((d) => ({ path: d.ref.path, data: d.data() }));
  console.log(`[census-section] tape documents read: ${tapes.length}`);
  const result = computeSectionCensus({ tapes });
  console.log(renderSectionCensus(result));
  if (args.json) writeFileSync(args.json, jsonOf(result), { flag: 'wx' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => { console.error(`[census-section] failed: ${errorLineOf(err)}`); process.exit(1); });
}
