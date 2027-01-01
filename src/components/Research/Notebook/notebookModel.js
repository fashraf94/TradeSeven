// src/components/Research/Notebook/notebookModel.js
//
// The notebook on one stock, for one player: what its screens work out from it. Pure, Node-clean, and it reads no clock: `today` comes with
// the notebook.
//
// A NOTEBOOK
//   symbol, name       'AAPL', 'Apple'
//   since, today       the day of the first look, and the day it is. `prices` can end before it: on a weekend, or in the morning
//   agents             { research: 'Shadow', archetype: 'Trend Follower' }, as the player has named them, or null
//   prices             { dates: ['2026-03-20', …], closes: [247.99, …] }, oldest first, with LEAST.firstDay closes before `since` where they exist
//   plans              [{ id, from, to, entry, exit, movePct }]   oldest first, when we were in; `to`, `exit` and `movePct` are null while we still are
//   notes              [Note]
//   unknown            { company, habits, plays }: each { question, how, act: 'dig' | 'chart' | null }, or null
//
// A NOTE
//   id, shelf, day     which shelf it stands on, and the day it was found
//   by, byName         'research' | 'archetype' | 'filmRoom' | 'player', and the agent's own name at the time
//   source, planId     'chart' | 'dig' | 'check' | 'lab' | 'review' | 'own'; `planId` names the plan a review looked back on
//   line, short        what it says, and the same in a few words
//   state              'holds' (a habit) | 'true' (a fact) | 'stopped' | 'played' (a look back on a plan) | 'own'
//   proof              what its picture is drawn from, by its `kind` (NotebookPictures.jsx), or null
//   tally              the few letters beside it, where nothing it points to gives them
//   foot               { label, text, day } or null: one line under the picture; `day` is written after its words
//   how                how it was counted, or null
//   more               further parts: [{ kind: 'compared', … } | { kind: 'moves' | …, title, line, how }]
//   story              [{ day, text, cameBack, night }], oldest first; `day` null reads "So far"
//   earlier            what it said before: [{ until, …the fields that were different }], oldest first
//   take, isNew        'trust' | 'doubt' | null; found since the player last looked
//
// The number beside a note is worked out from its own proof or its own plan, so it cannot disagree with the picture (BUILD_RULES §9).

import { NOTEBOOK_COPY as COPY, signed } from './notebookCopy.js';

export const SHELVES = Object.freeze(['company', 'habits', 'plays']);
/** A shelf's last place: what is still unknown there. */
export const ASK = 'ask';

/** The closes a picture shows before the first look, and the fewest it shows in all: half a year on the first day, nine weeks after it. */
export const LEAD = 22;
export const LEAST = Object.freeze({ firstDay: 126, after: 45 });

export const MONTHS = Object.freeze(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);

/* ---- days, as they are written ---- */

/** "Mar 20"; with its year when that is another year than `today`'s. */
export function dayText(day, today = null) {
  const [y, m, d] = day.split('-');
  return `${MONTHS[Number(m) - 1]} ${Number(d)}${today && today.slice(0, 4) !== y ? `, ${y}` : ''}`;
}

const dayBefore = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);

/** The day of one line of a note's story. */
export function storyDay({ day, night = false }, today) {
  if (!day) return COPY.soFar;
  if (day === today) return COPY.storyToday;
  if (day === dayBefore(today)) return night ? COPY.storyNight : COPY.storyYesterday;
  return dayText(day, today);
}

/** The place of a day in a list of market days: the first one on or after it, or the last there is. */
export function placeOf(dates, day) {
  let [lo, hi] = [0, dates.length - 1];
  while (lo < hi) { const mid = (lo + hi) >> 1; if (dates[mid] < day) lo = mid + 1; else hi = mid; }
  return lo;
}

/* ---- one note ---- */

/** What a proof counts: "held" out of its visits, or the moves that went the way the note says. Null for a proof that counts nothing. */
export function countOf(proof) {
  if (proof?.kind === 'visits') return { n: proof.visits.filter((v) => v.result === 'held').length, of: proof.visits.length };
  if (proof?.kind === 'moves') return { n: proof.moves.filter((m) => (proof.says === 'fell' ? m.pct < 0 : m.pct > 0)).length, of: proof.moves.length };
  return null;
}

/** Whether a proof fills the room it is given; the others are as tall as their words. */
export const isDrawn = (proof) => ['visits', 'moves', 'years', 'plan'].includes(proof?.kind);

/* Whether there is anything to draw a proof from: a list with something in it, a plan whose days are among the prices. */
const CAN_DRAW = Object.freeze({
  visits: (proof) => proof.visits.length > 0,
  moves: (proof) => proof.moves.length > 0,
  years: (proof) => proof.years.length > 0,
  plan: (proof, { plans, prices }) => plans.some((plan) => plan.id === proof.planId && plan.from >= prices.dates[0]),
  share: () => true,
  pair: () => true,
  quote: () => true,
});

/** The notebook as its screens can show it: a note whose picture has nothing to be drawn from is told in words alone. */
export const readable = (notebook) => ({
  ...notebook,
  notes: notebook.notes.map((note) => (note.proof && !CAN_DRAW[note.proof.kind]?.(note.proof, notebook) ? { ...note, proof: null } : note)),
});

/** What the plan it looks back on came to, in percent; null while that plan runs, and for a note that looks back on none. */
const resultOf = (note, plans) => plans.find((plan) => plan.id === note.planId)?.movePct ?? null;

/** The few letters beside a note: what its plan came to, its proof's own number, or what it was given. */
export function tallyOf(note, plans) {
  const result = resultOf(note, plans);
  if (result !== null) return signed(result);
  const count = countOf(note.proof);
  if (count) return COPY.outOf(count.n, count.of);
  if (note.proof?.kind === 'share') return `${note.proof.parts.find((part) => part.own).pct}%`;
  if (note.proof?.kind === 'pair') { const [was, is] = note.proof.rows; return signed(100 * (is.value / was.value - 1), 0); }
  return note.tally ?? '';
}

/** The line under its picture: what it is about, and what it says. */
export const footOf = ({ foot }, today) => (foot ? [foot.label, foot.day ? COPY.on(foot.text, dayText(foot.day, today)) : foot.text] : null);

/**
 * The note as it read on `day`, while the year is played again: its words of that day, and nothing that came after it. What stands under a
 * picture speaks of today, so it is left out unless it was kept with those words.
 */
export function noteOn(note, day) {
  const then = (note.earlier ?? []).find((words) => day < words.until);
  return { ...note, foot: null, ...then, isNew: false, story: note.story.filter((line) => line.day && line.day <= day) };
}

/** Who wrote it, by name. */
export function writerOf(note) {
  if (note.by === 'player') return COPY.you;
  if (note.by === 'filmRoom') return COPY.filmRoom;
  return note.byName ?? (note.by === 'archetype' ? COPY.archetype : COPY.research);
}

/** Where it came from and when: "Found in the chart, Mar 20". A review says which of our plans it looked back on. */
export function sourceOf(note, { plans, today }) {
  const nth = plans.findIndex((plan) => plan.id === note.planId) + 1;
  const where = note.source === 'review' ? COPY.reviewed(nth) : COPY.source[note.source];
  return COPY.on(where, note.day === today ? COPY.today : dayText(note.day, today));
}

const TONE = Object.freeze({ holds: 'up', true: 'up', stopped: 'stopped', own: 'own' });

/** The word beside a note: that it is new, what its plan came to, or how it stands. `tone` names a color. Null with nothing to say. */
export function chipOf(note, plans) {
  if (note.isNew) return { text: COPY.fresh, tone: 'new' };
  const result = note.state === 'played' ? resultOf(note, plans) : null;
  if (result !== null) return { text: signed(result), tone: result > 0 ? 'up' : result < 0 ? 'down' : 'flat' };
  return COPY.state[note.state] ? { text: COPY.state[note.state], tone: TONE[note.state] } : null;
}

/**
 * The parts of an opened note. A habit has its proof, whatever else it was given, and its story, one at a time. Any other note is one page:
 * its proof with its story under it.
 */
export function partsOf(note) {
  if (note.shelf !== 'habits' || !note.proof) return [];
  return [
    { kind: 'proof', title: note.proof.title ?? COPY.part[note.proof.kind] },
    ...(note.more ?? []).map((part) => ({ ...part, title: part.title ?? COPY.part[part.kind] })),
    { kind: 'story', title: COPY.part.story },
  ];
}

/* ---- the shelves ---- */

const isStopped = (note) => note.state === 'stopped';

/** A shelf's notes in the order they were found, so the next one is further right in the picture. One that stopped holding comes last. */
export function shelfNotes(notes, shelf) {
  return notes
    .filter((note) => note.shelf === shelf)
    .sort((a, b) => Number(isStopped(a)) - Number(isStopped(b)) || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/** Every place on a shelf, in order: its notes, then what is still unknown there. */
export function placesOn(notes, shelf, unknown) {
  return [...shelfNotes(notes, shelf).map((note) => note.id), ...(unknown?.[shelf] ? [ASK] : [])];
}

/** The shelf a notebook opens on: the first with a note, its habits before the others. With none, the first the player can do something about. */
export function openingShelf({ notes, unknown }) {
  const order = ['habits', 'company', 'plays'];
  return order.find((shelf) => notes.some((note) => note.shelf === shelf)) ?? order.find((shelf) => unknown?.[shelf]?.act) ?? 'company';
}

/* ---- the whole notebook ---- */

/** The name its title uses: a long one does not fit beside the buttons, so its symbol stands there. */
export const titleName = ({ name, symbol }) => (name && name.length <= 14 ? name : symbol);

/** The line under the title, and a shorter one for where it does not fit. */
export function subtitlesOf({ notes, plans, since, today }) {
  if (since === today) return [notes.length ? COPY.foundToday(notes.length) : COPY.firstLook(dayText(since))];
  if (!notes.length) return [COPY.noNotes(dayText(since, today)), COPY.firstLook(dayText(since, today))];
  return [COPY.counts(notes.length, plans.length, dayText(since, today)), COPY.counts(notes.length, 0, dayText(since, today))];
}

/** The line under the picture. */
export function keyOf({ name, notes, plans, prices }) {
  if (!prices.dates.length) return COPY.keyNoPrice;
  if (!notes.length) return COPY.keyNone(name);
  return plans.length ? COPY.keyPlans : COPY.keyPins;
}

/** The part of the closes the picture shows: from LEAD before the first look, or LEAST in all when that is further back. */
export function shownPrices({ prices, since, today }) {
  const { dates, closes } = prices;
  const from = Math.max(0, Math.min(placeOf(dates, since) - LEAD, dates.length - (since === today ? LEAST.firstDay : LEAST.after)));
  return { dates: dates.slice(from), closes: closes.slice(from) };
}

/* ---- the year, played again ---- */

const FIRST_MS = 700;          // on the first note
const REST_MS = 900;           // on each other one
const RESTS_MS = 10000;        // on all of them together, at the most
const DAY_MS = 12;             // a market day passing
const DAYS_MS = 4000;          // all of them together, at the most

/** The picture of a plan ends on the day its note was found: the days after it had not come yet. */
const cutAt = (note) => (note.proof?.kind === 'plan' ? { ...note, proof: { ...note.proof, until: note.day } } : note);

/**
 * The notebook filling up, as one line of time: it rests on every note on the day it was found, and on a habit again on the day it stopped.
 * Null when there is nothing to play. `at` is a place in `dates`; `notes` are the ones to play it with (`noteOn`).
 */
export function fillOf({ notes }, dates) {
  const stops = notes.flatMap((note) => {
    const words = [...(note.earlier ?? []).map((then) => ({ ...note, ...then })), note];
    const stopped = words.findIndex((now, i) => i > 0 && isStopped(now) && !isStopped(words[i - 1]));
    return [{ id: note.id, day: note.day }, ...(stopped > 0 ? [{ id: note.id, day: words[stopped - 1].until }] : [])];
  }).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)).map((stop) => ({ ...stop, at: placeOf(dates, stop.day) }));
  const last = dates.length - 1;
  if (stops.length < 2 || stops[0].at >= last) return null;
  const rest = Math.min(REST_MS, RESTS_MS / stops.length);
  const pace = Math.min(DAY_MS, DAYS_MS / (last - stops[0].at));
  let t = 0;
  const steps = stops.map((stop, i) => {
    const starts = t;
    const moves = starts + (i === 0 ? FIRST_MS : rest);
    t = moves + ((stops[i + 1]?.at ?? last) - stop.at) * pace;
    return { ...stop, starts, moves };
  });
  return { end: t, pace, steps, notes: notes.map(cutAt) };
}

/** What the play shows at `t`: the note it is on, and the place in `dates` it has come to, between two while it moves. `day` is the note's own while it rests. */
export function fillAt(fill, t) {
  const n = Math.max(0, fill.steps.findLastIndex((step) => step.starts <= t));
  const step = fill.steps[n];
  return { id: step.id, at: step.at + Math.max(0, t - step.moves) / fill.pace, day: t <= step.moves ? step.day : null };
}
