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
//   score      the check whose tickSeq is the action's own (its scores are
//              captured at the tick's scoring step, before the risk pass and the
//              decision); an action with no tickSeq takes the last scored check
//              at or before its instant, and is counted as such. The gap is
//              the agent's total less the opponent's, in points. No opponent
//              score (a battle created without one, a check rebuilt from its
//              entry, a tape written before the opponent was copied) gives no
//              gap, and the swap takes no game state.
//   state      for a rule R: within R (the gap's size at most R, inclusive) is
//              Close; below it, Behind; above it, Ahead.
//   replay     per swap, by the candle pass's own section rule applied to one
//              action: complete is a gap with no missing input; partial is a
//              replay with a leg but a missing input, split into "no gap", "a
//              sample of either path missing" and "only inputs outside the two
//              paths missing" (the market and sector comparables, the sale's
//              split); unavailable is no replay (crypto, the candle pass still
//              to come, closed, or none written) or a replay with no leg.
//   holding    the sign of replay.gapPoints, in points at the session close:
//              above zero beat holding, below zero trailed, zero is even and
//              counted on its own.
//   last hour  the swap's instant within the 60 minutes before the session's
//              close by the calendar of record (a half day closes early).
//   tempo      the tape's tags: tags.inputs.tempoDesired (one per battle) and
//              the multiplier on the perCheck row of the swap's own tick.
//   stamp      the scoring stamp on the tape's battle block (battle.stockModel,
//              present only on a battle stamped with the measured stock model);
//              none is "legacy". BB-13: battles under different stamps are
//              never compared, so finished games and their swaps are counted
//              by stamp.
//   whole      the mock-up draws points as whole numbers. Counted apart: replay
//              results that read 0 at whole points (half away from zero), and
//              the swaps whose state moves when the score gap is read at whole
//              points instead of the recorded hundredths (10.4 is Ahead of
//              "within 10" in hundredths, Close at whole points).
//
// READ-ONLY BY CONSTRUCTION, behind the B1 census's write-grep gate (imported,
// never copied: scripts/census-film-room-b1.mjs WRITE_PATTERN): before
// anything else main() greps this file and the B1 module it imports for a
// Firestore write call and refuses to run on any match (exit 3). The only
// Firestore access is one collection group get. Plain objects and arrays only
// (the gate would read a Map's or a Set's mutators as writes). The other local
// modules are handed plain data only; the Firestore handle is created inside
// main() from a dynamic import and never leaves it.
// scripts/census-film-room-section.test.js runs the gate and the core on
// fixture tapes. Credentials load only inside main(): the B1 census's lookup
// (the environment, this tree's .env.local, then the primary checkout's);
// values are never printed, the project id included, and a failure prints only
// the B1 census's sanitised line (censusErrorLine, imported).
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
import { replayLogicVersionOf, REPLAY_LOGIC_VERSION } from '../api/_utils/filmTape/candleInputs.js';
import { tapeDocumentBytes, firestoreValueBytes } from '../api/_utils/filmTape/tapeSize.js';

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
const WORDS = Object.freeze({
  own: 'its own', stall_rule: 'stall rule', platform: 'platform', gameplan: 'game plan', unrecorded: 'unrecorded',
  behind: 'Behind', close: 'Close', ahead: 'Ahead',
});

// ── the core (pure) ─────────────────────────────────────────────────────────

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const rows = (v) => (Array.isArray(v) ? v.filter(isObj) : []);
const bump = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };
const round2 = (v) => Math.round(v * 100) / 100;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** The maker of a swap from its recorded mechanism. */
export function makerOf(action) {
  const m = action?.mechanism;
  return typeof m === 'string' && has(MAKER_OF_MECHANISM, m) ? MAKER_OF_MECHANISM[m] : 'unrecorded';
}

/**
 * The score at a swap: the check of the swap's own tick, else the last scored
 * check at or before its instant. `noOpponent` names why a gap is missing.
 */
export function scoreAtSwap(tape, action) {
  const scored = rows(tape?.checks).filter((c) => isObj(c.scores) && isNum(c.scores.total));
  let check = null;
  let basis = 'none';
  if (Number.isInteger(action?.tickSeq)) {
    check = scored.find((c) => c.tickSeq === action.tickSeq) ?? null;
    if (check) basis = 'same_tick';
  }
  if (!check) {
    const atMs = toMs(action?.at);
    if (atMs !== null) {
      for (const c of scored) {
        const ms = toMs(c.at);
        if (ms !== null && ms <= atMs && (check === null || ms >= toMs(check.at))) check = c;
      }
    }
    if (check) basis = 'earlier_check';
  }
  if (!check) return { basis, own: null, opponent: null, gap: null, noOpponent: 'no_scored_check' };
  const own = check.scores.total;
  const opponent = isNum(check.scores.opponent) ? check.scores.opponent : null;
  if (opponent !== null) return { basis, own, opponent, gap: round2(own - opponent), noOpponent: null };
  const ob = tape?.score?.opponentBasis;
  const noOpponent = ob === 'none' ? 'battle_without_opponent'
    : ob === undefined ? 'tape_before_opponent_copied'
      : check.rowSource === 'entry' ? 'check_rebuilt_from_entry' : 'not_recorded';
  return { basis, own, opponent: null, gap: null, noOpponent };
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

/** A swap's replay coverage, by the candle pass's section rule applied to one action. */
export function replayStateOf(tape, action) {
  const r = isObj(action?.replay) ? action.replay : null;
  if (action?.replayReason === 'crypto_not_supported') return { state: 'unavailable', reason: 'crypto', gap: null, outdated: false };
  if (!r) {
    const cs = tape?.passes?.candles?.status;
    const reason = CANDLE_SELECTABLE_STATUSES.includes(cs) ? 'candle_pass_to_come'
      : CANDLE_TERMINAL_STATUSES.includes(cs) ? 'candle_pass_closed' : 'no_replay_written';
    return { state: 'unavailable', reason, gap: null, outdated: false };
  }
  const gap = isNum(r.gapPoints) ? r.gapPoints : null;
  const missing = Array.isArray(r.missingInputs) ? r.missingInputs.filter((n) => typeof n === 'string') : [];
  const outdated = replayLogicVersionOf(r.builtFrom) < REPLAY_LOGIC_VERSION;
  if (gap !== null && missing.length === 0) return { state: 'complete', reason: null, gap, outdated };
  if (gap === null && !isObj(r.ghost) && !isObj(r.bought)) return { state: 'unavailable', reason: 'no_leg_built', gap: null, outdated };
  const reason = gap === null ? 'no_gap' : missing.some((n) => readsPaths(n, action)) ? 'a_path_sample_missing' : 'outside_the_paths_only';
  return { state: 'partial', reason, gap, outdated };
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
  return sm && typeof sm.route === 'string' && sm.route ? `measured stock model, ${sm.route}` : 'legacy (no stamp)';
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
  const inputs = isObj(tape?.tags?.inputs) ? tape.tags.inputs : null;
  if (!inputs || !Array.isArray(inputs.perCheck)) return { desired: 'tags not recorded', multiplier: 'tags not recorded' };
  const desired = typeof inputs.tempoDesired === 'string' ? inputs.tempoDesired : 'none (standard by default)';
  const pc = Number.isInteger(action?.tickSeq) ? rows(inputs.perCheck).find((p) => p.tickSeq === action.tickSeq) : null;
  return { desired, multiplier: pc && isNum(pc.tempoMultiplier) ? `x${pc.tempoMultiplier}` : 'no row for the swap tick' };
}

const blankCell = () => ({ swaps: 0, beat: 0, trailed: 0, even: 0, noAnswer: 0, answeredFromPartial: 0 });
const tally = (cell, s) => {
  cell.swaps += 1;
  if (s.verdict === null) { cell.noAnswer += 1; return; }
  cell[s.verdict] += 1;
  if (s.replay.state === 'partial') cell.answeredFromPartial += 1;
};
const blankGrid = () => Object.fromEntries(STATES.map((st) => [st, Object.fromEntries(TRACKS.map((t) => [t, blankCell()]))]));
/** The middle of a sorted list of numbers (the mean of the two middles for an even count). */
const middleOf = (sorted) => (sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : null);
const spread = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return { n: s.length, least: s.length ? s[0] : null, middle: middleOf(s), p90: s.length ? s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)] : null, most: s.length ? s[s.length - 1] : null };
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
    tapes: { read: 0, invalidPath: 0, byCloseStatus: {}, written: 0, writtenByMode: {}, etDates: 0, battles: 0, finishedBattles: 0, owners: 0 },
    size: { tapeBytes: null, gameSummaryBytes: null },
    swaps: { total: 0, byMaker: {} },
    replay: { byState: {}, partialReasons: {}, unavailableReasons: {}, builtByEarlierLogic: 0 },
    opponent: { withGap: 0, without: 0, withoutReasons: {}, checkBasis: {} },
    gap: { measured: 0, within: Object.fromEntries(GAP_STEPS.map((n) => [n, 0])), beyond: 0, behind: 0, ahead: 0, level: 0 },
    cells: Object.fromEntries(closeRules.map((r) => [r, blankGrid()])),
    perGame: null,
    lastHour: { swaps: 0, unknown: 0, cell: blankCell(), byTrack: Object.fromEntries(TRACKS.map((t) => [t, { lastHour: blankCell(), earlier: blankCell() }])) },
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
    bump(out.tapes.byCloseStatus, t.data.passes?.close?.status ?? 'none');
    valid.push({ ...ids, data: t.data });
  }
  valid.sort((a, b) => (a.etDate < b.etDate ? -1 : a.etDate > b.etDate ? 1 : (a.battleId < b.battleId ? -1 : a.battleId > b.battleId ? 1 : 0)));
  const written = valid.filter((v) => v.data.passes?.close?.status === 'written');

  const days = {};
  const games = {};
  const owners = {};
  const tapeBytes = [];
  for (const v of written) {
    const tape = v.data;
    out.tapes.written += 1;
    bump(out.tapes.writtenByMode, typeof tape.gameMode === 'string' ? tape.gameMode : '(none)');
    days[v.etDate] = true;
    tapeBytes.push(tapeDocumentBytes(tape));
    const battle = label(battleLabel, v.battleId, 'battle');
    const owner = label(ownerLabel, typeof tape.ownerId === 'string' && tape.ownerId ? tape.ownerId : '(not recorded)', 'owner');
    if (!has(owners, owner)) owners[owner] = { label: owner, battles: {}, swaps: 0, grids: Object.fromEntries(closeRules.map((r) => [r, blankGrid()])) };
    const o = owners[owner];
    o.battles[battle] = true;
    if (!has(games, battle)) games[battle] = { owner, finished: false, swaps: 0, summary: { result: null, final: null, swaps: [], lines: [] } };
    const g = games[battle];
    g.stamp = stampOf(tape);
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

      bump(out.replay.byState, replay.state);
      if (replay.state === 'partial') bump(out.replay.partialReasons, replay.reason);
      if (replay.state === 'unavailable') bump(out.replay.unavailableReasons, replay.reason);
      if (replay.outdated) out.replay.builtByEarlierLogic += 1;

      bump(out.opponent.checkBasis, score.basis);
      if (score.gap === null) { out.opponent.without += 1; bump(out.opponent.withoutReasons, score.noOpponent); } else {
        out.opponent.withGap += 1;
        out.gap.measured += 1;
        const size = Math.abs(score.gap);
        for (const n of GAP_STEPS) if (size <= n) out.gap.within[n] += 1;
        if (size > GAP_STEPS[GAP_STEPS.length - 1]) out.gap.beyond += 1;
        if (score.gap < 0) out.gap.behind += 1; else if (score.gap > 0) out.gap.ahead += 1; else out.gap.level += 1;
      }

      if (TRACKS.includes(maker)) {
        for (const r of closeRules) {
          const st = stateOf(score.gap, r);
          if (st === null) continue;
          tally(out.cells[r][st][maker], s);
          tally(o.grids[r][st][maker], s);
          if (stateOf(wholePoints(score.gap), r) !== st) out.whole.stateMoves[r] += 1;
        }
      }
      if (replay.gap !== null && wholePoints(replay.gap) === 0) {
        out.whole.replayReadsZero += 1;
        if (replay.gap !== 0) out.whole.replayReadsZeroNotExact += 1;
      }

      const lh = inLastHour(v.etDate, a.at, a.replay?.closeAt);
      if (lh === null) out.lastHour.unknown += 1;
      if (lh === true) { out.lastHour.swaps += 1; tally(out.lastHour.cell, s); }
      if (TRACKS.includes(maker) && lh !== null) tally(out.lastHour.byTrack[maker][lh ? 'lastHour' : 'earlier'], s);

      const tempo = tempoAtSwap(tape, a);
      bump(out.tempo.desired, tempo.desired);
      bump(out.tempo.multiplier, tempo.multiplier);

      g.summary.swaps.push({ at: a.at ?? null, maker, own: score.own, opponent: score.opponent, gap: replay.gap, lastHour: lh, tempo: tempo.desired });
    }
  }

  const finished = Object.values(games).filter((g) => g.finished);
  out.tapes.etDates = Object.keys(days).length;
  out.tapes.battles = Object.keys(games).length;
  out.tapes.finishedBattles = finished.length;
  out.tapes.owners = Object.keys(owners).length;
  out.size.tapeBytes = spread(tapeBytes);
  out.size.gameSummaryBytes = spread(finished.map((g) => firestoreValueBytes(g.summary)));
  out.perGame = { ...spread(finished.map((g) => g.swaps)), withNoSwap: finished.filter((g) => g.swaps === 0).length };
  for (const g of finished) { bump(out.stamp.finishedGames, g.stamp); bump(out.stamp.swaps, g.stamp, g.swaps); }

  for (const o of Object.values(owners)) {
    const mine = finished.filter((g) => g.owner === o.label);
    const fullest = {};
    for (const r of closeRules) {
      let best = null;
      for (const st of STATES) {
        for (const t of TRACKS) {
          const c = o.grids[r][st][t];
          const places = c.beat + c.trailed + c.even;
          if (best === null || places > best.places) best = { cell: `${WORDS[st]} · ${WORDS[t]}`, places, fromComplete: places - c.answeredFromPartial, swaps: c.swaps };
        }
      }
      fullest[r] = best;
    }
    out.owners.push({ label: o.label, finishedGames: mine.length, battles: Object.keys(o.battles).length, swaps: o.swaps, fullest });
  }
  return out;
}

/** The census as text: counts only, labels by order. */
export function renderSectionCensus(r) {
  const kv = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join(' · ') || '—';
  const cellText = (c) => `${c.swaps} swaps · beat ${c.beat} · trailed ${c.trailed} · even ${c.even} · no answer ${c.noAnswer} (answered from a partial replay: ${c.answeredFromPartial})`;
  const sp = (x, unit = '') => (x && x.n ? `least ${x.least}${unit} · middle ${x.middle}${unit} · p90 ${x.p90}${unit} · most ${x.most}${unit} (of ${x.n})` : 'none');
  const L = [];
  L.push('# Film Room section census (read-only)');
  L.push('');
  L.push(`## 1. tapes — documents read ${r.tapes.read} (close status: ${kv(r.tapes.byCloseStatus)}; invalid paths ${r.tapes.invalidPath})`);
  L.push(`written tape days ${r.tapes.written} (by mode: ${kv(r.tapes.writtenByMode)}) · ET dates ${r.tapes.etDates} · taped battles ${r.tapes.battles} · finished taped battles ${r.tapes.finishedBattles} · owners ${r.tapes.owners}`);
  L.push(`a written tape day's estimated size, bytes: ${sp(r.size.tapeBytes)}`);
  L.push(`a finished game's summary (result, swaps, the two score lines), estimated bytes: ${sp(r.size.gameSummaryBytes)}`);
  L.push(`finished taped games by scoring stamp (BB-13: never compared across stamps): ${kv(r.stamp.finishedGames)} · their swaps: ${kv(r.stamp.swaps)}`);
  L.push('');
  L.push(`## 2. swaps — ${r.swaps.total} · by maker: ${kv(r.swaps.byMaker)}`);
  L.push(`## 3. replay coverage — ${kv(r.replay.byState)}`);
  L.push(`   partial, why: ${kv(r.replay.partialReasons)}`);
  L.push(`   unavailable, why: ${kv(r.replay.unavailableReasons)}`);
  L.push(`   built by an earlier replay logic (no sale split): ${r.replay.builtByEarlierLogic}`);
  L.push(`   results that read 0 at whole points: ${r.whole.replayReadsZero} (not exactly 0 in hundredths: ${r.whole.replayReadsZeroNotExact})`);
  L.push(`## 4. no opponent score at the swap's check — ${r.opponent.without} of ${r.swaps.total} · why: ${kv(r.opponent.withoutReasons)}`);
  L.push(`   the check used: ${kv(r.opponent.checkBasis)}`);
  L.push(`## 5. the gap between the two scores at a swap (${r.gap.measured} measured; cumulative, inclusive)`);
  L.push(`   ${Object.entries(r.gap.within).map(([n, c]) => `within ${n}: ${c}`).join(' · ')} · beyond ${GAP_STEPS[GAP_STEPS.length - 1]}: ${r.gap.beyond}`);
  L.push(`   the agent behind ${r.gap.behind} · ahead ${r.gap.ahead} · level ${r.gap.level}`);
  L.push('## 6. the six cells, for three provisional rules for Close (within N points, inclusive)');
  L.push(`   swaps whose state moves if the score gap is read at whole points: ${Object.entries(r.whole.stateMoves).map(([n, c]) => `within ${n}: ${c}`).join(' · ')}`);
  for (const [rule, grid] of Object.entries(r.cells)) {
    L.push(`### Close = within ${rule}`);
    for (const st of STATES) for (const t of TRACKS) L.push(`- ${WORDS[st]} · ${WORDS[t]}: ${cellText(grid[st][t])}`);
  }
  L.push(`## 7. swaps a finished game — ${sp(r.perGame)} · games with no swap ${r.perGame.withNoSwap}`);
  L.push(`## 8. swaps in the session's last hour — ${r.lastHour.swaps} (time unknown ${r.lastHour.unknown}) · ${cellText(r.lastHour.cell)}`);
  for (const t of TRACKS) {
    L.push(`   ${WORDS[t]}, last hour: ${cellText(r.lastHour.byTrack[t].lastHour)}`);
    L.push(`   ${WORDS[t]}, earlier: ${cellText(r.lastHour.byTrack[t].earlier)}`);
  }
  L.push(`## 9. tempo at swaps — desired: ${kv(r.tempo.desired)}`);
  L.push(`   multiplier at the swap's tick: ${kv(r.tempo.multiplier)}`);
  L.push('## 10. each owner, by order of appearance (finished taped games · swaps · the fullest of the six cells, places filled with how many from a complete replay)');
  for (const o of r.owners) {
    const f = Object.entries(o.fullest).map(([rule, c]) => `within ${rule}: ${c.cell} ${c.places} (${c.fromComplete} complete; ${c.swaps} swaps)`).join(' | ');
    L.push(`- ${o.label}: games ${o.finishedGames} (taped battles ${o.battles}) · swaps ${o.swaps} · ${f}`);
  }
  return L.join('\n');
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

/** The B1 census's lookup order: the environment, this tree's .env.local, then the primary checkout's. */
function loadEnv() {
  const files = [path.join(REPO, '.env.local')];
  const parts = REPO.split(path.sep);
  const i = parts.lastIndexOf('worktrees');
  if (i >= 1 && parts[i - 1] === '.claude') files.push(path.join(parts.slice(0, i - 1).join(path.sep) || path.sep, '.env.local'));
  const env = {};
  for (const f of files) {
    if (!existsSync(f)) continue;
    for (const [k, v] of Object.entries(parseEnvText(readFileSync(f, 'utf8')))) if (env[k] === undefined) env[k] = v;
  }
  for (const [k, v] of Object.entries(process.env)) if (v) env[k] = v;
  return env;
}

function stop(message, code = 2) {
  console.error(`STOP: ${message}`);
  process.exit(code);
}

async function main() {
  // THE GATE, before anything else: no credential is read and no read is made if it trips.
  for (const rel of GATED_FILES) {
    const hits = writeCallsIn(readFileSync(path.join(REPO, rel), 'utf8'));
    if (hits.length) stop(`write-grep gate: ${rel} has ${hits.length} line(s) matching a write call (${hits.map(([n]) => n).join(', ')}) — refusing to run`, 3);
  }
  console.log(`[census-section] gate: ${GATED_FILES.join(', ')} — no write call`);
  const args = argsOf(process.argv.slice(2));
  if (!args) stop(USAGE, 2);
  const env = loadEnv();
  let sa = null;
  try { sa = env.FIREBASE_ADMIN_CREDENTIALS ? JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS) : null; } catch { sa = null; }
  if (!sa && env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    sa = { project_id: env.FIREBASE_PROJECT_ID, client_email: env.FIREBASE_CLIENT_EMAIL, private_key: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') };
  }
  if (!sa || typeof sa.private_key !== 'string') stop('no Firebase service account (checked the environment, this tree\'s .env.local, then the primary checkout\'s; value not printed)');
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  registerNeverPrinted([sa.project_id, sa.client_email, sa.private_key_id, sa.client_id]);
  const db = getFirestore(initializeApp({ credential: cert(sa) }, 'census-film-room-section'));

  const snap = await db.collectionGroup('tape').get();
  const tapes = snap.docs.map((d) => ({ path: d.ref.path, data: d.data() }));
  console.log(`[census-section] tape documents read: ${tapes.length}`);
  const result = computeSectionCensus({ tapes });
  console.log(renderSectionCensus(result));
  if (args.json) writeFileSync(args.json, `${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => { console.error(`[census-section] failed: ${censusErrorLine(err)}`); process.exit(1); });
}
