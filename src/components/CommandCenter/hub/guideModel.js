// src/components/CommandCenter/hub/guideModel.js
//
// The onboarding guide — WHERE THE PLAYER IS, pure (the go of Dec 24, 2026; the Phase 0 report, section 2). The part is worked out from the
// tab's one read and from what this visit saw; the server keeps nothing about the guide. Rules this file holds:
//   - THE FIRST ROW THAT FITS DECIDES (`guideAtOf`), from the top: this visit's first Follow; the browser's "over" mark; no answer, or a
//     notice that is not ready or not asked for; the notice; a plan followed already; a run going; plans to choose from; else the thought.
//   - IT NEVER GUESSES. With no answer there is no guide, and the tab's own line stands.
//   - G7's comfort is said after two endings only, by the server's own code for how the run ended.
//   - A DAY IS THE SERVER'S. Nothing here counts one or compares one with today.
// Reads only its arguments. No clock, no I/O.

import { formatLockDay, formatLockDayIso, leagueLoadoutOf } from '../../../constants/perGameLoadout';
import { pilotArchetypeOf } from './pilotBand';
import { runIsOn, runIsOver } from './planRunModel';
import { rowIdOf } from './planBoardModel';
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
/**
 * How many plans there are to choose from: the server's count, and those of a run that ended whose rows the next read brings. `endOf` is the run
 * whose end the tab's last read knew of (src/hooks/useHubPlans.js): a plan of it that read does not hold has left the board since.
 */
export function toChooseOf({ counts, rows, run }, endOf = null) {
  const late = runIsOver(run) && run.runId !== endOf ? run.forms.filter((form) => form.state === 'finished' && !rows.some((row) => rowIdOf(row) === form.sessionId)) : [];
  return Math.max(counts.toChoose ?? 0, rows.filter(isChoose).length) + late.length;
}
/** Is there a plan the player follows, or has followed? One stopped since is on the tab for some days, and counts too. */
export const hasFollowed = (view) => view.counts.following > 0 || view.rows.some((row) => !isChoose(row));

/** Were today's directions used? The server's own refusal of the next one, or its two numbers. */
const bothUsedOf = ({ blocked, runs }) => (blocked ? blocked.code === 'daily_limit' : runs !== null && runs.usedToday >= runs.perDay);
/** Can a direction be given now? */
export const canStartOf = (view) => view.blocked === null && !bothUsedOf(view);

/** Did the research look to its end and find nothing that held up? */
const foundNothing = (run) => runIsOver(run) && (run.ending === 'no_company' || run.ending === 'nothing_verified');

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
 * @param {string|null} p.endOf      the run whose end that answer knew of (toChooseOf)
 * @param {boolean}     p.over       this browser's mark: the guide was skipped, or a plan was followed
 * @param {object|null} p.after      this visit's first Follow, until the guide is finished
 * @param {boolean}     p.held       the run ended, and is still drawn: its last ticks are lighting, or the player has not left the example
 * @param {boolean}     p.moves      the agents are at work on the run, or go on by themselves
 * @param {string|null} p.archetype  the player's archetype, by its code
 */
export function guideAtOf({ view, endOf = null, over = false, after = null, held = false, moves = false, archetype = null }) {
  if (after) return { part: GUIDE_PARTS.FOLLOW, line: GUIDE_LINES.END };
  if (over || !view || view.notice === null) return null;
  const notice = noticeStateOf(view);
  if (notice === NOTICE_STATES.NOT_READY) return null;
  if (notice === NOTICE_STATES.DUE) return { part: GUIDE_PARTS.MEET, line: null };
  if (!plansLoaded(view)) return null;
  if (hasFollowed(view)) return null;
  if (runIsOn(view.run)) return { part: GUIDE_PARTS.WORK, line: moves && hasPattern(archetype) ? GUIDE_LINES.WAIT : null };
  if (runIsOver(view.run) && held) return { part: GUIDE_PARTS.WORK, line: null };
  const plans = toChooseOf(view, endOf);
  if (plans > 0) return { part: GUIDE_PARTS.READ, line: plans === 1 ? GUIDE_LINES.READ_ONE : GUIDE_LINES.READ_SEVERAL };
  return { part: GUIDE_PARTS.THOUGHT, line: thoughtLineOf(view) };
}

// ── what the player typed ───────────────────────────────────────────────────

/** A place nothing was typed about yet: the thought, and the direction for it. */
const NOTHING_TYPED = /* @__PURE__ */ Object.freeze({ text: '', words: '' });
export const typedOf = (thoughts, place) => thoughts[place] ?? NOTHING_TYPED;
/** With what is typed about a place now. The places stand in the order their directions were worked on: typed, or sent. */
export function typedInto(thoughts, place, part) {
  const others = Object.entries(thoughts).filter(([one]) => one !== place);
  const typed = { ...typedOf(thoughts, place), ...part };
  return 'words' in part ? { ...Object.fromEntries(others), [place]: typed } : { ...thoughts, [place]: typed };
}
/** The server has the direction that was sent: it is done with, its thought too, and so is its screen. What was typed about another place stays, and so does another thought typed there since. */
export function takenOf({ thoughts, open, sent }) {
  const done = sent !== null && typedOf(thoughts, sent.place).text.trim() === sent.thought ? sent.place : null;
  const left = Object.entries(thoughts).filter(([place]) => place !== done);
  return { thoughts: Object.fromEntries(left), open: open?.place === done ? null : open, sent: null };
}
/**
 * What the tab's own box holds when the guide is gone (src/hooks/useHubPlans.js `draft`): the direction of the last start until that is settled, so
 * what the server says of it, and "Try again", stand by their own words; else the one they worked on last. With its thought, as it reads now. `next`
 * is what the box holds once the server has the one that was sent.
 */
export function draftOf({ thoughts, sent }) {
  const place = sent?.place ?? Object.keys(thoughts).reverse().find((one) => thoughts[one].words.trim() !== '');
  const { text, words } = typedOf(thoughts, place);
  const thought = text.trim();
  const draft = { text: words, offer: null, from: words.trim() === '' || thought === '' ? null : { place, thought } };
  return sent === null ? draft : { ...draft, next: draftOf(takenOf({ thoughts, open: null, sent })) };
}

// ── Meet ────────────────────────────────────────────────────────────────────

export const MEET_STATES = /* @__PURE__ */ Object.freeze({ CHECKING: 'checking', LOCKED: 'locked', OPEN: 'open' });

// WHAT A PRESS ON MEET LEARNED BEFORE THE HUB'S OWN READS DID (a change that was saved, a lock the server named) stands beside the very read it was
// ahead of (`after`), and goes with it. Both are live, so the next one knows, and is asked alone: an archetype that is changed back since, and a
// game that has ended, are heard.

/** Why a change was refused, when it was a lock: the week, with its day when the server knows it, or a game. Null for anything else. */
export function lockRefusalOf(error, { agent, lock }) {
  if (error?.status !== 409) return null;
  if (error.code === 'league_locked') return { kind: 'week', day: formatLockDayIso(error.payload?.lock?.endsAt), after: lock };
  return error.code === 'battle_active' ? { kind: 'game', day: null, after: agent } : null;
}

/**
 * The player's archetype, `{ codeId, name }`, or null: the ranked agent's own, which is the League loadout's and the one the plan page reads.
 * `saved` ({ to, after }) is a change this visit made, and the record it was made on.
 */
export function archetypeNowOf(agent, saved = null) {
  if (!agent) return null;
  return pilotArchetypeOf({ archetype: saved?.after === agent ? saved.to : leagueLoadoutOf(agent).archetype });
}

/**
 * What Meet knows of the archetype. The week is asked first, as the server does. A lock that could not be read, or that is not read at all
 * (League is hidden), holds nobody here: the cards are open, and the server decides.
 * @param {object} p.scope    the hub's loadout scope: the agent's record, the League lock, whether its read failed, and whether League is hidden
 * @param {object|null} p.has      the archetype the player has (archetypeNowOf)
 * @param {object|null} p.refused  a lock the server named when it refused a pick (lockRefusalOf)
 */
export function meetOf({ scope, has, refused = null }) {
  const { agent, lock, lockFailed, leagueHidden } = scope;
  const read = lock?.locked === true && !lockFailed ? { kind: 'week', day: formatLockDay(lock.endsAtMs) } : null;
  const named = refused !== null && refused.after === (refused.kind === 'week' ? lock : agent) ? { kind: refused.kind, day: refused.day } : null;
  const game = typeof agent.activeBattleId === 'string' && agent.activeBattleId !== '' ? { kind: 'game', day: null } : null;
  const held = read ?? named ?? game;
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

/** What a pointer is remembered by. That a plan has no pattern is another thing to say than that one was found, or a part of one. */
export const pointName = ({ at, is }) => (is === 'none' ? is : at);

/**
 * The walk over the pointers a page has a place for. Each is said once, and none is lost: a chart can come after the player went past its place,
 * and then its pointer is the next one, whatever its number. What comes later never takes the card that stands from under the player.
 * @param {Array} list         pointsOf
 * @param {string|null} p.at   the one that stands on this page, or that the player went on to; null as the page opens
 * @param {string[]} p.seen    those that are behind them, by pointName
 * @param {boolean} p.waits    the chart is on its way, and can bring a pointer. The Follow is not asked for before it, unless the player went on to that
 * @returns {{ now, next, place: number }}  the one that stands (theirs, or the next they have not seen), the one after it, and how many of them
 *                                          are behind the player; null for none
 */
export function walkOf(list, { at, seen, waits = false }) {
  const order = Object.values(POINTS);
  const left = list.filter((one) => !seen.includes(pointName(one)));
  const first = left.find((one) => order.indexOf(one.at) >= order.indexOf(at)) ?? left[0] ?? null;
  const now = waits && first?.at === POINTS.FOLLOW && at !== POINTS.FOLLOW ? null : first;
  const rest = left.filter((one) => one !== now);
  return { now, next: rest.find((one) => list.indexOf(one) > list.indexOf(now)) ?? rest[0] ?? null, place: list.length - left.length };
}

/** A plan to choose from that is not the one just followed. Its row can still be on the list: the read after a Follow comes later. */
export const otherPlanOf = (rows, followedId) => rows.find((row) => isChoose(row) && row.sessionId !== followedId) ?? null;

/**
 * What a company's whole name can end in that nobody says: its legal form (here or in another country), and the kind of its share, in the ways the
 * lists the names come from write them. The server takes these off to look for a company in a text (api/_utils/sharedResearch/companies.js
 * coreNameOf, sessionUniverse.js SHARE_TAIL), and "Group", "Holding" and ".com" with them. Those can be a part of the name people say (Match Group,
 * On Holding, Trip.com), so here they stay.
 */
const FORM = /[\s,]+(?:inc\.?|incorporated|corp\.?|corporation|co\.?|company|ltd\.?|limited|p\.?l\.?c\.?|llc|l\.?p\.?|[nb]\.?v\.?|s\.?p\.?a\.?|s\.?a\.?(?:a|b\.?(?:\s+de\s+c\.?v\.?)?)?|s\/a|a\/?s|asa|oyj|ag|se|pbc|tbk|pt|national\s+association|\((?:the|cayman|persero)\))$/i;
const SHARE = /(?:[\s,]+(?:(?:(?:class|series)\s+)?[a-c]|(?:common|ordinary|capital)\s+(?:stock|shares?)|(?:american\s+)?deposit[ao]ry\s+(?:shares?|receipts?)|new\s+york\s+registry\s+shares|ad[rs]|drc|snats|sponsored|rep\s+\d+|ord|pref|units?|bats|(?:inc\.?|corporation)\s+series\s+[a-c]\s.+)|\s*&|\s+and|\s+-)$/i;
/** The names whose legal form people say as well: what is left without it is no name of the company ("News", "People", "TMC the metals"). */
const SAID_WHOLE = /^(?:southern\s+co(?:\.|mpany)?|(?:news|pool)\s+corp(?:\.|oration)?|people\s+inc(?:\.|orporated)?|tmc\s+the\s+metals\s+company)$/i;
/** A plan's company, by its whole name, or by its symbol. */
export const companyOf = (row) => row.name ?? row.symbol;
/** A stock as the guide says it in a sentence, by its short name: "Home Depot" for "The Home Depot, Inc.". */
export function stockOf(row) {
  const whole = companyOf(row);
  let short = whole.trim().replace(/^(?:the|joint\s+stock\s+company)\s+/i, '');
  while ((FORM.test(short) || SHARE.test(short)) && !SAID_WHOLE.test(short)) short = short.replace(FORM, '').replace(SHARE, '').trim();
  return short || whole;
}
