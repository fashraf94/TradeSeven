// src/components/CommandCenter/hub/planBoardModel.js
//
// The Plans tab, session 2 — THE BOARD'S LANES, pure (the go of 23 Dec 2026, section 4). `rows` are the server's, in its order, which is
// kept inside every lane. Two halves (plans to choose from; plans followed) and three ways to arrange either:
//   - Confidence   a lane for each level, the most research first, named with the server's own word; a plan led by the archetype in a lane
//                  of its own; no evidence: "Not known yet";
//   - Time span    Short, Medium, Longer; then "No end date yet" (the server's `none`); no span: "Not known yet";
//   - Risk         a lane for each word as the server sent it: calm, average, jumpy, then any other in the order it comes; no risk:
//                  "Not known yet".
// Only a lane that holds a plan is drawn. Nothing here counts for a screen: the halves' numbers are the server's `counts`.
//
// And two rules the board shares with a plan's page, the guide and the monitoring screens (plain plan ideas, Part A; the go of 27 Dec 2026):
//   - stockOf     a company's short name, as a sentence says it;
//   - openingOf   THE SENTENCE A PLAN OPENS WITH: the row in; the whole sentence, its quoted half and the half from "If" on out. The words are
//                 hubCopy.js's; nothing is stored, and nothing is sent anywhere.
// And what could go wrong, in plain words (plain plan ideas, Part B; dark behind the server's own switch):
//   - testLineOf       the three named cases of a row's line and of the guide's sheet's, and what each shows;
//   - titledTestOf     a row's words when the plain clause leaves a number or a day out;
//   - watchedTestOf    what stands small under the sheet's sentence then: the exact test, in the plan page's words;
//   - plainSentenceOf  the plain clause as the card shows it, with its capital and its full stop.
// Reads only its arguments. No clock, no I/O.

import { PLANS_HUB_COPY as PLANS } from './hubCopy';

export const BOARD_HALVES = /* @__PURE__ */ Object.freeze({ CHOOSE: 'choose', FOLLOWED: 'followed' });
export const BOARD_SORTS = /* @__PURE__ */ Object.freeze(['confidence', 'span', 'risk']);

/** The one id of a row: a plan's id is its research session's, so it is the same before and after it is followed. */
export const rowIdOf = (row) => (row.kind === BOARD_HALVES.FOLLOWED ? row.planId : row.sessionId);

const LEVELS = /* @__PURE__ */ Object.freeze(['well', 'supported', 'thin']);
const SPANS = /* @__PURE__ */ Object.freeze(['short', 'medium', 'longer', 'none']);
const RISKS = /* @__PURE__ */ Object.freeze(['calm', 'average', 'jumpy']);
/** After every known lane, then the last one. */
const OTHER = 50;
const LAST = 99;

/** A row's lane: its key, its name and its place. */
function laneOf(row, sort) {
  const unknown = { key: 'unknown', title: PLANS.board.notKnown, place: LAST };
  if (sort === 'span') return row.span ? { key: row.span.group, title: PLANS.board.spans[row.span.group], place: SPANS.indexOf(row.span.group) } : unknown;
  if (sort === 'risk') {
    if (!row.risk) return unknown;
    const word = row.risk.word.toLowerCase();
    const place = RISKS.indexOf(word);
    return { key: `word-${word}`, title: row.risk.word, place: place < 0 ? OTHER : place };
  }
  if (row.lead === 'archetype') return { key: 'archetype', title: PLANS.board.fromArchetype, place: OTHER };
  return row.evidence ? { key: row.evidence.level, title: row.evidence.words, place: LEVELS.indexOf(row.evidence.level) } : unknown;
}

/** The lanes of one half, arranged. */
export function lanesOf(rows, sort) {
  const lanes = new Map();
  for (const row of rows) {
    const lane = laneOf(row, sort);
    if (!lanes.has(lane.key)) lanes.set(lane.key, { ...lane, rows: [] });
    lanes.get(lane.key).rows.push(row);
  }
  return [...lanes.values()].sort((a, b) => a.place - b.place);
}

/** What the arrangement measures, said on the board. The confidence line is on every one (the go's board, point 6). */
export function measuresOf(sort) {
  return sort === 'confidence' ? [PLANS.board.confidence] : [PLANS.board[sort], PLANS.board.confidence];
}

/** How many of the ring's three parts are lit: the level, never a number drawn. None without evidence. */
export function ringLitOf(evidence) {
  return evidence ? LEVELS.length - LEVELS.indexOf(evidence.level) : 0;
}

// ── a company's short name ──────────────────────────────────────────────────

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
/**
 * A stock as a sentence says it, by its short name: "Home Depot" for "The Home Depot, Inc.". ONE RULE for the guide (hub/guideModel.js hands it
 * on) and for the sentence a plan opens with (openingOf, below). It stands here, with the board, because the board draws that sentence with the
 * guide's switch off too.
 */
export function stockOf(row) {
  const whole = companyOf(row);
  let short = whole.trim().replace(/^(?:the|joint\s+stock\s+company)\s+/i, '');
  while ((FORM.test(short) || SHARE.test(short)) && !SAID_WHOLE.test(short)) short = short.replace(FORM, '').replace(SHARE, '').trim();
  return short || whole;
}

// ── the sentence a plan opens with ──────────────────────────────────────────

/** On the board's row the player's own words are cut past this many characters; a plan's own page says them whole. */
export const OPENING_WORDS_MOST = 140;
/** An offered direction's id as the catalogue writes it: small letters in words joined by hyphens. */
const OFFER_ID = /^[a-z]+(?:-[a-z]+)*$/;
/** The words' key for an offered direction's opening: the catalogue's id in camel case (hubCopy.js `opening.offered`). */
export const openingKeyOf = (offerId) => (typeof offerId === 'string' && OFFER_ID.test(offerId) ? offerId.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()) : null);
/** The opening of an offered direction, or null for an id that has none. */
function offeredOpeningOf(offerId) {
  const key = openingKeyOf(offerId);
  return key !== null && Object.hasOwn(PLANS.opening.offered, key) ? PLANS.opening.offered[key] : null;
}

/**
 * A mark that ends a player's own words: theirs is kept. A full stop, a question mark or an exclamation mark in any script (Unicode's
 * sentence terminals), or "…". THE WORDS HAVE THEIR OWN END MARK WHEN NO LETTER AND NO FIGURE STANDS AFTER THEIR LAST ONE (the plan
 * thread's ruling of 27 Dec 2026 on Part A's question 7). What may stand after it ends nothing and hides nothing: a quote mark or a
 * bracket that closes the words ('He said "stop."'), a picture such as a rocket, a character that draws nothing, and a face typed with
 * marks: "To the moon! :)" is quoted as typed, with no full stop added. A letter or a figure after the mark is more words ("Is it full?
 * yes", "Version 2.0"), and those words get the full stop.
 */
const ENDS = /[\p{Sentence_Terminal}…][^\p{L}\p{N}]*$/u;
/**
 * A mark left at the end that ends nothing, in any script: a comma, a colon, a semicolon (Unicode's marks that end a clause, less the ones
 * that end a sentence), a long dash, and the space before it. It goes, and the full stop takes its place.
 * Each set is written as "not (outside the first, or in the second)": `[^\P{A}\p{B}]` is A less B. (Written with a look-ahead, the
 * build's transformer turns the rule into a `new RegExp(...)` call; this way it stays the rule as written.)
 */
const HANGS = /(?:\s|[^\P{Terminal_Punctuation}\p{Sentence_Terminal}]|[^\P{Dash}\u2010\u2011\u2212-])+$/u;
/**
 * A hyphen or a minus sign at the end. One of them right after a word is the word's own ("rated A-", "+/-") and stays. Standing apart
 * (after a space, a mark or another dash), or more than one in a row, it is a dash like any other and goes.
 */
const HYPHENS = /[-\u2010\u2011\u2212]+$/;
const APART = /[\s\p{Terminal_Punctuation}…\p{Dash}]$/u;
/**
 * At a cut an end mark goes too, with a quote mark or a bracket that closes right after it: the mark of a cut takes its place. A space or
 * a picture after the end mark stands between them, and then all of it stays as typed (a full stop, a space and a rocket are left so).
 */
const CUT_ENDS = /[\p{Sentence_Terminal}…]+[\p{Quotation_Mark}\p{Close_Punctuation}\p{Default_Ignorable_Code_Point}]*$/u;
/** Nothing but marks that end a word ("gear," past a cut that falls after "gear"): the word before them is whole. */
const ONLY_END_MARKS = /^(?:[\p{Terminal_Punctuation}…\p{Quotation_Mark}\p{Close_Punctuation}]|[^\P{Dash}\u2010\u2011\u2212-])*$/u;
/** Words that draw nothing: spaces, and characters with no shape of their own (a pasted zero-width space). They are no words. */
const UNSEEN = /^[\s\p{Default_Ignorable_Code_Point}]*$/u;

/** The player's words on one line: a row of spaces or a line break between two words is one space, and none stands at either end. */
export const oneLineOf = (typed) => (typeof typed === 'string' ? typed.trim().replace(/\s+/g, ' ') : '');

/** The quote marks a player may type around a whole thought, as pairs: straight or curly, double or single. */
const TYPED_PAIRS = /* @__PURE__ */ Object.freeze([['"', '"'], ["'", "'"], ['\u201C', '\u201D'], ['\u2018', '\u2019']]);
/**
 * The player's words (on one line) without THE ONE PAIR OF QUOTE MARKS TYPED AROUND ALL OF THEM. The sentence quotes the words itself, so
 * a pair of their own would stand twice. The pair goes only when the words begin and end with marks that match as one pair and neither of
 * its marks stands anywhere between them. Only one pair, and everything else stays as typed: a mark at one end only, a mark inside, and
 * two pairs as in '"Cheap" is the new "premium"', where the first mark and the last are no pair (taking them would break the words). A
 * pair around nothing leaves no words, and then nothing opens the plan. (The plan thread's ruling of 27 Dec 2026 on Part A's question
 * 5, on the words' owner's condition.)
 */
export function unpairedOf(words) {
  for (const [opens, closes] of TYPED_PAIRS) {
    if (words.length < 2 || !words.startsWith(opens) || !words.endsWith(closes)) continue;
    const between = words.slice(1, -1);
    return between.includes(opens) || between.includes(closes) ? words : between.trim();
  }
  return words;
}

/** The words without what hangs at their end. A hyphen goes only when it is no part of the last word. */
function unhungOf(words) {
  let rest = words;
  for (;;) {
    const bare = rest.replace(HANGS, '');
    const hyphens = HYPHENS.exec(bare);
    if (hyphens === null) return bare;
    const before = bare.slice(0, hyphens.index);
    if (hyphens[0].length === 1 && before !== '' && !APART.test(before)) return bare;
    rest = before;
  }
}
/** The words without what a cut leaves at their end: what hangs there, and an end mark with what closes after it. */
function cutEndOf(words) {
  let rest = words;
  for (;;) {
    const bare = unhungOf(rest).replace(CUT_ENDS, '');
    if (bare === rest) return bare;
    rest = bare;
  }
}

/**
 * The player's words (on one line) as the sentence quotes them. Whole: with the mark that ends them, or a full stop when they have none; a
 * comma or a dash at their very end goes first ("The grid is full. -" is quoted as "The grid is full."). One that stands before a picture
 * or a closing mark is not at the end, and stays as typed. Past `most` characters: cut at the last whole word, and "…" is the mark that
 * ends them: no full stop follows it, and an end mark that would stand right before it goes.
 * Words that are nothing but hanging marks keep them all, and get the full stop like any words with no end mark (a comma alone is quoted
 * as ",.").
 */
export function quotedWordsOf(words, most) {
  const letters = [...words];
  if (most === null || letters.length <= most) {
    const ended = unhungOf(words) || words;
    return ENDS.test(ended) ? ended : `${ended}.`;
  }
  const kept = letters.slice(0, most).join('');
  const past = letters.slice(most).join('');
  // The word the cut falls in is whole when a space follows the cut, or only marks that end the word and then a space ("gear, and" cut
  // after "gear"; never "1,000" cut after "1"). Else that word goes too, when there is one before it.
  const whole = ONLY_END_MARKS.test(past.slice(0, past.search(/\s|$/)));
  const wholeWords = whole || !kept.includes(' ') ? kept : kept.slice(0, kept.lastIndexOf(' '));
  return `${cutEndOf(wholeWords) || wholeWords.trimEnd()}…`;
}

/**
 * THE SENTENCE A PLAN OPENS WITH (plain plan ideas, Part A; the plan thread's go of 27 Dec 2026), from the row's own facts: where the plan
 * came from (`cameFrom`, the server's code), the player's words (`direction`) and the company. Every word of it is hubCopy.js's (`opening`).
 *   - an offered direction: its own approved sentence, by the catalogue's id. It quotes nothing: the player typed nothing;
 *   - words the player typed, a thought or an area: their words in quotes (less a pair of quote marks typed around all of them), then
 *     the half from "If" on;
 *   - an offered direction whose id has no sentence: it reads as an area, in the direction's own words;
 *   - only a company or a ticker, or a row that says nothing of where it came from: null. Nothing opens it, and the page is as it was.
 * `most`: cut the player's words past that many characters (the board's row); null says them whole (a plan's own page).
 * @returns {{ kind: 'offered'|'thought'|'area', whole: string, said: string|null, then: string } | null}  the whole sentence, its quoted half
 *          (null when nothing is quoted), and the half from "If" on
 */
export function openingOf(row, { most = null } = {}) {
  const from = row?.cameFrom;
  if (!from) return null;
  const company = stockOf(row);
  const offered = from.kind === 'offered' ? offeredOpeningOf(from.offerId) : null;
  if (offered !== null) {
    const then = offered(company);
    return { kind: 'offered', whole: then, said: null, then };
  }
  const kind = from.kind === 'thought' ? 'thought' : from.kind === 'area' || from.kind === 'offered' ? 'area' : null;
  const words = unpairedOf(oneLineOf(row.direction));
  if (kind === null || UNSEEN.test(words)) return null;
  const said = PLANS.opening[kind].said(quotedWordsOf(words, most));
  const then = PLANS.opening[kind].then(company);
  return { kind, whole: [said, then].join(' '), said, then };
}

// ── what could go wrong, in plain words (plain plan ideas, Part B; the plan thread's go of 27 Dec 2026, section 1) ───────────────────────
// The server sends a plan's test in plain words only with its own switch on, and only a line it checked. No file of the screens reads that
// switch: a row that was sent no plain test is today's row.

/**
 * THE THREE CASES of the line on what could go wrong, on a row and on the guide's sheet (the server decides which; this names it):
 *   KEEPS_ALL       the plain clause keeps every number and day of the stored test (or the stored test holds none): it stands after "Wrong if";
 *   LEAVES_ONE_OUT  the plain clause leaves one out, so it never stands after "Wrong if" (the founder's yes of Dec 29, 2026). A row says it after
 *                   the card's own title. The guide's sheet, whose head says that title already, shows it as a sentence with the exact test under it;
 *   NO_PLAIN_LINE   there is no plain line: it was refused or is missing, the plan is an older one, or the switch sends none. Today's line.
 */
export const TEST_CASES = /* @__PURE__ */ Object.freeze({ KEEPS_ALL: 'keeps_all', LEAVES_ONE_OUT: 'leaves_one_out', NO_PLAIN_LINE: 'no_plain_line' });

/**
 * What a case shows: the plain clause after "Wrong if"; today's line; or the plain clause under the card's own title. Each is a plain word of
 * its own, so a build with the form's switch off drops them all (a value read off the table would keep the table).
 */
const SHOWS_PLAIN = 'plain';
const SHOWS_TODAY = 'today';
const SHOWS_TITLED = 'titled';
export const TEST_SHOWS = /* @__PURE__ */ Object.freeze({ PLAIN: SHOWS_PLAIN, TODAY: SHOWS_TODAY, TITLED: SHOWS_TITLED });

/** WHAT CASE 2 SHOWS: the plain clause under the card's own title, in place of "Wrong if" (the founder's yes of Dec 29, 2026). This one line decides it. */
export const LEAVES_ONE_OUT_SHOWS = SHOWS_TITLED;

/** Which of the three cases a row is. A plain test that names no case this file knows is no plain line. */
export function testCaseOf(row) {
  const plain = row?.plainTest;
  if (!plain || typeof plain.clause !== 'string' || plain.clause.trim() === '') return TEST_CASES.NO_PLAIN_LINE;
  return plain.case === TEST_CASES.KEEPS_ALL || plain.case === TEST_CASES.LEAVES_ONE_OUT ? plain.case : TEST_CASES.NO_PLAIN_LINE;
}

/**
 * The line on what could go wrong of a row (the board's, and the guide's sheet's): its case, what that case shows, and the clause to show,
 * which is the plain one or today's stored line. Null for a row with no test line: nothing is drawn, as today.
 * @param {string} [leavesOneOut]  what case 2 shows; the shipped answer unless a test asks for another
 * @returns {{ case: string, shows: string, clause: string } | null}
 */
export function testLineOf(row, leavesOneOut = LEAVES_ONE_OUT_SHOWS) {
  if (!row?.test?.line) return null;
  const which = testCaseOf(row);
  const asked = which === TEST_CASES.KEEPS_ALL ? TEST_SHOWS.PLAIN : which === TEST_CASES.LEAVES_ONE_OUT ? leavesOneOut : TEST_SHOWS.TODAY;
  const shows = asked === TEST_SHOWS.PLAIN || asked === TEST_SHOWS.TITLED ? asked : TEST_SHOWS.TODAY;
  return { case: which, shows, clause: shows === TEST_SHOWS.TODAY ? row.test.line : row.plainTest.clause };
}

/** Case 2 on a row: the card's own title, then the plain clause with its small first letter. A row's line has no end mark, so none is put here. */
export const titledTestOf = (clause) => `${PLANS.chart.risk}: ${clause}`;

/** Case 2 on the guide's sheet, small under the sentence: what the agent watches for, the exact test, in the plan page's own words. */
export const watchedTestOf = (agent, line) => PLANS.chart.watches(agent, line);

/**
 * The plain clause as the card "What could go wrong" shows it, and the guide's sheet in case 2: a capital on its first letter and a full stop
 * at its end. A clause is stored with neither. One that ends in a point already (the server lets a clause end in "U.S.") gets no second one.
 */
export function plainSentenceOf(clause) {
  const words = typeof clause === 'string' ? clause.trim() : '';
  if (words === '') return null;
  const [first] = words;
  const capital = first.toLocaleUpperCase('en-US') + words.slice(first.length);
  return ENDS.test(capital) ? capital : `${capital}.`;
}

/** The small chart: the index as one line in a `width` by `height` box, or null with no path. No price is known here. */
export function chartLineOf(path, width, height, pad = 3) {
  if (!Array.isArray(path) || path.length < 2) return null;
  const low = Math.min(...path);
  const range = Math.max(...path) - low;
  return path.map((v, i) => {
    const x = (i / (path.length - 1)) * width;
    const y = range === 0 ? height / 2 : pad + (1 - (v - low) / range) * (height - 2 * pad);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}
