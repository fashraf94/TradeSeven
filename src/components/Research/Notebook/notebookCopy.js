// src/components/Research/Notebook/notebookCopy.js
//
// EVERY WORD the notebook's screens put on screen by themselves. A note's own words come with the note. All of them are drafts until Flash
// says yes. Plain sentences: no "should", no "will", no dash inside a sentence, and nothing that tells the player what a stock does next.
//
// Every number a line prints is handed to it by the caller, from the same place the picture beside it reads (BUILD_RULES §9).

const count = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const ORDINAL = Object.freeze(['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']);

/** 1, −1 or 0: the sign of a number as it is printed. Its color and its count go by this one, so that a "0.0%" is never red or a fall. */
export const signOf = (pct, decimals = 1) => (Number(Math.abs(pct).toFixed(decimals)) === 0 ? 0 : Math.sign(pct));

/** "+7.6%", "−2.3%", "0.0%"; "+15%" with no decimals. */
export const signed = (pct, decimals = 1) => `${{ 1: '+', [-1]: '−', 0: '' }[signOf(pct, decimals)]}${Math.abs(pct).toFixed(decimals)}%`;

export const NOTEBOOK_COPY = Object.freeze({
  title: (name) => `Your ${name} notebook`,
  titleShort: 'Your notebook',
  counts: (notes, plans, since) => `${count(notes, 'note', 'notes')}${plans ? ` and ${count(plans, 'plan', 'plans')}` : ''} since ${since}`,
  foundToday: (notes) => `${count(notes, 'note', 'notes')}, found today`,
  firstLook: (day) => `Your first look, ${day}`,
  noNotes: (since) => `No notes yet. Your first look was ${since}`,
  countsBy: (notes, day) => `${count(notes, 'note', 'notes')} by ${day}`,

  picture: (name, from, notes) => `${name}’s price since ${from}, with ${count(notes, 'note pinned to its day', 'notes pinned to their days')}`,
  keyPins: 'Each pin is a note, on the day it was found.',
  /** What the thick line is. A plan that was followed bought nothing, so it says no more than "your plan". */
  thick: Object.freeze({ owned: 'The thick line is when we owned it.', plan: 'The thick line is your plan.', plans: 'The thick lines are your plans.' }),
  keyPlans: (thick) => `Pins are notes. ${thick}`,
  keyOwned: (thick) => `${thick} No notes yet.`,
  keyNone: 'Its price before your first look. No notes yet.',
  keyWaiting: 'A note gets its pin on the day it is found.',
  keyNoPrice: 'We do not have its price right now.',
  capFirst: 'Your first look',
  planCame: (day, result) => `Our plan of ${day}: ${result}`,
  fill: 'Watch it fill',
  fillStop: 'Stop',
  fillNext: 'Next note',
  fillLast: 'Back to today',
  told: (day, line) => `${day}: ${line}`,

  add: 'Note',
  addLabel: 'Add your own note',
  addFailed: 'Not saved',
  addFailedLabel: 'Your own note was not saved. Open it again',
  shelvesLabel: 'The three shelves',
  shelf: Object.freeze({ company: 'The company', habits: 'Its habits', plays: 'Our plays' }),
  shelfCount: (name, notes, stopped) => `${name}: ${count(notes, 'note', 'notes')}${stopped ? `, ${stopped} stopped` : ''}`,
  more: (n) => `+${n}`,

  filmRoom: 'Film Room',
  you: 'You',
  archetype: 'Your archetype',
  research: 'Your research agent',
  together: 'Film Room and you',
  source: Object.freeze({
    research: 'Found in your research',
    chart: 'Found in the chart',
    dig: 'Found by Dig Deeper',
    check: 'Found by a nightly check',
    lab: 'The Correlation Lab',
    own: 'Your own words',
  }),
  planned: (nth) => `Your ${ORDINAL[nth - 1] ? `${ORDINAL[nth - 1]} ` : ''}plan`,
  reviewed: (nth) => `${NOTEBOOK_COPY.planned(nth)}, reviewed`,
  on: (where, day) => `${where}, ${day}`,
  today: 'today',

  fresh: 'New',
  state: Object.freeze({ holds: 'Still holds', true: 'Still true', stopped: 'Stopped', own: 'Your words', following: 'Following' }),

  unknown: 'Still unknown',
  act: Object.freeze({ dig: 'Dig deeper', chart: 'Open the chart' }),
  nothing: 'Nothing here yet.',
  before: 'The one before',
  after: 'The next one',
  place: (at, of) => `${at} of ${of}`,
  open: 'Open',
  back: (name) => `Your ${name} notebook`,

  partsLabel: 'Parts of this note',
  part: Object.freeze({
    visits: 'The count', moves: 'The next day', years: 'Year by year', share: 'The parts', pair: 'Then and now', quote: 'In their words', plan: 'The plan',
    compared: 'Compared', story: 'Its story',
  }),
  isItALot: (tally) => `Is ${tally} a lot?`,
  table: Object.freeze({ name: 'Average', held: 'Held', fell: 'Fell', neither: 'Neither', times: 'Times' }),
  ofTotal: (n, of) => `${n.toLocaleString('en-US')} of ${of.toLocaleString('en-US')}`,
  soFar: 'So far',
  storyToday: 'Today',
  storyNight: 'Last night',
  storyYesterday: 'Yesterday',

  take: 'What do you make of it?',
  taken: Object.freeze({ trust: 'You trust this note.', doubt: 'You doubt this note.' }),
  takes: Object.freeze({ trust: 'I trust it', doubt: 'I doubt it' }),

  held: 'held',
  fell: 'fell',
  neither: 'neither',
  visit: (result, pct) => `${result}, ${signed(pct)}`,
  lastVisits: (shown, of) => `The last ${shown} of ${of} times`,
  outOf: (n, of) => `${n} of ${of}`,
  report: 'Its report',
  bought: (price) => `In ${price}`,
  sold: (price) => `Out ${price}`,
  /** The same two days of a plan that was followed. */
  started: (price) => `Start ${price}`,
  ended: (price) => `End ${price}`,
  later: (price, day) => `${price} on ${day}`,

  ownTitle: (name) => `Your own note on ${name}`,
  ownAsk: (name) => `What did you learn about ${name}?`,
  ownAfter: 'It goes under “Our plays”, pinned to today.',
  ownSave: 'Add it to the notebook',
  ownSaving: 'Adding it',
  ownFailed: 'It was not saved. Your words are still here. Try again.',
  close: 'Close',
});
