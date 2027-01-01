// src/components/Research/Notebook/notebookModel.js
//
// The notebook on one stock, for one player: what its screens work out from it. Pure, Node-clean, and it reads no clock: `today` comes with
// the notebook.
//
// A NOTEBOOK
//   symbol, name       'AAPL', 'Apple'
//   since, today       the day of the first look, which no note and no plan is older than, and the day it is. `prices` can end before today: on a
//                      weekend, or in the morning
//   agents             { research: 'Shadow', archetype: 'Trend Follower' }, as the player has named them, or null
//   prices             { dates: ['2026-03-20', …], closes: [247.99, …] }, oldest first, with LEAST.firstDay closes before `since` where they exist
//   plans              [{ id, followed, from, to, entry, exit, movePct }], oldest first, when we were in. `entry` and `exit` are our own prices, which
//                      need not be a close; `to`, `exit` and `movePct` are null while we still are. `followed`: the player followed it and bought
//                      nothing. Where a price is not known it is null, and no note has that plan for its picture
//   notes              [Note], those of one day in the order they were found
//   unknown            { company, habits, plays }: each { question, how, act: 'dig' | 'chart' | null }, or null
//
// A NOTE
//   id, shelf, day     which shelf it stands on, and the day it was found
//   by, byName         'research' | 'archetype' | 'filmRoom' | 'player', and the agent's own name at the time
//   source, planId     'research' | 'chart' | 'dig' | 'check' | 'lab' | 'review' | 'plan' | 'own'; `planId` names the plan it is, or that a review
//                      looked back on
//   line, short        what it says, and the same in a few words
//   state              'holds' (a habit) | 'true' (a fact, checked again) | 'found' (a fact as it was found) | 'stopped' | 'following' (a plan that runs)
//                      | 'played' (a plan that ended, or a look back on one) | 'own'
//   proof              what its picture is drawn from (A PROOF, below), or null
//   tally              the few letters beside it, where neither its plan nor its proof gives them
//   foot               { label, text, day } or null: one line under the picture; `day` is written after its words
//   how                how it was counted, or null
//   more               further parts of a habit, each under a title of its own: [{ kind: 'compared', … } | { …a proof, title, line, how }]
//   story              [{ day, text, cameBack, night }], oldest first; `day` null reads "So far"
//   earlier            what it said before, oldest first: [{ until, …each field that was not as it is today }]; on the day `until` it no longer did
//   take, isNew        'trust' | 'doubt' | null; found since the player last looked
//
// A PROOF, by its `kind`
//   visits             { line, visits: [{ day, result: 'held' | 'fell' | 'neither', pct, path }] }: each time the price came back to `line`, and how
//                      far from it the price was, in percent: on the six days before, that day, and until it was settled
//   moves              { says: 'fell' | 'rose', moves: [{ day, pct }] }: what the price did each time; those that went as it says are counted
//   years              { caption, even: { value, label }, years: [{ year, value }] }: out of 100, against an even one. The last year is now
//   share              { caption, parts: [{ name, pct, own }] }: what a whole is made of; `own` is the part the note speaks of
//   pair               { rows: [{ name, value, text }, { name, value, text, own }] }: one number before, and the same one now
//   quote              { text, by }: `by` is null where its words are known by their source alone
//   plan               { planId, since, report, later }: the price around one plan. All days may be left out: one before it that the note speaks
//                      of, a report, one after it
//
// `compared` is a part and not a proof: { rows: [{ name, n, of } | { name, own }], verdict, others: { title, rows: [{ name, held, fell, neither } | { name, own }] } }.
// A row marked `own` takes the note's own count.
//
// The number beside a note is worked out from its own proof or its own plan, so it cannot disagree with the picture (BUILD_RULES §9).

import { NOTEBOOK_COPY as COPY, signOf, signed } from './notebookCopy.js';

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

/**
 * The place of a day in a list of market days. A day without a market stands on the last one before it: the next one had not come. One from before
 * them all, or after them, stands at that end, so what asks whether a day has come compares days and not places.
 */
export function placeOf(dates, day) {
  let [lo, hi] = [0, dates.length - 1];
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (dates[mid] <= day) lo = mid; else hi = mid - 1; }
  return lo;
}

/* ---- one note ---- */

/** What a proof counts: "held" out of its visits, the moves that went the way it says, or its last year out of 100. Null for one that counts nothing. */
export function countOf(proof) {
  if (proof?.kind === 'visits') return { n: proof.visits.filter((v) => v.result === 'held').length, of: proof.visits.length };
  if (proof?.kind === 'moves') return { n: proof.moves.filter((m) => signOf(m.pct) === (proof.says === 'fell' ? -1 : 1)).length, of: proof.moves.length };
  if (proof?.kind === 'years') return { n: proof.years.at(-1).value, of: 100 };
  return null;
}

/** Whether a proof fills the room it is given; the others are as tall as their words. */
export const isDrawn = (proof) => ['visits', 'moves', 'years', 'plan'].includes(proof?.kind);

/* Whether there is anything to draw a proof from: a list with something in it, a plan that did not begin before the prices do. */
const CAN_DRAW = Object.freeze({
  visits: (proof) => proof.visits.length > 0,
  moves: (proof) => proof.moves.length > 0,
  years: (proof) => proof.years.length > 0,
  plan: (proof, { plans, prices }) => plans.some((plan) => plan.id === proof.planId && plan.from >= prices.dates[0]),
  share: (proof) => proof.parts.some((part) => part.pct > 0),
  pair: (proof) => proof.rows.length > 0,
  quote: () => true,
});

/** The notebook as its screens can show it: what has nothing to be drawn from is left out. A note whose own picture it was is told in words alone. */
export function readable(notebook) {
  const drawn = (proof) => Boolean(CAN_DRAW[proof.kind]?.(proof, notebook));
  const whole = (note) => (!note.proof || drawn(note.proof)) && (note.more ?? []).every((part) => part.kind === 'compared' || drawn(part));
  return {
    ...notebook,
    notes: notebook.notes.map((note) => (whole(note) ? note : {
      ...note, proof: note.proof && drawn(note.proof) ? note.proof : null, more: (note.more ?? []).filter((part) => part.kind === 'compared' || drawn(part)),
    })),
  };
}

/** What the plan a review looks back on came to, in percent; null while that plan runs, and for any other note. */
const resultOf = (note, plans) => (note.state === 'played' ? plans.find((plan) => plan.id === note.planId)?.movePct ?? null : null);

/** The few letters beside a note: what its plan came to, its proof's own number, or what it was given. */
export function tallyOf(note, plans) {
  const result = resultOf(note, plans);
  if (result !== null) return signed(result);
  const count = countOf(note.proof);
  if (count) return COPY.outOf(count.n, count.of);
  const own = note.proof?.kind === 'share' && note.proof.parts.find((part) => part.own);
  if (own) return `${own.pct}%`;
  // From nothing, or from a loss, there is no percent to a number.
  const [was, is] = note.proof?.kind === 'pair' ? note.proof.rows : [];
  if (is && was.value > 0) return signed(100 * (is.value / was.value - 1), 0);
  return note.tally ?? '';
}

/** The line under its picture: what it is about, and what it says. */
export const footOf = ({ foot }, today) => (foot ? [foot.label, foot.day ? COPY.on(foot.text, dayText(foot.day, today)) : foot.text] : null);

/**
 * What the picture of a plan tells, in the order it happened: where we came in and where we left, at our own prices; a report; the price on a
 * day after it. A report, or that day, is in it once there is a price of that day.
 */
export function playPoints({ planId, report, later }, { plans, prices: { dates, closes } }) {
  const plan = plans.find((one) => one.id === planId);
  const known = (day) => Boolean(day) && day <= dates.at(-1);
  const followed = Boolean(plan.followed);
  return [
    { kind: 'bought', day: plan.from, price: plan.entry, followed },
    plan.to && { kind: 'sold', day: plan.to, price: plan.exit, followed },
    known(report) && { kind: 'report', day: report },
    known(later) && (!plan.to || later > plan.to) && { kind: 'later', day: later, price: closes[placeOf(dates, later)] },
  ].filter(Boolean).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/** Who wrote it, by name. */
export function writerOf(note) {
  if (note.by === 'player') return COPY.you;
  if (note.by === 'filmRoom') return COPY.filmRoom;
  return note.byName ?? (note.by === 'archetype' ? COPY.archetype : COPY.research);
}

/** Where it came from and when: "Found in the chart, Mar 20". A plan says which of ours it is, and a review which it looked back on. */
export function sourceOf(note, { plans, today }) {
  const nth = plans.findIndex((plan) => plan.id === note.planId) + 1;
  const where = { plan: COPY.planned, review: COPY.reviewed }[note.source]?.(nth) ?? COPY.source[note.source];
  return COPY.on(where, note.day === today ? COPY.today : dayText(note.day, today));
}

const TONE = Object.freeze({ holds: 'up', true: 'up', stopped: 'stopped', own: 'own', following: 'own' });

const isStopped = (note) => note.state === 'stopped';

/** The word beside a note: that it is new, what its plan came to, or how it stands. `tone` names a color. Null with nothing to say. */
export function chipOf(note, plans) {
  if (note.isNew && !isStopped(note)) return { text: COPY.fresh, tone: 'new' };
  const result = resultOf(note, plans);
  if (result !== null) return { text: signed(result), tone: { 1: 'up', [-1]: 'down', 0: 'flat' }[signOf(result)] };
  return COPY.state[note.state] ? { text: COPY.state[note.state], tone: TONE[note.state] } : null;
}

/** What stands at the end of a note's row: that it stopped, runs or is new, as on its card, or its few letters. Without a tone it wears its shelf's color. */
export function rowEndOf(note, plans) {
  const chip = chipOf(note, plans);
  return ['stopped', 'new'].includes(chip?.tone) || note.state === 'following' ? chip : { text: tallyOf(note, plans), tone: note.state === 'played' ? chip?.tone ?? null : null };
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

/** The plans that have a place among these days: one that was over before the first of them has none. */
export const plansIn = (plans, dates) => plans.filter((plan) => !plan.to || plan.to >= dates[0]);

/** The line under the picture: what its pins and its thick line are, where it has them. `dates` are the days it shows. */
export function keyOf({ notes, plans, since, today }, dates) {
  if (!dates.length) return COPY.keyNoPrice;
  const drawn = plansIn(plans, dates);
  const thick = drawn.length && COPY.thick[!drawn.some((plan) => plan.followed) ? 'owned' : drawn.length > 1 ? 'plans' : 'plan'];
  if (notes.length) return thick ? COPY.keyPlans(thick) : COPY.keyPins;
  return thick ? COPY.keyOwned(thick) : since === today ? COPY.keyNone : COPY.keyWaiting;
}

/** The part of the closes the picture shows: from LEAD before the first look, or LEAST in all when that is further back. */
export function shownPrices({ prices, since, today }) {
  const { dates, closes } = prices;
  const from = Math.max(0, Math.min(placeOf(dates, since) - LEAD, dates.length - (since === today ? LEAST.firstDay : LEAST.after)));
  return { dates: dates.slice(from), closes: closes.slice(from) };
}

/* ---- the year, played again ---- */

/** A note as it read on `day`. What stands under a picture speaks of today, so it is left out unless it was kept with the words of that day. */
function noteOn(note, day) {
  const then = (note.earlier ?? []).find((words) => day < words.until);
  return { ...note, foot: null, ...then, isNew: false, story: note.story.filter((line) => line.day && line.day <= day) };
}

/**
 * The notebook as it stood on `day`: what had been found, in its words of that day, our plans as far as they had come, and no later price. So
 * nothing that is drawn from it can tell what came after. What was unknown then is not kept, and today's questions are not that day's.
 */
export function notebookOn(notebook, day) {
  const { dates, closes } = notebook.prices;
  const n = dates.findLastIndex((one) => one <= day) + 1;
  return readable({
    ...notebook,
    notes: notebook.notes.filter((note) => note.day <= day).map((note) => noteOn(note, day)),
    plans: notebook.plans.filter((plan) => plan.from <= day).map((plan) => (plan.to > day ? { ...plan, to: null, exit: null, movePct: null } : plan)),
    prices: { dates: dates.slice(0, n), closes: closes.slice(0, n) },
    unknown: null,
  });
}

const FIRST_MS = 700;          // on the first note
const REST_MS = 900;           // on each other one
const RESTS_MS = 10000;        // on all of them together, at the most
const DAY_MS = 12;             // a market day passing
const DAYS_MS = 4000;          // all of them together, at the most

/**
 * The notebook filling up, as one line of time: it rests on every note on the day it was found, and on a habit again on each day it stopped or held
 * again. Between two rests no note comes in, stops or holds again. Null when there is nothing to play. `at` is a place in `dates`.
 */
export function fillOf({ notes }, dates) {
  const stops = notes.flatMap((note) => {
    const words = [...(note.earlier ?? []).map((then) => ({ ...note, ...then })), note];
    const turns = words.slice(0, -1).filter((then, i) => isStopped(then) !== isStopped(words[i + 1]) && then.until > note.day);
    return [note.day, ...turns.map((then) => then.until)].map((day) => ({ id: note.id, day }));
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
  return { end: t, pace, steps, dates };
}

/**
 * What the play shows at `t`: the note it is on, the day the notebook stands as of (`stood`), and how far the line has come, a place in
 * `dates`, between two while it moves. `day` is the day it is there: the note's own, until the line has gone on to another.
 */
export function fillAt({ steps, pace, dates }, t) {
  const step = steps[Math.max(0, steps.findLastIndex((one) => one.starts <= t))];
  const at = step.at + Math.max(0, t - step.moves) / pace;
  const n = Math.floor(at);
  return { id: step.id, stood: step.day, at, day: n > step.at ? dates[n] : step.day };
}
