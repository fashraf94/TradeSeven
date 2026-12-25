// src/components/CommandCenter/hub/guideModel.js
//
// The onboarding guide — WHERE THE PLAYER IS, pure (the go of Dec 24, 2026; the Phase 0 report, section 2). The part is worked out from the
// tab's one read and from what this visit saw; the server keeps nothing about the guide. Rules this file holds:
//   - THE FIRST ROW THAT FITS DECIDES (`guideAtOf`), from the top: this visit's first Follow; the browser's "over" mark; no answer, or a
//     notice that is not ready or not asked for; the notice; a plan followed already; a run going; plans to choose from; else the thought.
//   - IT NEVER GUESSES. With no answer there is no guide, and the tab's own line stands.
//   - G7's comfort is said after two endings only, and only when no company was left out for the month's money.
//   - A DAY IS THE SERVER'S. Nothing here counts one or compares one with today.
// Reads only its arguments. No clock, no I/O.

import { formatLockDay, formatLockDayIso, leagueLoadoutOf } from '../../../constants/perGameLoadout';
import { pilotArchetypeOf } from './pilotBand';
import { runIsOn, runIsOver } from './planRunModel';
import { NOTICE_STATES, noticeStateOf, plansLoaded } from './plansTabs';

/**
 * THE ARCHETYPES THE GUIDE OFFERS, and the ones whose pattern the plan page can read: one list (the founder's card of Dec 24, 2026). One that
 * joins needs its line (guideCopy.js `meet.one`, `example.lead`) and its example (guideExamples.js) with it.
 */
export const GUIDE_ARCHETYPES = /* @__PURE__ */ Object.freeze(['momentum_chaser', 'diversifier']);
export const hasPattern = (codeId) => GUIDE_ARCHETYPES.includes(codeId);

export const GUIDE_PARTS = /* @__PURE__ */ Object.freeze({ MEET: 1, THOUGHT: 2, WORK: 3, READ: 4, FOLLOW: 5 });
/** The strip's line, by name; the words are guideCopy.js's. */
export const GUIDE_LINES = /* @__PURE__ */ Object.freeze({ START: 'start', NOTHING: 'nothing', NOTHING_BOTH_USED: 'nothingBothUsed', WAIT: 'wait', READ_ONE: 'readOne', READ_SEVERAL: 'readSeveral', END: 'end' });

const isChoose = (row) => row.kind === 'choose';
/** How many plans there are to choose from: the server's count. */
const toChooseOf = (view) => view.counts.toChoose ?? 0;

/** Were today's directions used? The server's own refusal of the next one, or its two numbers. */
const bothUsedOf = ({ blocked, runs }) => (blocked ? blocked.code === 'daily_limit' : runs !== null && runs.usedToday >= runs.perDay);
/** Can a direction be given now? */
export const canStartOf = (view) => view.blocked === null && !bothUsedOf(view);

/** Did the research look to its end and find nothing that held up? A company left out for the month's money was not looked at. */
const foundNothing = (run) => runIsOver(run) && (run.ending === 'no_company' || run.ending === 'nothing_verified') && run.leftOut.length === 0;

function thoughtLineOf(view) {
  if (runIsOver(view.run)) {
    if (!foundNothing(view.run)) return null;
    if (canStartOf(view)) return GUIDE_LINES.NOTHING;
    return bothUsedOf(view) ? GUIDE_LINES.NOTHING_BOTH_USED : null;
  }
  return canStartOf(view) ? GUIDE_LINES.START : null;
}

/**
 * The part and the strip's line, or null for no guide: today's tab, or its own line.
 * @param {object|null} p.view       the tab's last good answer
 * @param {boolean}     p.over       this browser's mark: the guide was skipped, or a plan was followed
 * @param {object|null} p.after      this visit's first Follow, until the guide is finished
 * @param {boolean}     p.held       the run ended, and is still drawn: its last ticks are lighting, or the player has not left the example
 * @param {boolean}     p.moves      the agents are at work on the run, or go on by themselves
 * @param {string|null} p.archetype  the player's archetype, by its code
 */
export function guideAtOf({ view, over = false, after = null, held = false, moves = false, archetype = null }) {
  if (after) return { part: GUIDE_PARTS.FOLLOW, line: GUIDE_LINES.END };
  if (over || !view || view.notice === null) return null;
  const notice = noticeStateOf(view);
  if (notice === NOTICE_STATES.NOT_READY) return null;
  if (notice === NOTICE_STATES.DUE) return { part: GUIDE_PARTS.MEET, line: null };
  if (!plansLoaded(view)) return null;
  // One stopped since, too: this player has followed a plan before.
  if (view.counts.following > 0 || view.rows.some((row) => row.kind === 'followed')) return null;
  if (runIsOn(view.run)) return { part: GUIDE_PARTS.WORK, line: moves && hasPattern(archetype) ? GUIDE_LINES.WAIT : null };
  if (runIsOver(view.run) && held) return { part: GUIDE_PARTS.WORK, line: null };
  // A run that finished a plan whose row the next read brings.
  if (toChooseOf(view) > 0 || view.rows.some(isChoose) || (runIsOver(view.run) && view.run.finished > 0)) {
    return { part: GUIDE_PARTS.READ, line: toChooseOf(view) === 1 ? GUIDE_LINES.READ_ONE : GUIDE_LINES.READ_SEVERAL };
  }
  return { part: GUIDE_PARTS.THOUGHT, line: thoughtLineOf(view) };
}

// ── Meet ────────────────────────────────────────────────────────────────────

export const MEET_STATES = /* @__PURE__ */ Object.freeze({ CHECKING: 'checking', LOCKED: 'locked', OPEN: 'open' });

/** Why a change was refused, when it was a lock: the week, with its day when the server knows it, or a game. Null for anything else. */
export function lockRefusalOf(error) {
  if (error?.status !== 409) return null;
  if (error.code === 'league_locked') return { kind: 'week', day: formatLockDayIso(error.payload?.lock?.endsAt) };
  return error.code === 'battle_active' ? { kind: 'game', day: null } : null;
}

/**
 * The player's archetype, `{ codeId, name }`, or null: the ranked agent's own, which is the League loadout's and the one the plan page reads.
 * `saved` ({ from, to }) is a change this visit made: it stands until the hub's record of the agent says so itself.
 */
export function archetypeNowOf(agent, saved = null) {
  if (!agent) return null;
  const { archetype } = leagueLoadoutOf(agent);
  return pilotArchetypeOf({ archetype: saved?.from === archetype ? saved.to : archetype });
}

/**
 * What Meet knows of the archetype. The week is asked first, as the server does. A lock that could not be read, or that is not read at all
 * (League is hidden), holds nobody here: the cards are open, and the server decides.
 * @param {object} p.scope    the hub's loadout scope: the agent's record, the League lock and whether its read failed
 * @param {object|null} p.has      the archetype the player has (archetypeNowOf)
 * @param {object|null} p.refused  a lock the server named when it refused a pick (lockRefusalOf)
 */
export function meetOf({ scope, has, leagueHidden = false, refused = null }) {
  const { agent, lock, lockFailed } = scope;
  const read = lock?.locked === true && !lockFailed ? { kind: 'week', day: formatLockDay(lock.endsAtMs) } : null;
  const game = typeof agent.activeBattleId === 'string' && agent.activeBattleId !== '' ? { kind: 'game', day: null } : null;
  const held = read ?? refused ?? game;
  const waits = held === null && lock === null && !lockFailed && !leagueHidden;
  return { pattern: hasPattern(has?.codeId), lock: held, state: held ? MEET_STATES.LOCKED : waits ? MEET_STATES.CHECKING : MEET_STATES.OPEN };
}

// ── a run's plans, the pointers, the first Follow ───────────────────────────

/** The run that has ended, as the thought it started from and its first plan on the board; null with no thought of the player's, or no plan. */
export function broughtOf(view) {
  const { run, rows } = view;
  if (!runIsOver(run) || run.startedFrom === null) return null;
  const mine = run.forms.filter((form) => form.state === 'finished').map((form) => rows.find((row) => isChoose(row) && row.sessionId === form.sessionId)).filter(Boolean);
  return mine.length > 0 ? { runId: run.runId, from: run.startedFrom, plan: mine[0], count: mine.length } : null;
}

export const POINTS = /* @__PURE__ */ Object.freeze({ IDEA: 'idea', WRONG: 'wrong', PATTERN: 'pattern', FOLLOW: 'follow' });

/** What the chart has to point at: 'found' (`levels`: it ends on a stop and a target), 'part', 'none', or null for nothing (no chart, or not judged). */
function patternSeenIn(chart) {
  const picture = chart?.status === 'ready' ? chart.picture : null;
  if (!(picture?.candles?.days?.length > 0)) return null;
  if (picture.pattern && picture.steps?.length > 0 && picture.through > 0) {
    const { stop, target } = picture.levels ?? {};
    return picture.state === 'found' ? { is: 'found', levels: typeof stop?.value === 'number' && typeof target?.value === 'number' } : { is: 'part' };
  }
  return picture.state === 'nothing_yet' && picture.line ? { is: 'none' } : null;
}

/** The pointers a plan's page has a place for, in their order. The chart can come after the first: they are told apart by name, never by number. */
export function pointsOf({ page, row, chart, archetype }) {
  if (page.kind !== 'choose' || page.status !== 'ready' || !page.facts) return [];
  const seen = hasPattern(archetype) ? patternSeenIn(chart) : null;
  return [
    row.idea ? { at: POINTS.IDEA, sources: page.facts.sources.length > 0 } : null,
    page.facts.saved.wrongIf ? { at: POINTS.WRONG } : null,
    seen ? { at: POINTS.PATTERN, ...seen } : null,
    { at: POINTS.FOLLOW },
  ].filter(Boolean);
}

/** The pointer that stands on the page: the one the player is at, or the first after it that has a place. Null when none has. */
export function pointNowOf(list, point) {
  const order = Object.values(POINTS);
  return list.find(({ at }) => order.indexOf(at) >= Math.max(0, order.indexOf(point))) ?? null;
}

/** A plan to choose from that is not the one just followed. Its row can still be on the list: the read after a Follow comes later. */
export const otherPlanOf = (rows, followedId) => rows.find((row) => isChoose(row) && row.sessionId !== followedId) ?? null;
/** A stock as the guide says it: its name, or its symbol. */
export const stockOf = (row) => row.name ?? row.symbol;
