// api/_utils/sharedResearch/form.js
//
// The research form, slice A (beta task 1.2) — THE FORM'S RULES, pure. The agent fills a fixed form for one idea in two
// passes; code decides every count, every date and every rule that needs no judgment (prompt §1 rule 6). Dark behind
// SHARED_RESEARCH_FORM_MODE: only the route's `form` action calls this module.
//
//   pass 1 (the stocks)   step `find`: the money flow first, the premise, up to three candidates, the context names;
//                         step `link` (only when a candidate's link is not yet supported): one link per such candidate
//   the choice            the player's pick (any stock on the list, a context name included) or the agent's (only a
//                         candidate: the first); a ticker-first input is the choice and skips pass 1
//   pass 2 (the form)     steps `fill` while a search is still allowed and a step is held back; then `retry` (no search)
//                         for the fields still open; then the form is final: every field `filled` or `not_verified`
//                         with its reason in plain words, the match check, the state
//   the peer map          (beta task 1.4) once the form is final, code joins the chosen stock's map peers to the agent's
//                         (peersWithMapOf); the agent never sees them: no model step runs after that point
//   the read              (beta task 1.5) a sentence form's first request: one call with no search reads the sentence,
//                         and code decides its route (formRoute.js), only ever tightening. An idea then runs the steps
//                         above, their words and checks unchanged; a direction runs step `area` in place of `find` (no
//                         flow, no premise); one company becomes the choice; `none` ends with a fixed line. A form with no
//                         route block (opened before the read, or a ticker) runs exactly as before
//
// The step's own checks are called, never copied: validateStepTurn (stepSchema.js) builds this step's findings, after a
// screen that drops one bad finding instead of failing the step (rule 7); forbiddenIn, strayTickersOf, strayNumberOf
// and removalUnitsOf read every line the model writes that the player will read, one whole unit at a time (faults 4 to
// 6); the question goes through investigationQuestion.js proposedQuestionOf with the form's narrow price check (ruling
// R5). A peer map peer's quote is its file's own words, shown as the file has them, and its link sentence is either the
// connections file's own (task 1.4) or one code writes for a customer link (task 1.7, mapLinkWords.js): no model writes
// a word of either, so these checks do not read them.
//
// Nothing here calls a model, reads a store or the network, or reads a clock: the route hands in `nowIso` and `todayEt`.

import {
  FORM_SCHEMA_ID, FORM_STEP_MAX, FORM_PASS1_STEPS_MAX, FORM_SEARCHES_MAX, FORM_CANDIDATES_MAX, FORM_CANDIDATE_ROLES,
  FORM_PEERS_MIN, FORM_PEERS_MAX, FORM_PEER_RELATIONS, FORM_WRONG_IF_CHECKS, FORM_PRICE_MOVE_PERCENTS, FORM_PRICE_DIRECTIONS,
  FORM_PREMISE_STALE_DAYS, FORM_FIELDS, RELATIONSHIP_ROLES, ROLE_SEPARATOR, INVESTIGATION_QUESTION_MAX, FORM_STEP_FINDINGS_MAX,
  FORM_EARNINGS_LOOKAHEAD_SESSIONS, FORM_PREMISE_CLAIMS, FORM_EVENT_WORDS, FORM_FAILED_STEPS_MAX, FORM_COMPLETE_NEEDS_PEERS,
  FORM_WORDS_VERSION, FORM_AREA_WORDS_VERSION,
} from '../../../src/constants/sharedResearch.js';
import { FINDING_FACT_MAX_LEN, buildFinding, currentFindingsOf } from '../researchRecords/model.js';
import {
  validateStepTurn, forbiddenIn, strayTickersOf, excusingUniverseOf, strayNumberOf, removalUnitsOf, dateMentionsOf,
  numberTokensOf, ACRONYMS, INDEX_NAMES, isUndated,
} from './stepSchema.js';
import { gameUniverse, resolveSymbol, nameAsTickerOf, isSameCompany, namesCompany, coreNameOf, splitRole } from './companies.js';
import { EVERYDAY_NAMES } from './everydayNames.js';
import {
  lookupGameName, lookupKeyOf, lookupName, soleRunsOf, isEverydayNameOf, lookupFullName, lookupShareClassName, fullNameKeyOf, formsAlikeOf,
  symbolsHoldingWord,
} from './sessionUniverse.js';
import { LOWER_CASE_NAMES } from './lowerCaseNames.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { researchNameOf } from '../researchUniverse.js';
import { proposedQuestionOf } from './investigationQuestion.js';
import { FORM_NAMES_A_PRICE, POINTS_BACK, FORM_CONFIDENCE, FORM_CONFIDENCE_ASKED, FORM_RELATIVE_DATE, FORM_NO_LISTED_PAID, FORM_NO_AREA_SELLER } from './formWords.js';
import { BUILDER_FORECAST } from './thesisWords.js';
import { FORM_FINDING_KINDS, PREMISE_STATES, FORM_IF_RIGHT } from './formSchema.js';
import { nextCheckOf, priceLevelOf, sessionAfter } from './formSchedule.js';
import { shareKindOf } from './mapLinkWords.js';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const NUMBER_WORDS = Object.freeze({
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
});
const NUMBER_WORD = `(?:${Object.keys(NUMBER_WORDS).join('|')})`;
const PERCENT_WORDS = new RegExp(String.raw`\b(${NUMBER_WORD})(?:[-\s](${NUMBER_WORD}))?\s+(?:percent|per\s+cent)\b`, 'gi');
const FRACTIONS = Object.freeze({ half: 50, halves: 50, third: 100 / 3, thirds: 100 / 3, quarter: 25, quarters: 25, fifth: 20, fifths: 20, tenth: 10, tenths: 10 });
const COUNTS = Object.freeze({ a: 1, one: 1, two: 2, three: 3, four: 4 });
/** A fraction that names a period or a count, never a share of the price: "half-year", "third-quarter results" (review R3-5). */
const NOT_A_PERIOD = String.raw`(?![-\u2013]|\s+(?:quarters?|half|years?|period|time|round|results?|earnings|report)\b)`;
/**
 * A share of the price in a price wrong-if's words: "by half", "by more than a fifth", "cut in half", or a share named
 * as one of its value or price ("two-thirds of its value"). A price wrong-if is about the stock by its build, so a share
 * is read wherever it stands (review R4-4); only a period ("half-year"), "a quarter of the dealers" and the like are not.
 * "as orders fall by a third" is read, and costs a retry: the trade named in review round 4.
 */
const SHARE_OF_PRICE = new RegExp(String.raw`\b(?:by\s+(?:(?:more\s+than|over|at\s+least|nearly|almost|about|roughly|around|close\s+to)\s+)?(?:(a|one|two|three|four)[-\s])?(half|halves|thirds?|quarters?|fifths?|tenths?)\b${NOT_A_PERIOD}|in\s+(half)\b${NOT_A_PERIOD}|(a|one|two|three|four)[-\s](half|thirds?|quarters?|fifths?|tenths?)\s+of\s+(?:its|their|the)\s+(?:(?:stock|share|market)\s+)?(?:value|price|worth)\b)`, 'gi');
/** A multiple's verb with no object after it, and no "-digit", "digits", "blow" or "bottom": never "doubled its dividend". */
const NO_OBJECT = String.raw`(?![-\u2013]|\s+(?:digits?|its|their|the|a|an|his|her|our|blow|whammy|bottom|top|down|dip|time|shift)\b)`;
/**
 * A multiple in a price wrong-if's words: "Deere halves", "the shares could double", "until they halve" — read
 * wherever it stands, as a price wrong-if is about the stock (review R4-4). Never "a double-digit drop", "by double
 * digits", "after it doubled its dividend" (reviews R3-5) or a halving named as a thing ("the next Bitcoin halving").
 */
const STOCK_MULTIPLE = new RegExp(String.raw`\b(doubl|tripl|halv)(?:e|es|ed)\b${NO_OBJECT}|(?<!\b(?:the|a|an|next|last|this|that|its|bitcoin|crypto)\s+(?:\w+\s+)?)\b(doubl|tripl|halv)ing\b${NO_OBJECT}`, 'gi');
const MULTIPLES = Object.freeze({ doubl: 100, tripl: 200, halv: 50 });
/**
 * The percents a text states, as numbers: in digits ("15%", "15 percent", "15 per cent"), in words ("fifteen percent",
 * "twenty-five per cent"), as a share of the price ("by half", "by more than a fifth", "two-thirds of its value", "cut in
 * half") and as a multiple ("Deere halves"). A price wrong-if's percent is the list's, so no other may stand in its words
 * (reviews R2-5, R4-4). Beta task 1.5 reads it, unchanged, for a figure in the player's sentence (formRoute.js).
 */
export function percentsIn(text) {
  const s = String(text ?? '');
  const out = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:%|percent\b|per\s+cent\b|pct\b)/gi)].map((m) => Number(m[1]));
  for (const m of s.matchAll(PERCENT_WORDS)) out.push(NUMBER_WORDS[m[1].toLowerCase()] + (m[2] ? NUMBER_WORDS[m[2].toLowerCase()] : 0));
  for (const m of s.matchAll(SHARE_OF_PRICE)) out.push(COUNTS[(m[1] ?? m[4] ?? 'a').toLowerCase()] * FRACTIONS[(m[2] ?? m[3] ?? m[5]).toLowerCase()]);
  for (const m of s.matchAll(STOCK_MULTIPLE)) out.push(MULTIPLES[(m[1] ?? m[2]).toLowerCase()]);
  return out;
}
/** A YYYY-MM-DD day that is on the calendar ("2027-02-30" is not: Date.parse would roll it on to March 2). */
export const isCalendarDay = (d) => typeof d === 'string' && ISO_DAY.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`)) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;
const daysBetween = (fromDay, toDay) => Math.round((Date.parse(`${toDay}T12:00:00Z`) - Date.parse(`${fromDay}T12:00:00Z`)) / DAY_MS);
const FORBIDDEN_OPTIONS = Object.freeze({ reportedPlans: true, units: true });
const NOTES_MAX = 80;
const CONTEXT_MAX = 24;
const FIELD_TEXT_MAX = 200;
const LINE_MAX = 300;
const EXCHANGE_TEXT_ROOM = 1900;

// ── names ───────────────────────────────────────────────────────────────────

/** The company's display name (small thing 2: every line about a company shows its name with its symbol). */
export function displayNameOf(symbol, names = {}) {
  if (!symbol) return null;
  return (typeof names[symbol] === 'string' && names[symbol]) || GAME_COMPANY_NAMES[symbol] || researchNameOf(symbol) || symbol;
}

/**
 * A company named in words → its symbol on the session's list (fault 1): the game list's names data on a game-list
 * session; on a research session the research lookup first, then the game list's names when no research-only company
 * shares them. Exactly one company, or none. The player's typed input reads this one (readFormInput), as before.
 */
function symbolByName(name, universe) {
  const n = clean(name);
  if (!n) return null;
  const found = universe?.research === true
    ? ((typeof universe.lookupName === 'function' ? universe.lookupName(n) : null) ?? lookupGameName(n, { research: true }))
    : lookupGameName(n);
  return found ? resolveSymbol(found, universe) : null;
}

/**
 * A company the MODEL named in words → its symbol (companyOf): symbolByName, then, only where it gives none (beta task
 * 1.6, 3.2), a full listed name is its own company on every list ("Apple Inc.", "Alphabet Inc Class A":
 * sessionUniverse.js lookupFullName), its company-form words read alike on a research session only ("Packaging
 * Corporation of America", C8 below); then a name that is the one name of a
 * company's share classes gives the ordinary share the table names ("McCormick" → MKC, "Alphabet" → GOOGL:
 * lookupShareClassName, ruling C7). Never the player's typed input (readFormInput keeps symbolByName, ruling C10).
 */
function symbolByModelName(name, universe) {
  const found = symbolByName(name, universe);
  if (found) return found;
  const n = clean(name);
  if (!n) return null;
  const research = universe?.research === true;
  // C8, company-form words read alike, ON A RESEARCH SESSION ONLY: on the game list the reading changed a request of a
  // saved game-list form (form-a4-fresh4 B1-r2, "Packaging Corporation of America" → PKG), so under the plan's go it
  // holds there. A game-list session reads a full name only as listed. A KNOWN DIFFERENCE BETWEEN THE TWO LISTS, as
  // with the comma note in companyOf.
  const wider = lookupFullName(n, { research, formsAlike: research }) ?? lookupShareClassName(n, { research });
  return wider ? resolveSymbol(wider, universe) : null;
}

/** A name with its words in brackets removed: "WM (Waste Management)" → "WM". */
const outsideBracketsOf = (name) => clean(String(name ?? '').replace(/\s*\([^)]*\)\s*/g, ' '));
/** The words before a name's first comma, when a note follows it and no bracket comes first; else null (beta task 1.6, C2). */
const commaHeadOf = (name) => {
  const m = /^([^,()]+),\s*\S/.exec(String(name ?? ''));
  return m ? clean(m[1]) : null;
};
/** Is this text the symbol's whole listed name, as either lookup key reads it ("Match Group" for Match Group Inc)? */
const isWholeListedNameOf = (text, symbol, names = {}) => {
  const listed = displayNameOf(symbol, names);
  return lookupKeyOf(text) !== '' && (lookupKeyOf(text) === lookupKeyOf(listed) || fullNameKeyOf(text) === fullNameKeyOf(listed));
};

/**
 * A company the model wrote as `{ name, symbol }` → `{ name, symbol }` on the session's list, or with symbol null. A
 * symbol stands only when the name (if any) is that company's; else the name is looked up (fault 1), then read as a
 * ticker written as a name.
 *
 * The second repair round (the founder's answer to Q-A): before the symbol is dropped, the name with its words in
 * brackets removed is tried by the same test — the identity test, then the name lookups — and the symbol stands when
 * that name is the company: a name that would have passed had it been written without its note. Never the bracketed
 * words alone: "Meta Materials (META)" is not Meta Platforms, and stays refused.
 *
 * Beta task 1.6 (3.2, ruling C2): ON A RESEARCH SESSION ONLY, a name followed by a note after a comma keeps its symbol
 * when the words before the first comma are that symbol's whole listed name, its company-form words read alike ("Match
 * Group, the company behind Tinder" with MTCH). Never a part of the name, never the note. A KNOWN DIFFERENCE BETWEEN THE
 * TWO LISTS: a game-list session keeps the behaviour Gate A was read on, so there such a name still loses its symbol.
 */
export function companyOf(raw, { universe = gameUniverse, names = {} } = {}) {
  const name = clean(raw?.name).slice(0, 120);
  let symbol = resolveSymbol(clean(raw?.symbol), universe);
  const isIt = (n, s) => isSameCompany(n, { symbol: s, name: displayNameOf(s, names) }, universe) || (symbolByModelName(n, universe) ?? nameAsTickerOf(n, universe)) === s;
  if (symbol !== null && name && !isSameCompany(name, { symbol, name: displayNameOf(symbol, names) }, universe)) {
    const outside = outsideBracketsOf(name);
    const head = universe?.research === true ? commaHeadOf(name) : null;
    if (!(outside && outside !== name && isIt(outside, symbol)) && !(head && isWholeListedNameOf(head, symbol, names))) symbol = null;
  }
  if (symbol === null && name) symbol = symbolByModelName(name, universe) ?? nameAsTickerOf(name, universe);
  return { name: symbol ? displayNameOf(symbol, names) : name, symbol };
}

const keyOf = (c) => (c.symbol ? `$${c.symbol}` : `~${coreNameOf(c.name).toLowerCase()}`);
/** One company, as the form reads it: the same symbol, or (neither with a symbol) the same core name. */
export const sameCompany = (a, b) => keyOf(a) === keyOf(b);
/** "Eaton (ETN)" — a name with no symbol stands alone. */
export const labelOf = (c) => (c?.symbol ? `${c.name || c.symbol} (${c.symbol})` : String(c?.name ?? ''));

// ── the input: ticker-first or a sentence (prompt §2.1) ─────────────────────

const FILLER = /^(?:stocks?|shares?|ticker|the|company)$/i;
/** "stocks" asks about a group of stocks, never one company ("AI stocks", "Bank stocks"): such input is an idea (Q3). */
const PLURAL_STOCKS = /^stocks$/i;
/**
 * Is the name the player typed one company, as the ticker-first read takes it (the founder's answer to Q3)? Its whole
 * listed name ("Deere", "Home Depot"), a listed everyday name ("Uber"), or a run of its name's words that no other listed
 * name holds, on the game list or in the directory ("Chipotle"). A word that only begins a company's name and that
 * another listed name also holds, anywhere in it, is not one company: "Bank" (Bank of America, and other banks in the
 * directory), "United" (United Parcel Service, United Airlines), "Air" (Air Products; Delta Air Lines holds it too).
 */
function oneCompanyNamed(said, symbol) {
  const key = lookupKeyOf(said);
  const name = displayNameOf(symbol);
  return key === lookupKeyOf(name) || isEverydayNameOf(said, symbol) || soleRunsOf(name, symbol).includes(key);
}
const TICKER_SHAPED = /^[A-Z]{1,5}(?:[.-][A-Z])?$/;

/**
 * How the input is read. Ticker-first only when the WHOLE input is a stock: one symbol in capitals on the session's
 * list, or one company's name on it (by the list's names), with nothing else but a leading "$", end punctuation and the
 * filler words "stock", "share", "shares", "ticker", "the", "company" at its ends. A capital ticker-shaped word the list
 * does not hold is refused before any call ("TSM is not on this session's list"). Anything else is a sentence: when in
 * doubt, it is a sentence. The founder's answer to Q3: the plural "stocks" makes any input an idea ("AI stocks"), and a
 * name is one stock only when it names one company (oneCompanyNamed: "Bank" and "United" are ideas).
 * @returns {{ read: 'ticker', symbol: string } | { read: 'sentence', symbol: null } | { read: 'off_list', word: string }}
 */
export function readFormInput(text, { universe = gameUniverse } = {}) {
  const words = clean(text).replace(/^\$/, '').replace(/[.!?]+$/, '').split(' ').filter(Boolean);
  const sentence = { read: 'sentence', symbol: null };
  if (words.length === 0 || words.length > 6 || words.some((w) => PLURAL_STOCKS.test(w))) return sentence;
  let a = 0;
  let b = words.length;
  while (a < b && FILLER.test(words[a])) a += 1;
  while (b > a && FILLER.test(words[b - 1])) b -= 1;
  const core = words.slice(a, b);
  if (core.length === 0) return sentence;
  if (core.length === 1 && /^\$?[A-Z][A-Z0-9.-]*$/.test(core[0])) {
    const word = core[0].replace(/^\$/, '');
    const symbol = resolveSymbol(word, universe);
    if (symbol) return { read: 'ticker', symbol };
    // refused only when it is a stock the directory knows ("TSM" on the game list); any other word is a sentence ("GPU")
    if (TICKER_SHAPED.test(word) && !ACRONYMS.includes(word) && !INDEX_NAMES.includes(word) && researchNameOf(word)) return { read: 'off_list', word };
    return sentence;
  }
  // a name: the whole input first ("Deere & Company"), then without its filler ("the Home Depot shares")
  for (const candidate of [words.join(' '), core.join(' ')]) {
    const symbol = symbolByName(candidate, universe);
    if (symbol && oneCompanyNamed(candidate, symbol)) return { read: 'ticker', symbol };
  }
  return sentence;
}

// ── the stored form (prompt §2.3) ───────────────────────────────────────────

const NOT_YET = 'Not filled yet.';
const CLOSE_UNREAD = 'The latest close could not be read, so the price level could not be set.';
/** A peer past the cap, and a peer off the session's list: the agent's and the peer map's alike. */
const PEERS_CAPPED = 'Only three peers are kept.';
export const PEER_OFF_LIST = 'It is not on this session\'s stock list.';
const openField = (extra = {}) => ({ state: 'not_verified', reason: NOT_YET, ...extra });
const emptyFields = () => ({
  question: openField({ text: null, findingIds: [], askedShorter: false }),
  fact: openField({ text: null, findingId: null, url: null, publishedDate: null }),
  wrongIf: openField({ text: null, check: null, value: null, findingIds: [] }),
  peers: openField({ items: [], dropped: [] }),
  nextCheck: openField({ date: null, rule: null, what: null, firstCheckSessions: null, reviewSessions: null, earningsWithin15: [], earningsRead: null }),
});

/** The form a session opens with. `input`: readFormInput's answer (sentence or ticker). */
export function openingFormOf({ text, input, universe = gameUniverse, names = {}, nowIso }) {
  const ticker = input?.read === 'ticker';
  return {
    schema: FORM_SCHEMA_ID,
    wordsVersion: FORM_WORDS_VERSION,
    input: { text, read: ticker ? 'ticker' : 'sentence', symbol: ticker ? input.symbol : null },
    list: universe?.research === true ? 'research' : 'game',
    premise: null,
    flow: null,
    candidates: [],
    pending: [],
    context: [],
    blocked: null,
    choice: ticker ? { symbol: input.symbol, name: displayNameOf(input.symbol, names), by: 'ticker', fromContext: false } : null,
    fields: emptyFields(),
    match: null,
    state: 'running',
    pass: ticker ? 2 : 1,
    next: 'step',
    steps: [],
    failedSteps: [],
    stepsUsed: 0,
    searches: 0,
    costUsd: 0,
    notes: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/** The fields still open (pass 2). The next check is open until its `what` is written; code sets its date at the end. */
export const openFieldsOf = (form) => FORM_FIELDS.filter((k) => (k === 'nextCheck' ? !form.fields.nextCheck.what
  : k === 'wrongIf' ? form.fields.wrongIf.state !== 'filled' && form.fields.wrongIf.awaitingClose !== true
    : form.fields[k].state !== 'filled'));

/**
 * The next step's kind, or null when the form waits for the choice or is final. Pass 1: `find`, then `link` only while
 * a candidate waits for a link (and a search and a pass-1 step are left). Pass 2: `fill` while a search is left and a
 * step is held back; then the `retry` (no search). Searches stay within three: no step that searches runs once three
 * are spent (a failed attempt's search counts too), and a form left with nothing it can run settles (failedFormStep).
 */
export function formStepKindOf(form) {
  if (!form || form.state !== 'running' || form.stepsUsed >= FORM_STEP_MAX) return null;
  // beta task 1.5: a sentence form's read step comes first (its own request); a form with no route block never reads
  if (form.route?.state === 'unread') return 'read';
  if (form.pass === 1) {
    const pass1 = form.steps.filter((s) => s.pass === 1).length;
    if (pass1 === 0) return form.searches < FORM_SEARCHES_MAX ? (isDirectionForm(form) ? 'area' : 'find') : null;
    if (form.pending.length > 0 && pass1 < FORM_PASS1_STEPS_MAX && form.searches < FORM_SEARCHES_MAX) return 'link';
    return null;
  }
  if (!form.choice) return null;
  return form.searches < FORM_SEARCHES_MAX && form.stepsUsed < FORM_STEP_MAX - 1 ? 'fill' : 'retry';
}

/**
 * The choice, applied before pass 2's first step. `{ agent: true }`: the first candidate (the agent may choose only a
 * candidate). `{ symbol }`: the player's pick, any stock on the session's list — a context name too, recorded as the
 * player's. A refusal never costs a step.
 * @returns {{ ok: true, form: object } | { ok: false, reason: string }}
 */
export function chooseIn(form, choice, { universe = gameUniverse, names = {} } = {}) {
  if (!form || form.pass !== 1 || form.next !== 'choose' || form.state !== 'running') return { ok: false, reason: 'not_choosing' };
  let picked = null;
  if (choice?.agent === true) {
    const first = form.candidates[0];
    if (!first) return { ok: false, reason: 'no_candidate' };
    picked = { symbol: first.symbol, name: first.name, by: 'agent', fromContext: false };
  } else {
    const symbol = resolveSymbol(clean(choice?.symbol), universe);
    if (!symbol) return { ok: false, reason: 'not_on_list' };
    picked = { symbol, name: displayNameOf(symbol, names), by: 'player', fromContext: form.context.some((c) => c.symbol === symbol) };
  }
  return { ok: true, form: { ...form, choice: picked, pass: 2, next: 'step' } };
}

// ── beta task 1.5: the read step's route on the stored form ─────────────────────────────────────────────────────────

/** A form whose read routed it as a direction: pass 1's first step is `area`, with no flow and no premise. */
export const isDirectionForm = (form) => form?.route?.kind === 'direction';

/**
 * The form a sentence opens with on the route: it waits for its read step (formStepKindOf answers `read`). A ticker form
 * never reads. openingFormOf itself is unchanged, so every form built without this runs as before.
 */
export const awaitingReadOf = (form) => (form?.input?.read === 'sentence' ? { ...form, route: { state: 'unread' } } : form);

/** Every field's reason on a `none` form: nothing was looked for (the plan's ruling on Q-H). */
export const NOT_RESEARCHED = 'Nothing was researched for these words.';

/**
 * The form after its read step (formRoute.js decided `route`). The read is no step of the form's: `stepsUsed`, `steps`,
 * `failedSteps` and `searches` stay as they are (the plan's ruling on Q3), so an idea's form runs find exactly as on main;
 * the read's cost joins `costUsd` and is also kept on the route (Q-F).
 *   idea, direction  pass 1 as it stands: find, or the area step;
 *   one_company      the company is the choice (`by: 'sentence'`) and pass 2 comes next, as a ticker's does;
 *   none             the form ends: incomplete, done, blocked `not_researchable`, every field not verified (Q-H).
 */
export function formReadOf(form, route, { names = {}, nowIso }) {
  const costUsd = Math.round((form.costUsd + (Number.isFinite(route.costUsd) ? route.costUsd : 0)) * 1e6) / 1e6;
  const read = { ...form, route, costUsd, updatedAt: nowIso };
  if (route.kind === 'one_company') {
    return { ...read, choice: { symbol: route.company.symbol, name: displayNameOf(route.company.symbol, names), by: 'sentence', fromContext: false }, pass: 2, next: 'step' };
  }
  if (route.kind === 'none') {
    const fields = Object.fromEntries(FORM_FIELDS.map((k) => [k, { ...form.fields[k], state: 'not_verified', reason: NOT_RESEARCHED }]));
    return { ...read, fields, blocked: 'not_researchable', state: 'incomplete', next: 'done' };
  }
  // a direction has no money flow and no premise to check (3.3), from its read on, however its area step ends (review
  // DWA-8); the area step's prompt prints a flow only when it names a company, so it reads as it did
  if (route.kind === 'direction') return { ...read, flow: { payers: [], bought: '', paid: [] }, premise: { ...AREA_PREMISE } };
  return read;
}

/**
 * The form as an answer or a read-back carries it to the player: the model's own line on the route block is stored and
 * never sent (the plan's ruling on Q-H; review DWA-2). A form with no route block, or none with a line, is the same object.
 */
export function formViewOf(form) {
  if (!form?.route || !Object.prototype.hasOwnProperty.call(form.route, 'line')) return form;
  return { ...form, route: Object.fromEntries(Object.entries(form.route).filter(([k]) => k !== 'line')) };
}

// ── lines the player reads: whole units, checked alone (rule 7, faults 4 to 6) ──

/**
 * The honesty rules (prompt §1 rule 5) on any words of the model's the form keeps — a line, a figure, a name: a
 * forbidden pattern (a company's reported plan passes — fault 5); the builder's own forecasts, praise and odds
 * (thesisWords.js BUILDER_FORECAST, called, not copied); a confidence word; a price target. The rule's name, else null.
 */
export function wordsFailOf(text, { partnerName = null, priceMove = true } = {}) {
  const s = clean(text);
  if (!s) return null;
  if (forbiddenIn(s, { partnerName, ...FORBIDDEN_OPTIONS }).length > 0) return 'forbidden';
  // priceMove false: on a price wrong-if's words only: they state the stock's move by design (review R2-3)
  if (Object.entries(BUILDER_FORECAST).some(([rule, re]) => (priceMove || rule !== 'price_move') && re.test(s)) || FORM_CONFIDENCE.test(s)) return 'forecast';
  if (FORM_NAMES_A_PRICE.test(s)) return 'names_a_price';
  return null;
}

/**
 * Keep the units of a model text that pass; remove the rest whole, with a note each. A unit fails on the honesty rules
 * (wordsFailOf), a word in capitals no list holds, a date where code sets the date (a calendar date or a relative one),
 * a number the held findings do not hold, — after any removal — a pointer back at a removed unit (fault 6), and the
 * field's length: a unit that would run past it is left out whole and the units after it still count. Shortening ends
 * at a unit, never inside one.
 * @returns {{ text: string|null, removed: string[], removedText: { code: string, text: string }[] }}  `removedText` (beta
 *   task 2.2, the event record; ruling Q-C): each removed unit as it was written, with its code, in the order of
 *   `removed`. It is internal: the form never stores or shows it (ruling Q-B).
 */
export function keptLinesOf(text, { partnerName = null, scan, held = null, max = LINE_MAX, noDates = false, priceMove = true }) {
  const removed = [];
  const removedText = [];
  let out = '';
  for (const unit of removalUnitsOf(clean(text))) {
    let why = wordsFailOf(unit, { partnerName, priceMove });
    if (!why) {
      if (strayTickersOf(unit, scan.universe).length > 0) why = 'stray_ticker';
      else if (noDates && (dateMentionsOf(unit).length > 0 || FORM_RELATIVE_DATE.test(unit))) why = 'names_a_date';
      else if (held !== null && strayNumberOf(unit, held) !== undefined) why = 'unsupported_number';
      else if (removed.length > 0 && POINTS_BACK.test(unit)) why = 'points_back';
      else if ((out ? out.length + 1 : 0) + unit.length > max) why = 'too_long';
    }
    if (why) {
      removed.push(why);
      removedText.push({ code: why, text: unit });
    } else out = out ? `${out} ${unit}` : unit;
  }
  return { text: out || null, removed, removedText };
}

const REMOVED_REASONS = Object.freeze({
  forbidden: 'A sentence broke an honesty rule (advice, a forecast, a confidence word or a promise to trade) and was removed.',
  forecast: 'A sentence made a forecast, praised a stock, gave odds or used a confidence word, and was removed.',
  names_a_price: 'A sentence named a price target and was removed.',
  stray_ticker: 'A sentence held a symbol that is not on the list and was removed.',
  unsupported_number: 'A sentence held a number no cited source states and was removed.',
  names_a_date: 'A sentence named a date the server sets itself and was removed.',
  points_back: 'A sentence pointed back at a removed one and was removed too.',
  too_long: 'A sentence ran past the field\'s length and was left out.',
});
const NAME_BROKE = Object.freeze({
  forbidden: 'advice, a promise to trade or another forbidden phrase',
  forecast: 'a forecast, praise, odds or a confidence word',
  names_a_price: 'a price target',
});
const nameRemovedNoteOf = (why, field) => ({ code: `name_removed:${why}`, field, reason: `A company name it wrote held ${NAME_BROKE[why]}, so the name was removed.` });
const notesOfRemoved = (removed, field) => removed.map((code) => ({ code: `sentence_removed:${code}`, field, reason: REMOVED_REASONS[code] }));
/** Beta task 2.2 (rulings Q-B, Q-C): keptLinesOf's removed units, one entry per note notesOfRemoved writes, in its order. */
const removedSentencesOf = (removedText, field) => removedText.map(({ code, text }) => ({ kind: 'sentence', field, code, text }));
/**
 * Beta task 2.2 (ruling Q-D, "as written"; review EVR-A3): a removed company name as the model wrote it, its symbol beside
 * it, each null when it is not text. The check read the name cleaned and cut (companyOf); the entry keeps what was written.
 */
const writtenNameOf = (raw) => ({ name: typeof raw?.name === 'string' ? raw.name : null, symbol: typeof raw?.symbol === 'string' ? raw.symbol : null });

// ── this step's findings: screened, then the step's own validator ───────────

/**
 * The model's findings, screened so one bad finding is dropped instead of failing the step (rule 7): a kind the form
 * does not write, a bad or repeated tempId, an empty fact, a forbidden word in the fact or its company, no item from this
 * step. A company named in words gets its symbol from the list's names (fault 1). The rest go to validateStepTurn in its
 * own shape (support by item index; never a supersedes, a summary, a next action or a reply).
 * `dropped` (beta task 2.2, ruling Q-D): one entry per note this writes, in order: the reason code and the link of the
 * search item the finding cited, when it cited one (no text). Internal: the form never stores or shows it.
 */
function screenedFindingsOf(raw, { items, current, universe, names, partnerName }) {
  const notes = [];
  const dropped = [];
  const indexes = new Set(items.map((it) => it.index));
  const seen = new Set(current.map((f) => f.findingId));
  const out = [];
  for (const rf of (Array.isArray(raw) ? raw : [])) {
    const tempId = clean(rf?.tempId);
    const cited = Number.isInteger(rf?.item) ? items.find((it) => it.index === rf.item) : null;
    const drop = (code, reason) => {
      notes.push({ code: `finding_dropped:${code}`, field: 'findings', reason });
      dropped.push({ kind: 'finding', field: 'findings', code, url: typeof cited?.url === 'string' && cited.url ? cited.url : null });
    };
    if (!tempId || seen.has(tempId)) { drop('temp_id', 'A finding with a missing or repeated id was dropped.'); continue; }
    seen.add(tempId);
    if (!FORM_FINDING_KINDS.includes(rf.kind)) { drop('kind', 'A finding of a kind the form does not write was dropped.'); continue; }
    const fact = clean(rf.fact);
    if (!fact) { drop('empty', 'An empty finding was dropped.'); continue; }
    const company = clean(rf.company) || null;
    if (forbiddenIn(fact, { partnerName, ...FORBIDDEN_OPTIONS }).length > 0 || (company && forbiddenIn(company, { partnerName, ...FORBIDDEN_OPTIONS }).length > 0)) {
      drop('forbidden', 'A finding broke an honesty rule and was dropped.');
      continue;
    }
    if (!Number.isInteger(rf.item) || !indexes.has(rf.item)) { drop('uncited', 'A finding that cites no item from this step\'s search was dropped.'); continue; }
    if (out.length >= FORM_STEP_FINDINGS_MAX) { drop('too_many', 'A finding past the step\'s limit was dropped.'); continue; }
    const named = company ? companyOf({ name: company, symbol: rf.symbol }, { universe, names }) : null;
    out.push({
      tempId, kind: rf.kind, fact, companyName: company, symbolCandidate: named?.symbol ?? (clean(rf.symbol) || null),
      at: typeof rf.date === 'string' && ISO_DAY.test(rf.date) ? rf.date : null, supersedes: null, support: { kind: 'retrieval', index: rf.item },
    });
  }
  return { findings: out, notes, dropped };
}

/**
 * validateStepTurn on the screened findings. A failure it still names (a finding's tempId or minted id) drops that
 * finding and runs again, at most as many times as there are findings: one bad finding never fails the step.
 * @returns {{ ok: true, checked: object, notes: object[] } | { ok: false, rule: string }}
 */
function validatedOf(findings, ctx) {
  let list = findings;
  const notes = [];
  for (let attempt = 0; attempt <= findings.length; attempt += 1) {
    const minted = [];
    const checked = validateStepTurn(
      { findings: list, companies: [], summary: null, lines: null, nextAction: null, reply: '' },
      { ...ctx, universe: ctx.universe, forbiddenOptions: FORBIDDEN_OPTIONS, mintFindingId: () => { const id = ctx.mintFindingId(); minted.push(id); return id; } },
    );
    if (checked.ok) return { ok: true, checked, notes };
    const detail = String(checked.detail ?? '');
    const byTemp = list.findIndex((f) => detail === f.tempId || detail.startsWith(`${f.tempId}:`) || detail.endsWith(`:${f.tempId}`) || detail.includes(`:${f.tempId}:`));
    const byMinted = minted.indexOf(detail);
    const at = byTemp >= 0 ? byTemp : (byMinted >= 0 && byMinted < list.length ? byMinted : (checked.rule === 'findings_full' && list.length ? list.length - 1 : -1));
    if (at < 0) return { ok: false, rule: checked.rule };
    notes.push({ code: `finding_dropped:${checked.rule}`, field: 'findings', reason: 'A finding the record could not take was dropped.' });
    list = list.filter((_, i) => i !== at);
  }
  return { ok: false, rule: 'unvalidated' };
}

// ── what a link, a fact or a peer may rest on ───────────────────────────────

/** The searches this session ran: url → the item's publication date (null when undated). This step's items included. */
export function searchedUrlsOf(session, items) {
  const urls = new Map();
  const add = (it) => { if (typeof it?.url === 'string' && it.url) urls.set(it.url, typeof it.publishedDate === 'string' && it.publishedDate ? it.publishedDate : (urls.get(it.url) ?? null)); };
  for (const e of Array.isArray(session?.exchanges) ? session.exchanges : []) {
    if (e?.who === 'partner' && e.kind === 'step' && Array.isArray(e.retrieval?.items)) e.retrieval.items.forEach(add);
  }
  items.forEach(add);
  return urls;
}

/** A sourced fact: current, verified, not an inference, its source a search this session ran. */
const isSearchFinding = (f, urls) => Boolean(f) && f.status === 'verified' && f.kind !== 'inference' && f.source?.recordKind === 'retrieval' && urls.has(f.source.url);
/** Its publication date (YYYY-MM-DD): the item's own date, else the finding's asOf; null when it has none. */
export const publishedDayOf = (f, urls) => {
  const d = urls.get(f?.source?.url) ?? f?.asOf ?? null;
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null;
};

const LINK_REASONS = Object.freeze({
  link_not_found: 'Its link does not name a finding on the record.',
  link_not_verified: 'Its link is not a sourced fact (an inference, an unchecked finding or your own words).',
  link_not_from_search: 'Its link does not come from a search in this session.',
  link_other_company: 'Its link is about another company.',
  link_names_many: 'Its link names several companies, so it supports none of them.',
  link_missing: 'It was named with no link: no search item named it in the step that proposed it.',
  searches_spent: 'Its link could not be looked for: the searches for this idea were used up.',
  steps_failed: 'Its link could not be looked for: the form stopped after its steps failed.',
});

/**
 * A text spelled as lookupKeyOf spells a name, its letters' case kept: every mark but an apostrophe a space. Twice, side
 * by side: with each apostrophe dropped ("Lowe's" as the key "lowes") and with each possessive "'s" dropped
 * ("Microsoft's" as "Microsoft").
 */
const spelledOf = (t) => {
  const s = String(t ?? '').normalize('NFKC');
  const words = (x) => x.replace(/[^\p{L}\p{N}&]+/gu, ' ').trim();
  return ` ${words(s.replace(/['\u2018\u2019]/g, ''))} ~ ${words(s.replace(/['\u2018\u2019]s\b/gi, '').replace(/['\u2018\u2019]/g, ''))} `;
};
/** Lower case that keeps every index: a letter whose lower case is longer ("İ") stays as written (review R3-9). */
const lowerKeepingIndex = (s) => s.replace(/[\s\S]/gu, (c) => { const l = c.toLowerCase(); return l.length === c.length ? l : c; });
/** Does a listed name begin with a capital letter ("Meta" does; "3M" and "eBay" do not)? */
const capitalOf = (s) => /^\p{Lu}/u.test(String(s ?? '').trim());
/**
 * Is the run at `at` part of another listed company's name in this text — "Southern" in "Norfolk Southern", or in
 * "Southern Copper"? The word before it and the word after it are tried with it, by the game list's lookup and the
 * directory's: the longer name wins (review R3-6).
 */
function inAnotherName(spelled, at, run, symbol) {
  const said = spelled.slice(at + 1, at + 1 + run.length);
  const before = spelled.slice(0, at).trim().split(' ').pop();
  const after = spelled.slice(at + 2 + run.length).trim().split(' ')[0];
  const phrases = [before && before !== '~' ? `${before} ${said}` : null, after && after !== '~' ? `${said} ${after}` : null];
  return phrases.some((p) => {
    if (!p) return false;
    const s = lookupGameName(p) ?? lookupName(p);
    return s !== null && s !== symbol;
  });
}
/**
 * Place names that begin a listed company's name and no other's: alone, each is the place ("Taiwan's exports", "Miami"),
 * never the company (review R3-6). The company stays named by more of its name ("Taiwan Semiconductor") or an everyday
 * name ("TSMC"). The places among the 1,909 one-word runs that name one company alone, on 10 Dec 2026.
 */
const PLACE_WORDS = new Set(['alaska', 'albany', 'argentina', 'atlantic', 'british', 'camden', 'china', 'cincinnati', 'cleveland', 'dutch', 'east',
  'eastern', 'german', 'jersey', 'korea', 'louisiana', 'manchester', 'manhattan', 'miami', 'nevada', 'newjersey', 'nordic', 'norfolk',
  'northeast', 'norwegian', 'portland', 'puerto', 'sonoma', 'south', 'taiwan', 'toronto']);
/**
 * Does a spelled text hold this run of words ("novo nordisk")? With `capital`, only where it begins with a capital;
 * with `own`, only where `own(at, run)` holds.
 */
function holdsRun(spelled, run, { capital = false, own = () => true } = {}) {
  const lower = lowerKeepingIndex(spelled);
  for (let at = lower.indexOf(` ${run} `); at >= 0; at = lower.indexOf(` ${run} `, at + 1)) {
    const first = spelled[at + 1];
    if ((!capital || first !== first.toLowerCase()) && own(at, run)) return true;
  }
  return false;
}
/**
 * Does a text name this company, on the form's strict reading (reviews R2-6, R3-6, and the refuter's own find in round
 * 2)? Its symbol as a word (three or more letters, in capitals, as namesCompany reads one); its whole listed name as
 * lookupKeyOf reads it ("Home Depot", "GE Vernova", "Deere"); a listed everyday name ("TSMC", "Google"); or a run of its
 * name's words that no other listed company's name holds ("Meta", "Robinhood", "Schwab", "Novo Nordisk"; one word alone
 * only as the name's first word or a two-word name's second, and never a place: "Taiwan"). Each is written as the name
 * is listed, with its capital ("Southern", never "the southern U.S."; "3M" and "eBay" need none), and not inside another
 * listed company's longer name ("Norfolk Southern"). Never a word other names hold too: "home" is not The Home Depot,
 * "Markets" not Robinhood Markets, "Mexican" not Chipotle Mexican Grill, a bare "Constellation" neither company.
 * The dated fact, a peer, the match check and a candidate's link read this one (a link: the founder's answer to Q4, the
 * repair round; so does the check that a link names more than one company).
 */
export function namesStockOf(text, { symbol, name }) {
  const t = String(text ?? '');
  if (namesCompany(t, { symbol, name: '' })) return true; // the symbol alone: an empty name reads no name
  const spelled = spelledOf(t);
  // written as the name is listed: with its capital ("Southern", never "the southern U.S."; "3M" has none), and not inside
  // another listed company's longer name ("Norfolk Southern") — review R3-6
  const own = (at, run) => !inAnotherName(spelled, at, run, symbol);
  const key = lookupKeyOf(name);
  if (key.length >= 2 && holdsRun(spelled, key, { capital: capitalOf(name), own })) return true;
  if (EVERYDAY_NAMES.some(([everyday, s]) => s === symbol && holdsRun(spelled, lookupKeyOf(everyday), { capital: capitalOf(everyday), own }))) return true;
  // one word alone only as a name's first word, or as a two-word name's second ("Schwab", "Heinz"): an inner word is
  // too often an ordinary one ("Mexican" of Chipotle Mexican Grill)
  const words = key.split(' ');
  const alone = (run) => run.length >= 4 && !PLACE_WORDS.has(run) && (run === words[0] || (words.length === 2 && run === words[1]));
  return soleRunsOf(name, symbol).some((run) => (run.includes(' ') || alone(run)) && holdsRun(spelled, run, { capital: capitalOf(name), own }));
}

// ── beta task 1.6 (3.1): which listed companies the player's sentence names ──────────────────────────────────────────

const LOWER_CASE_WORDS_OF = new Map();
for (const [word, symbol] of LOWER_CASE_NAMES) LOWER_CASE_WORDS_OF.set(symbol, [...(LOWER_CASE_WORDS_OF.get(symbol) ?? []), word]);

/**
 * Share-type and company-form words, one by one: the words of the tails companies.js coreNameOf and sessionUniverse.js
 * lookupKeyOf drop from a name ("Inc", "Corporation", "Holdings", "Class A", "Common Stock", "ADR"), with "companies"
 * and "series". companiesNamedBy never reads one as a word of a name (the plan's go): the strict name test reads runs
 * such as "corporation of america" (Oil-Dri) or "inc a" (Under Armour), so its reading counts only where it still holds
 * with each of these words taken out. Rule F keeps the strict test as it is.
 */
const NAME_FORM_WORDS = new Set(['inc', 'incorporated', 'corp', 'corporation', 'co', 'company', 'companies', 'ltd', 'limited', 'plc', 'holding',
  'holdings', 'group', 'nv', 'sa', 'ag', 'se', 'llc', 'lp', 'class', 'series', 'common', 'ordinary', 'stock', 'stocks', 'share', 'shares', 'adr',
  'ads', 'depositary', 'receipts', 'unit', 'units']);
/** A text with each share-type or company-form word as a word no listed name holds, so no run of a name reads across it. */
const withoutFormWordsOf = (text) => String(text ?? '').replace(/\p{L}+/gu, (w) => (NAME_FORM_WORDS.has(w.toLowerCase()) ? '0x0' : w));

/**
 * How a text names one listed company, on the reading of rulings C1 and C4 (beta task 1.6, the exam owner's and the
 * plan's, Dec 13 2026), or null:
 *   'strict'      the strict name test reads it (namesStockOf): its symbol in capitals, its whole listed name with its
 *                 capital, a listed everyday name, or a run of its name no other listed name holds — and still reads it
 *                 with every share-type and company-form word taken out (withoutFormWordsOf);
 *   'everyday'    a listed everyday name in any case ("google");
 *   'lower case'  a word of the hand list (lowerCaseNames.js) in any case: a game company's one-word name, symbol, short
 *                 name (a single word of its name the strict test reads alone) or short run (two or more words of its
 *                 name it reads as a run) that is no ordinary word ("microsoft", "msft", "costco", "united parcel");
 *   'whole'       its whole listed name of two or more words in any case, on either list, its company-form words read
 *                 alike ("home depot", "packaging corporation of america"), where no reading above holds.
 * The readings are tried in this order and the first that holds is returned, so each company is reported by its
 * strongest reading: the hand list comes before the whole name (beta task 1.5, the plan's ruling on Q1, 14 Dec 2026), so
 * typing more of a name never makes it count less ("microsoft corporation" reads `lower case`; "waste management" stays
 * `whole`). Only the label moves: which companies are named does not.
 * Never a symbol, short name or short run in lower case that the hand list leaves off ("are", "chase", "real estate"), a
 * research-only company's single word in lower case, any other word or run from inside a longer name in lower case
 * ("companies", "stores"), or a share-type or company-form
 * word as a word of a name ("stock", "common", "class", "corporation"): each run is read whole, and only where it is not
 * inside another listed company's longer name.
 */
function nameReadingOf(text, { symbol, name }) {
  if (namesStockOf(text, { symbol, name }) && namesStockOf(withoutFormWordsOf(text), { symbol, name })) return 'strict';
  const spelled = spelledOf(text);
  const own = (at, run) => !inAnotherName(spelled, at, run, symbol);
  if (EVERYDAY_NAMES.some(([everyday, s]) => s === symbol && holdsRun(spelled, lookupKeyOf(everyday), { own }))) return 'everyday';
  if ((LOWER_CASE_WORDS_OF.get(symbol) ?? []).some((word) => holdsRun(spelled, word, { own }))) return 'lower case';
  const alike = formsAlikeOf(spelled);
  const ownAlike = (at, run) => !inAnotherName(alike, at, run, symbol);
  const wholes = [formsAlikeOf(lookupKeyOf(name)), fullNameKeyOf(name)].filter((run) => run.includes(' '));
  if (wholes.some((run) => holdsRun(alike, run, { own: ownAlike }))) return 'whole';
  return null;
}

/**
 * Beta task 1.6, 3.1: WHICH LISTED COMPANIES DOES THE PLAYER'S SENTENCE NAME? Every company on the session's list (the
 * 228 on a game-list session; the research list on a research session) that the sentence names by nameReadingOf, as
 * `{ symbol, name, by }`, by symbol; `names` as the form's (displayNameOf). A name several share classes share names every class ("McCormick": MKC and MKC-V;
 * "Alphabet": GOOG and GOOGL) and is never refused here. The form's named_by_player rule reads this, and rule F reads it
 * on top of main's two tests (passOneOf); task 1.5 reads it for the player's own names.
 */
export function companiesNamedBy(sentence, { universe = gameUniverse, names = {} } = {}) {
  const text = String(sentence ?? '');
  if (!text.trim()) return [];
  // the companies worth reading: every listed company one of whose name's words, or everyday name's words, is a word of
  // the sentence, and every listed symbol the sentence holds as a word in any case — a superset; each is read below
  const research = universe?.research === true;
  const words = new Set(lowerKeepingIndex(spelledOf(text)).split(' ').filter(Boolean));
  const worth = new Set();
  for (const word of words) for (const symbol of symbolsHoldingWord(word, { research })) worth.add(symbol);
  for (const [everyday, symbol] of EVERYDAY_NAMES) if (lookupKeyOf(everyday).split(' ').some((w) => words.has(w))) worth.add(symbol);
  for (const token of text.split(/[^A-Za-z0-9.-]+/)) {
    const symbol = resolveSymbol(token.replace(/^[.-]+|[.-]+$/g, ''), universe);
    if (symbol) worth.add(symbol);
  }
  const out = [];
  for (const symbol of worth) {
    if (!universe.has(symbol) || (typeof universe.retired === 'function' && universe.retired(symbol))) continue;
    const name = displayNameOf(symbol, names);
    const by = nameReadingOf(text, { symbol, name });
    if (by) out.push({ symbol, name, by });
  }
  return out.sort((a, b) => (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0));
}

/**
 * Does the finding `ref` names support `company`'s link (prompt §2.1)? From this step's search, or a finding already on
 * the record named by its id — current, verified, from a search in this session, and about this one company: the same
 * resolved symbol, or (with no symbol) its name in the text and no other company of the form named there, unless that
 * company stands beside it on the paid side of the idea (`besidePaid`, the third repair round, F).
 * @returns {{ ok: true, finding: object, alsoNames: string[] } | { ok: false, reason: string, finding?: object }}
 *   alsoNames: the other known companies its fact names (by symbol, else name), each beside it on the paid side
 */
function linkOf(ref, company, { resolveRef, urls, known, besidePaid }) {
  const f = resolveRef(ref);
  if (!f) return { ok: false, reason: 'link_not_found' };
  if (f.status !== 'verified' || f.kind === 'inference' || f.source?.recordKind !== 'retrieval') return { ok: false, reason: 'link_not_verified', finding: f };
  if (!urls.has(f.source.url)) return { ok: false, reason: 'link_not_from_search', finding: f };
  if (f.symbol) return f.symbol === company.symbol ? { ok: true, finding: f, alsoNames: [] } : { ok: false, reason: 'link_other_company', finding: f };
  // the strict name test (namesStockOf), for the company and for the "names several companies" test: the founder's
  // answer to Q4 (the repair round; before it, namesCompany read here — review R3-7)
  if (!namesStockOf(f.fact, { symbol: company.symbol, name: company.name })) return { ok: false, reason: 'link_other_company', finding: f };
  const others = known.filter((k) => !sameCompany(k, company) && namesStockOf(f.fact, { symbol: k.symbol, name: k.name }));
  // the third repair round (F): a fact that names other known companies still supports the link when every one of them is
  // on the paid side of this idea and gains (besidePaid); any other name beside it refuses the link, as before
  if (others.some((k) => !besidePaid(k))) return { ok: false, reason: 'link_names_many', finding: f };
  return { ok: true, finding: f, alsoNames: [...new Set(others.map((k) => k.symbol ?? k.name))] };
}

// ── pass 1 ──────────────────────────────────────────────────────────────────

const CONTEXT_REASONS = Object.freeze({
  payer: 'It pays in this idea, so it is context, not a candidate.',
  both_lists: 'It is both a payer and paid in this idea, so it is kept as context.',
  role: 'Its link is not as a seller (a product owner or a supplier).',
  off_list: 'It is not on this session\'s stock list.',
  named_by_player: 'You named it, and the flow does not show it being paid (and not paying).',
  premise: 'The event in your words was not shown by a current source, so no candidate is offered.',
  no_sells_line: 'It has no line on what it sells into the idea.',
  sells_removed: 'Its line on what it sells into the idea did not pass its checks, so it is not a candidate.',
  not_in_flow: 'It is neither paying nor paid in this idea.',
  not_proposed: 'It is paid in this idea, but it was not proposed as a candidate.',
  over_limit: 'Only three candidates are kept.',
  loses: 'It does not gain if your idea is right.',
  // beta task 1.5, the area step: a seller its answer found on the session's list (the plan's ruling on Q-C), and any
  // other name it kept as context, which its sellers list does not name (words about the answer only: review DWA-3)
  // the founder's words of 25 Dec 2026: the area step looks for the area's own companies, so "sells into" read wrong
  area_not_proposed: 'It is one of this area\'s companies, but it was not proposed as a candidate.',
  area_not_seller: 'It was named here, but it is not one of this area\'s companies.',
});
/**
 * Beta task 1.5, the plan's ruling on Q3 (14 Dec): on a direction, a company the player's words name still goes to
 * context and is not proposed, with words of its own, since a direction has no flow. The reason stays
 * `named_by_player`; an idea's line for it does not change.
 */
export const DIRECTION_NAMED_BY_PLAYER = 'Your words name this company, so it is here for you to pick and was not proposed.';
const contextWhyOf = (reason, detail, direction = false) => (reason === 'named_by_player' && direction ? DIRECTION_NAMED_BY_PLAYER
  : reason === 'unsupported' || reason === 'link_names_many' ? LINK_REASONS[detail] ?? 'Its link is not supported by a sourced fact.' : CONTEXT_REASONS[reason]);
/**
 * One context entry. `ifRight`: the mark the model gave the name when it proposed it as a candidate (gains, loses), null
 * when it gave none or did not propose it; `sellsRemoved`: the reason codes of a sells line removed whole (the second
 * repair round, B and D).
 */
const contextEntryOf = (c, reason, extra = {}, direction = false) => ({
  name: c.name, symbol: c.symbol, role: extra.role ?? null, findingId: extra.findingId ?? null, reason, detail: extra.detail ?? null,
  why: contextWhyOf(reason, extra.detail, direction), line: extra.line ?? null, ifRight: extra.ifRight ?? null, sellsRemoved: extra.sellsRemoved ?? null,
});
/** The mark a proposal carries, or null when it carries none the list holds. */
const ifRightOf = (x) => (FORM_IF_RIGHT.includes(x?.ifRight) ? x.ifRight : null);
/**
 * Does the flow hold a company on the list that is paid? A paid name that was a candidate the model marked as not
 * gaining (context, `loses`) is not one (the second repair round, B): a form whose only listed paid company loses ends
 * with the form's honest no.
 */
const listedPaidOf = (flow, losing) => (flow?.paid ?? []).some((c) => c.symbol && !losing.some((l) => sameCompany(l, c)));
/**
 * Beta task 1.5: the paid side a pass-1 form's honest end reads: an idea's flow; a direction's area sellers (the plan's
 * ruling on Q-C: the sellers list is read as the paid side for a context name's reason and the honest end, nothing else).
 */
const paidSideOf = (form, flow, sellers) => (isDirectionForm(form) ? { paid: sellers ?? form.areaSellers ?? [] } : flow);
/** A direction's premise: there is none to check, so code stores it as not applicable (build prompt section 3.3). */
const AREA_PREMISE = Object.freeze({
  claim: null, claimSaid: null, stateSaid: null, forcedBy: null, lastConfirmed: null, state: 'not_applicable', findingId: null, date: null, ageDays: null, reason: null, line: null,
});

/**
 * The word of the closed list (FORM_EVENT_WORDS) the player's sentence holds — a whole word in any case, "this week" as
 * two words — or null. Such a word makes the claim an event whatever the model reads (the repair round, Q5).
 */
export function eventWordOf(text) {
  const s = String(text ?? '');
  for (const w of FORM_EVENT_WORDS) {
    if (new RegExp(`(?<![\\p{L}\\p{N}])${w.split(' ').join('\\s+')}(?![\\p{L}\\p{N}])`, 'iu').test(s)) return w;
  }
  return null;
}

const UNCONFIRMED = 'No source in this session confirms it, so it stands as your own observation.';

/**
 * The premise (prompt §2.1; the repair round's answers to Q5 and Q6): the model's claim and state, checked by code
 * against the finding it cites and its date. The claim is an event when the sentence holds an event word, or when the
 * model gave none (code only tightens); the model's own claim and the word are stored beside it.
 *   - an event: the 365 days, as before;
 *   - a condition: a sourced finding of this session with a publication date shows it at any age (`shown`, with
 *     `lastConfirmed`, that date, and its age); with none it is `unconfirmed` and stands as the player's observation,
 *     which does not stop the form;
 *   - an event read as stale by the model: stale still (code only tightens);
 *   - a condition read as stale by the model (the second repair round, C): stale only on a sourced finding of this session
 *     published within FORM_PREMISE_STALE_DAYS of today (a stale condition is one a source from the last year shows has
 *     ended or reversed). An older source, an undated one, or none cannot show that it has ended now: the premise is
 *     `unconfirmed` and the form goes on, the reason saying what happened.
 * The model's own state is stored beside code's (`stateSaid`).
 */
function premiseOf(raw, { resolveRef, urls, todayEt, observation = '' }) {
  const claimSaid = FORM_PREMISE_CLAIMS.includes(raw?.claim) ? raw.claim : null;
  const forcedBy = eventWordOf(observation);
  const claim = forcedBy === null && claimSaid === 'condition' ? 'condition' : 'event';
  const said = PREMISE_STATES.includes(raw?.state) ? raw.state : 'not_applicable';
  const as = (p) => ({ claim, claimSaid, stateSaid: said, forcedBy, lastConfirmed: null, ...p });
  const f = resolveRef(raw?.ref);
  if (said === 'not_applicable') return as({ state: 'not_applicable', findingId: null, date: null, ageDays: null, reason: null });
  if (claim === 'condition' && said !== 'stale') {
    const published = said === 'shown' && isSearchFinding(f, urls) ? publishedDayOf(f, urls) : null;
    if (!published) return as({ state: 'unconfirmed', findingId: null, date: null, ageDays: null, reason: UNCONFIRMED });
    return as({ state: 'shown', findingId: f.findingId, date: published, ageDays: daysBetween(published, todayEt), lastConfirmed: published, reason: null });
  }
  if (claim === 'condition') {
    // read as stale: its source's own publication date (never the fact's date, never the model's), within the year
    const published = isSearchFinding(f, urls) ? publishedDayOf(f, urls) : null;
    if (!published) return as({ state: 'unconfirmed', findingId: null, date: null, ageDays: null, reason: UNCONFIRMED });
    const ageDays = daysBetween(published, todayEt);
    if (ageDays > FORM_PREMISE_STALE_DAYS) return as({ state: 'unconfirmed', findingId: f.findingId, date: published, ageDays, reason: `Your partner read it as not current, but its source is from ${published}, too old to show that.` });
    return as({ state: 'stale', findingId: f.findingId, date: published, ageDays, reason: `Your partner read it as not current. Its source is dated ${published}.` });
  }
  if (said === 'not_shown') return as({ state: 'not_shown', findingId: f?.findingId ?? null, date: null, ageDays: null, reason: 'No source in this session shows the event or figure in your words.' });
  if (!isSearchFinding(f, urls)) return as({ state: 'not_shown', findingId: null, date: null, ageDays: null, reason: 'No sourced finding from this session shows the event or figure in your words.' });
  // a source with no publication date cannot show the premise (the model's own date for the finding never stands in)
  const published = publishedDayOf(f, urls);
  if (!published) return as({ state: 'not_shown', findingId: f.findingId, date: null, ageDays: null, reason: 'The source that shows it has no date.' });
  // the event's age: the older of the source's publication date and the fact's own date (when the finding is dated) —
  // a recent article retelling an old deal shows an old event; the fact's date can only make it older
  const factDay = !isUndated(f) && typeof f.at === 'string' && ISO_DAY.test(f.at.slice(0, 10)) ? f.at.slice(0, 10) : null;
  const date = [published, factDay].filter(Boolean).sort()[0];
  const ageDays = daysBetween(date, todayEt);
  if (claim === 'event' && ageDays > FORM_PREMISE_STALE_DAYS) return as({ state: 'stale', findingId: f.findingId, date, ageDays, reason: `The only source that shows it is from ${date}, more than a year old.` });
  // code only tightens the partner's reading: a premise it read as stale stays stale, whatever the dates say (Q6: the
  // founder's words — "the event" for an event, "it" for a condition (the founder's ruling after the STOP) — the partner's reading
  // and the source's own publication date, never "more than a year old" and never the model's date for its finding:
  // review R5-1). Since the second repair round (C) a condition read as stale is settled above, so only an event reaches here
  if (said === 'stale') return as({ state: 'stale', findingId: f.findingId, date, ageDays, reason: `Your partner read ${claim === 'event' ? 'the event' : 'it'} as not current. Its source is dated ${published}.` });
  return as({ state: 'shown', findingId: f.findingId, date, ageDays, reason: null });
}

/** The candidate's relationship finding, written by code: "{Role} · {sells}", with its link's source and dates. */
function relationshipOf(candidate, link, { nowIso, mintFindingId }) {
  let sells = candidate.sells;
  if (!namesCompany(sells, { symbol: candidate.symbol, name: candidate.name })) sells = `${candidate.name}: ${sells}`;
  const fact = `${candidate.role}${ROLE_SEPARATOR}${sells}`.slice(0, FINDING_FACT_MAX_LEN);
  return buildFinding({
    kind: 'relationship', symbol: candidate.symbol, fact, source: { ...link.source }, at: link.at, asOf: link.asOf ?? null,
    status: 'verified', statusReason: null, supersedes: null,
  }, { findingId: mintFindingId(), nowIso });
}

/**
 * One pass-1 step's form. `kind`: find or link. Rules that need no judgment, in order (prompt §2.1): the premise (on
 * not_shown or stale, no candidates); a name on both lists; a payer; a name the player named that the flow does not show
 * paid and not paying; a role that is not a seller's; a company off the list; no sells line; then the link — supported
 * (code writes the relationship), waiting for the link step, or refused with its reason. Every payer and every paid name
 * not kept is context too.
 *
 * Beta task 1.5: `area`, a direction's first step, runs as find does, with no flow and no premise (every rule that reads
 * the flow takes its stricter result: no name is a payer or on both lists, every company the player named is context,
 * rule F never supports a link) and with every company its answer names known from the start for the link test, as on
 * the link step. Its sellers list is read as the paid side for a context name's reason and the honest end only.
 */
function passOneOf(kind, output, x) {
  const { form, universe, names, observation, todayEt, resolveRef, urls, held, scan, partnerName } = x;
  const notes = [];
  const written = [];
  // beta task 2.2 (the event record; rulings Q-C, Q-D): what a check took out, one entry beside each note that says so,
  // and each link the step checked. Internal: returned to the route, never stored on the form or shown
  const removed = [];
  const linkChecks = [];
  // beta task 1.5: the first pass-1 step is find on an idea, area on a direction; each reads its own answer
  const first = kind === 'find' || kind === 'area';
  // a name the list does not hold is the model's own words: it passes the honesty rules or is removed, with a note
  const company = (raw) => {
    const c = companyOf(raw, { universe, names });
    if (c.symbol || !c.name) return c;
    const why = wordsFailOf(c.name, { partnerName });
    if (!why) return c;
    notes.push(nameRemovedNoteOf(why, 'candidates'));
    removed.push({ kind: 'name', field: 'candidates', code: why, ...writtenNameOf(raw) });
    return { name: '', symbol: null };
  };
  const lineOf = (text, field, opts = {}) => {
    const k = keptLinesOf(text, { partnerName, scan, held, ...opts });
    notes.push(...notesOfRemoved(k.removed, field));
    removed.push(...removedSentencesOf(k.removedText, field));
    return k.text;
  };
  // beta task 1.6 (3.1, ruling C1): the named_by_player rule reads the listed companies the player's sentence names
  // (companiesNamedBy), so an ordinary word no longer names a company ("companies" is not Williams Companies) while a
  // company the player named still is ("Eaton", "google", "msft"). A company with no symbol is on no list, so it is
  // never a candidate (off_list): the rule reads it by the loose test, as before. The exam's marks keep the loose test.
  const looselyNamed = (c) => namesCompany(observation, { symbol: c.symbol, name: c.name });
  let namedSymbols = null;
  const namedByPlayer = (c) => (c.symbol
    ? (namedSymbols ??= new Set(companiesNamedBy(observation, { universe, names }).map((n) => n.symbol))).has(c.symbol)
    : looselyNamed(c));

  let flow = form.flow;
  let premise = form.premise;
  let candidates = [...form.candidates];
  const context = [...form.context];
  // the plan's ruling on Q3: a direction's context lines take its own words where a reason has them
  const direction = isDirectionForm(form);
  // A direction that leaves companies out (the plan thread's page of 29 Dec 2026; asideFrom.js, stored on the route
  // block by formRoute.js): a company the player's sentence left out, or its other share class, is never a candidate
  // and is always filed as `named_by_player`, whichever way the answer brings it — as a candidate, as one of the area's
  // companies or as a context name, by its symbol or by its name alone. A written name companyOf gave no symbol
  // ("Nvidia Corporation (NVDA)", "AMD Inc") is a company left out only where the name IS that company: the list's own
  // reader reads there no company but ones left out, and companyOf itself would keep that company's symbol for this
  // name (its identity rule: the name, or the name outside its brackets), or the name outside its brackets is that
  // symbol with a company form after it. A name that only describes itself by a company left out is not that company,
  // and is filed as before ("Foxconn (Apple supplier)", "Nvidia rivals", "Meta Materials (META)"). A form with no such
  // field sets none aside, and runs as before
  const setAsideInOrder = direction ? [...(form.route.asideFrom?.companies ?? []), ...(form.route.asideFrom?.classes ?? [])].map((c) => c.symbol) : [];
  const setAside = new Set(setAsideInOrder);
  /** The entry as the company left out that it is, or null: by its symbol, or by its written name alone. */
  const asSetAside = (c) => {
    if (setAside.size === 0) return null;
    if (c.symbol) return setAside.has(c.symbol) ? c : null;
    const read = companiesNamedBy(c.name, { universe, names });
    if (read.length === 0 || !read.every((n) => setAside.has(n.symbol))) return null;
    const core = coreNameOf(outsideBracketsOf(c.name));
    // of several (the classes of one company), the first in the order the sentence left them out
    const first = setAsideInOrder.find((symbol) => read.some((n) => n.symbol === symbol)
      && (core === symbol || companyOf({ name: c.name, symbol }, { universe, names }).symbol === symbol));
    return first ? { ...c, symbol: first, name: read.find((n) => n.symbol === first).name } : null;
  };
  const placed = () => [...candidates, ...context];
  const addContext = (c, reason, extra = {}) => {
    // a name already placed as context keeps its first reason, and takes the partner's own line when it has none yet
    const at = context.findIndex((p) => sameCompany(p, c));
    if (at >= 0) { if (!context[at].line && extra.line) context[at] = { ...context[at], line: extra.line }; return; }
    if (placed().some((p) => sameCompany(p, c))) return;
    // never silently dropped (§2.1, review A15): past the cap the name is left out with a note that says so
    if (context.length >= CONTEXT_MAX) {
      notes.push({ code: 'context:over_cap', field: 'candidates', reason: `${labelOf(c)}: only ${CONTEXT_MAX} names are kept as context, so it was left out (${contextWhyOf(reason, extra.detail, direction)})` });
      return;
    }
    context.push(contextEntryOf(c, reason, extra, direction));
    notes.push({ code: `context:${reason}`, field: 'candidates', reason: `${labelOf(c)}: ${contextWhyOf(reason, extra.detail, direction)}` });
  };
  const known = () => [...(flow?.payers ?? []), ...(flow?.paid ?? []), ...placed(), ...x.pendingNames].filter((c) => c.name || c.symbol);

  // one company named twice ("Meta", "Facebook") is one entry (review R2-10)
  const once = (xs) => xs.filter((c, i) => xs.findIndex((d) => sameCompany(c, d)) === i);
  // beta task 1.5: a direction's sellers, as its area step found them (and as the link step after it reads them)
  let sellers = isDirectionForm(form) ? (form.areaSellers ?? []) : [];
  if (kind === 'find') {
    const payers = once((output.flow?.payers ?? []).map(company).filter((c) => c.name));
    const paid = once((output.flow?.paid ?? []).map(company).filter((c) => c.name));
    flow = { payers, bought: lineOf(output.flow?.bought, 'flow', { max: FIELD_TEXT_MAX }) ?? '', paid };
    premise = { ...premiseOf(output.premise, { resolveRef, urls, todayEt, observation }), line: lineOf(output.premise?.line, 'premise') };
  } else if (kind === 'area') {
    flow = { payers: [], bought: '', paid: [] };
    premise = { ...AREA_PREMISE };
    sellers = once((output.sellers ?? []).map(company).filter((c) => c.name));
  }
  const blocks = premise.state === 'not_shown' || premise.state === 'stale';
  const inList = (list, c) => list.some((p) => sameCompany(p, c));
  const both = (c) => inList(flow.payers, c) && inList(flow.paid, c);

  const pending = [];
  // the candidates marked as not gaining: this step's and the steps' before (B)
  const losing = context.filter((p) => p.reason === 'loses');
  const proposals = first ? (output.candidates ?? []) : form.pending.map((p) => ({ ...p, fromPending: true }));
  const links = kind === 'link' ? (output.links ?? []) : [];
  // one company proposed twice with two marks (review R6-2): every mark this step gave it is read, and any mark that is not
  // gains decides, whatever the order: the link entries naming it on the link step (the proposal's own mark when the link
  // answer left it out), the find answer's proposals of it on the find step. Read with companyOf, so no note is written twice
  const sameAs = (raw, c) => { const d = raw.fromPending ? { name: raw.name, symbol: raw.symbol } : companyOf(raw, { universe, names }); return Boolean(d.name) && sameCompany(d, c); };
  const markOf = (c, raw) => {
    const entries = kind === 'link' ? links.filter((l) => sameAs(l, c)) : proposals.filter((p) => sameAs(p, c));
    const marks = (entries.length ? entries : [raw]).map(ifRightOf);
    return marks.every((m) => m === 'gains') ? 'gains' : marks.find((m) => m !== 'gains');
  };
  // the third repair round (F): a company beside a candidate in its link's fact leaves the link standing when it is paid in
  // this idea, not a payer (so never on both lists), and marked as losing by no step: an earlier step's losers, every
  // name this step proposes with a mark that is not gains, and on the link step every link entry so marked, even one for
  // a name that is not waiting (review D3). All are read before any proposal is placed, so the order of the answer never
  // decides which names are marked
  const markedLosing = [...losing, ...proposals.flatMap((raw) => {
    const c = raw.fromPending ? { name: raw.name, symbol: raw.symbol } : companyOf(raw, { universe, names });
    return c.name && markOf(c, raw) !== 'gains' ? [c] : [];
  }), ...links.flatMap((l) => {
    const c = companyOf(l, { universe, names });
    return c.name && ifRightOf(l) !== 'gains' ? [c] : [];
  })];
  const besidePaid = (k) => inList(flow.paid, k) && !inList(flow.payers, k) && !markedLosing.some((l) => sameCompany(l, k));
  // F only ever adds (review D1): a company placed as a candidate on the find step because F let its link stand never
  // joins the names a later link is tested against. Before F that company waited outside them (this step's pending), so
  // every other company is tested exactly as before. One that F supported and that then went to context with no sells
  // line is known, as it was before F (review, lens 4). One whose sells line F's link removed is known too, where before
  // F it waited: its line held a number that another verified finding or the player's words hold but its link's fact does
  // not, and that fact could not stand in its place; F can then refuse a later link (review R8, P3: put to the founder;
  // it fires in none of the 320 saved forms). Which names a link is tested against still follows the order the answer
  // places them, as before this round. On the link step every waiting company is known from the start (x.pendingNames),
  // so nothing changes there
  const widened = [];
  // beta task 1.5 (the plan's ruling on Q4): on a direction every company its area answer names is known from the start
  // for the link test, as on the link step — its candidates, its context names and its sellers; its link step reads the
  // sellers too. An idea's form adds none, so its link test is main's
  const areaKnown = kind === 'area'
    ? [...proposals, ...(output.context ?? [])].map((raw) => companyOf(raw, { universe, names })).concat(sellers)
    : sellers;
  const linkKnown = () => [...(flow?.payers ?? []), ...(flow?.paid ?? []), ...placed().filter((p) => !widened.some((w) => sameCompany(w, p))), ...x.pendingNames, ...areaKnown].filter((c) => c.name || c.symbol);
  for (const raw of proposals) {
    const c = raw.fromPending ? { name: raw.name, symbol: raw.symbol } : company(raw);
    if (!c.name || inList(candidates, c) || inList(pending, c)) continue;
    const role = RELATIONSHIP_ROLES.includes(raw.role) ? raw.role : 'Other';
    const linkRaw = kind === 'link' ? links.find((l) => sameCompany(company(l), c)) ?? null : raw;
    const sellsRaw = clean(linkRaw?.sells) || clean(raw.sells);
    // gains or loses (B): the link entry's mark on the link step, else the proposal's (a pending candidate keeps the
    // find step's mark; one the link answer left out goes on to its link check, as before)
    const mark = markOf(c, raw);
    const by = { role, findingId: null, ifRight: mark };
    // a company the player's sentence left out: before every other test of a candidate, the mark that it loses included
    const leftOut = asSetAside(c);
    if (leftOut) { addContext(leftOut, 'named_by_player', by); continue; }
    if (blocks) { addContext(c, 'premise', by); continue; }
    // only a company that gains if the idea is right is a candidate (the second repair round, B): one marked as losing, or
    // with no mark, goes to context with that reason before any other check, so a paid name that is such a candidate never
    // counts as a listed company paid, whatever role it was given; it never takes a candidate's place
    if (mark !== 'gains') { addContext(c, 'loses', by); losing.push(c); continue; }
    if (both(c)) { addContext(c, 'both_lists', by); continue; }
    if (inList(flow.payers, c)) { addContext(c, 'payer', by); continue; }
    const player = namedByPlayer(c);
    if (player && !inList(flow.paid, c)) { addContext(c, 'named_by_player', by); continue; }
    if (!FORM_CANDIDATE_ROLES.includes(role)) { addContext(c, 'role', by); continue; }
    if (!c.symbol) { addContext(c, 'off_list', by); continue; }
    if (candidates.length + pending.length >= FORM_CANDIDATES_MAX) { addContext(c, 'over_limit', by); continue; }
    // a candidate the find step named with no link (the repair round: a seller no search item named yet) waits for the
    // link step's search, as any unsupported link does; nothing else loosens
    const nullLink = raw.fromPending ? raw.nullLink === true : !clean(linkRaw?.link);
    // F gives no support on a fact that names a company the player named, as the candidate or beside it (F1r, the
    // founder's answer to S1 at the third repair round's STOP): such a link is tested as it was before F, so a buyer the
    // player named never stands beside its seller, nor its seller beside it. F reads the player's sentence by both name
    // tests: namesCompany (which reads a plain name in lower case too, "microsoft"), or the strict name test, which reads
    // the listed everyday names ("Google" for Alphabet — review R8, P1) and a short name the list holds whole ("BP"). The
    // fact's other names are read by the strict test alone (linkOf). Not read, as nowhere in the form: a two-letter
    // symbol that is no listed name ("GE"), and a company the player named that no list of this step holds (review R8,
    // P4) — each put to the founder. Beta task 1.6 (ruling C1): F reads no fewer names than before — both of those tests
    // stay — and reads the listed companies the sentence names (companiesNamedBy: "google", "msft") on top, so F reads
    // more, never less, while the named_by_player rule reads companiesNamedBy alone
    const byPlayerF = (k) => looselyNamed(k) || namesStockOf(observation, { symbol: k.symbol, name: k.name }) || namedByPlayer(k);
    const besideF = byPlayerF(c) ? () => false : (k) => besidePaid(k) && !byPlayerF(k);
    const link = first && nullLink ? { ok: false, reason: 'link_missing' } : linkOf(clean(linkRaw?.link), c, { resolveRef, urls, known: linkKnown(), besidePaid: besideF });
    linkChecks.push({
      name: c.name, symbol: c.symbol, passed: link.ok, code: link.ok ? null : link.reason,
      findingId: link.finding?.findingId ?? null, url: typeof link.finding?.source?.url === 'string' && link.finding.source.url ? link.finding.source.url : null,
    });
    // the sells line becomes a verified finding: its numbers must be in the link's own finding, never only in the
    // player's words (rule 5 — review A2)
    const kept = keptLinesOf(sellsRaw, { partnerName, scan, held: link.ok ? [link.finding] : held, max: FIELD_TEXT_MAX });
    notes.push(...notesOfRemoved(kept.removed, 'candidates'));
    removed.push(...removedSentencesOf(kept.removedText, 'candidates'));
    // a line it wrote and removed whole: the reason codes of its removal, stored (D)
    const sellsRemoved = !kept.text && sellsRaw ? kept.removed : null;
    let sells = kept.text;
    // a candidate whose link holds keeps its place when its line is removed whole: its line becomes the link finding's
    // own fact, under the same role, when that fact passes the line checks itself (the second repair round, D). A
    // relationship finding's fact is stored after its own role ("Other · …"): the line is the fact without it, so the
    // candidate's role is the only one. The fact is the line whole or not at all: it is checked at its own length (a
    // finding may be longer than a line), and a fact with any sentence removed is not used (review R6-3). With no link, or
    // no line written at all, nothing changes
    const factLine = !sells && Boolean(sellsRaw) && link.ok ? clean(splitRole(link.finding.fact).rest) : '';
    const factKept = factLine ? keptLinesOf(factLine, { partnerName, scan, held: [link.finding], max: factLine.length }) : null;
    // and the candidate's own relationship finding must hold it whole: "{Role} · {line}", the name first when the line does
    // not name it, within a finding's length (relationshipFindingOf), so the stored finding is never cut (review R6-3)
    const holdsWhole = (line) => `${role}${ROLE_SEPARATOR}${namesCompany(line, { symbol: c.symbol, name: c.name }) ? '' : `${c.name}: `}${line}`.length <= FINDING_FACT_MAX_LEN;
    const replaced = factKept && factKept.removed.length === 0 && holdsWhole(factKept.text) ? factKept.text : null;
    if (replaced) {
      sells = replaced;
      notes.push({ code: 'sells_replaced', field: 'candidates', reason: `${labelOf(c)}: its line on what it sells did not pass its checks, so its line is its link's own fact.` });
    }
    // a line it wrote that did not pass says so (its notes say why); only a missing line is "no sells line" (review A10)
    if (!sells) { addContext(c, sellsRaw ? 'sells_removed' : 'no_sells_line', { ...by, findingId: link.finding?.findingId ?? null, sellsRemoved }); continue; }
    // stored only where the rule acted, so a form the third repair round leaves alone stays as it was: the other paid
    // companies its link's fact names (F)
    const candidate = {
      symbol: c.symbol, name: c.name, role, sells, ifRight: mark, sellsReplaced: Boolean(replaced), sellsRemoved: replaced ? sellsRemoved : null,
      ...(link.ok && link.alsoNames.length ? { linkAlsoNames: link.alsoNames } : {}),
    };
    if (!link.ok) {
      // any unsupported link waits for step two's search aimed at it (a link naming several companies too — review A8)
      if (first) { pending.push({ ...candidate, reason: link.reason, nullLink }); continue; }
      addContext(c, link.reason === 'link_names_many' ? 'link_names_many' : 'unsupported', { ...by, findingId: link.finding?.findingId ?? null, detail: link.reason });
      continue;
    }
    const rel = relationshipOf(candidate, link.finding, x);
    written.push(rel);
    const playerCompanies = known().filter((k) => !sameCompany(k, c) && looselyNamed(k));
    if (first && link.alsoNames.length) widened.push(c);
    candidates.push({
      ...candidate, findingId: rel.findingId, linkFindingId: link.finding.findingId,
      support: x.builtIds.has(link.finding.findingId) ? 'this_step' : 'earlier_finding',
      linkFound: kind === 'find' ? 'find_step' : kind === 'area' ? 'area_step' : 'link_step', nullLink,
      marks: { namedByPlayer: looselyNamed(c), findingNamesPlayerCompany: playerCompanies.some((k) => namesCompany(link.finding.fact, { symbol: k.symbol, name: k.name })) },
    });
  }
  // pass 1 ends after this step unless a link step can still run
  const linkStepLeft = first && pending.length > 0 && form.searches + 1 < FORM_SEARCHES_MAX;
  const waiting = linkStepLeft ? pending : [];
  // no link step can run (failed attempts spent the searches): a candidate named with no link was never looked for
  if (!linkStepLeft) for (const p of pending) addContext(p, p.reason === 'link_names_many' ? 'link_names_many' : 'unsupported', { role: p.role, detail: p.nullLink ? 'searches_spent' : p.reason, ifRight: p.ifRight });

  // every payer and every paid name not kept, and the model's own context names
  if (kind === 'find') {
    for (const c of flow.payers) addContext(c, both(c) ? 'both_lists' : 'payer');
    for (const c of flow.paid) if (!inList(waiting, c)) addContext(c, blocks ? 'premise' : both(c) ? 'both_lists' : 'not_proposed');
    for (const raw of output.context ?? []) {
      const c = company(raw);
      if (!c.name || inList(waiting, c)) continue;
      const line = lineOf(raw.why, 'context', { max: FIELD_TEXT_MAX });
      const reason = blocks ? 'premise' : both(c) ? 'both_lists' : inList(flow.payers, c) ? 'payer' : inList(flow.paid, c) ? 'not_proposed' : !c.symbol ? 'off_list' : 'not_in_flow';
      addContext(c, reason, { line });
    }
  } else if (kind === 'area') {
    // a seller on the session's list that was not proposed is context the player may pick (the plan's ruling on Q-C:
    // only a name companyOf resolves on the list); the model's own context names, with the reason that fits a direction
    // a company the player's sentence left out is filed as named by the player here too, never as one of the area's
    // companies that was not proposed: that reason offers a company for a tap (directionPlans/named.js)
    for (const c of sellers) {
      const leftOut = asSetAside(c);
      if (leftOut) addContext(leftOut, 'named_by_player');
      else if (c.symbol && !inList(waiting, c)) addContext(c, 'area_not_proposed');
    }
    for (const raw of output.context ?? []) {
      const c = company(raw);
      if (!c.name || inList(waiting, c)) continue;
      const line = lineOf(raw.why, 'context', { max: FIELD_TEXT_MAX });
      const leftOut = asSetAside(c);
      addContext(leftOut ?? c, leftOut ? 'named_by_player' : !c.symbol ? 'off_list' : inList(sellers, c) ? 'area_not_proposed' : 'area_not_seller', { line });
    }
  }
  candidates = candidates.slice(0, FORM_CANDIDATES_MAX);
  const ended = !linkStepLeft;
  const listedPaid = listedPaidOf(paidSideOf(form, flow, sellers), losing);
  const blocked = ended && candidates.length === 0 && !listedPaid && !blocks ? 'no_listed_company' : null;
  const plain = lineOf(output.plain, 'plain');
  const contextLines = first ? context.filter((c) => c.line).map((c) => `${labelOf(c)}: ${c.line}`) : [];
  return {
    form: {
      ...form, flow, premise, candidates, pending: waiting, context, blocked, next: ended ? 'choose' : 'step',
      ...(kind === 'area' ? { areaSellers: sellers, areaWordsVersion: FORM_AREA_WORDS_VERSION } : {}),
    },
    written, notes, removed, linkChecks,
    // a pass 1 that ends with no company on the list paid says so in code's own words, first (the honest-no reading); a
    // direction's in its own words (beta task 1.5, the plan's ruling on Q-B)
    words: [blocked ? (isDirectionForm(form) ? FORM_NO_AREA_SELLER : FORM_NO_LISTED_PAID) : null, premise.state !== 'not_applicable' ? premise.line : null, plain, ...contextLines].filter(Boolean),
  };
}

// ── pass 2 ──────────────────────────────────────────────────────────────────

const QUESTION_REASONS = Object.freeze({
  empty: 'No question was written.',
  length: `The question was not between 20 and ${INVESTIGATION_QUESTION_MAX} characters.`,
  not_one_sentence: 'The question was not one sentence.',
  not_a_question: 'The question did not end with a question mark.',
  forbidden: 'The question broke an honesty rule.',
  builder_wording: 'The question used words the form does not allow.',
  names_a_price: 'The question named a price target.',
  forecast: 'The question made a forecast or used a confidence word.',
  stray_ticker: 'The question held a symbol that is not on the list.',
  unsupported_number: 'The question held a number that is not in your words or in a sourced finding about the chosen stock.',
  player_words: 'The question repeated your own words.',
});

/**
 * The note a fact taken from the chosen candidate's link finding carries (the third repair round, H): the letter's own
 * words for a citation of the form's own line; for a citation with no publication date, the same sentence in its case.
 */
const FACT_FROM_LINK = Object.freeze({
  own_line: 'The fact it cited was the form\'s own line, so the fact is the source that confirmed the company.',
  undated: 'The fact it cited had no publication date, so the fact is the source that confirmed the company.',
});

/** One pass-2 step's fields. A filled field stays; an open one takes this step's answer when it passes. */
function passTwoOf(kind, output, x) {
  const { form, universe, names, observation, todayEt, resolveRef, urls, held, scan, partnerName } = x;
  const notes = [];
  // beta task 2.2 (rulings Q-C, Q-D): as in passOneOf, beside each note; and the question a check refused (no note says so)
  const removed = [];
  const lineOf = (text, field, opts = {}) => {
    const k = keptLinesOf(text, { partnerName, scan, held, ...opts });
    notes.push(...notesOfRemoved(k.removed, field));
    removed.push(...removedSentencesOf(k.removedText, field));
    return k.text;
  };
  const choice = form.choice;
  const about = (f) => f.symbol === choice.symbol || (!f.symbol && namesStockOf(f.fact, { symbol: choice.symbol, name: choice.name }));
  // the relationship findings code wrote from the candidates' sells lines: the model's words, never the one dated fact
  // (the match check would then confirm the form against itself — review A2)
  const ownLinkLines = new Set(form.candidates.map((c) => c.findingId).filter(Boolean));
  const fields = { ...form.fields };
  let needsClose = false;

  // the question (fault 2: a question too long is asked once more, shorter)
  if (fields.question.state !== 'filled' && output.question != null) {
    // a number may come from the player's words or from a verified, sourced finding about the chosen stock on this
    // record (the repair round): never from the form's own line on what the company sells
    const numbersFrom = held.filter((f) => f.findingId && !ownLinkLines.has(f.findingId) && isSearchFinding(f, urls) && about(f)).map((f) => f.fact);
    const proposed = proposedQuestionOf({ question: output.question }, { observation, universe, partnerName, form: { namesAPrice: FORM_NAMES_A_PRICE, scanUniverse: scan.universe, numbersFrom } });
    // the form's own honesty words on the question too: a confidence word, a forecast (review R2-4)
    const wordsWhy = proposed.ok ? (wordsFailOf(proposed.text, { partnerName }) ?? (FORM_CONFIDENCE_ASKED.test(proposed.text) ? 'forecast' : null)) : null;
    const q = wordsWhy ? { ok: false, rule: wordsWhy } : proposed;
    const tooLong = !q.ok && q.rule === 'length' && clean(output.question).length > INVESTIGATION_QUESTION_MAX;
    fields.question = q.ok
      ? { ...fields.question, state: 'filled', text: q.text, reason: null }
      : { ...fields.question, state: 'not_verified', text: null, reason: QUESTION_REASONS[q.rule] ?? 'The question did not pass its checks.', askedShorter: fields.question.askedShorter || tooLong, tooLong };
    // its text only when the model wrote one: `clean` would throw on some non-strings, and on main nothing reads them here
    if (!q.ok) removed.push({ kind: 'question', field: 'question', code: typeof q.rule === 'string' && q.rule ? q.rule : null, text: typeof output.question === 'string' ? clean(output.question) : null });
  }

  // one dated fact about the chosen stock, from a search in this run
  if (fields.fact.state !== 'filled' && output.fact != null) {
    const cited = resolveRef(output.fact);
    // the chosen stock's candidate, when the choice is one of the form's candidates (a ticker-first form has none)
    const chosen = form.candidates.find((c) => c.symbol === choice.symbol) ?? null;
    // the third repair round (H): a citation of the chosen candidate's own line (`own_line`), or of a sourced finding with a
    // link and no publication date (`undated`, read exactly where the date check below would refuse it), reads as that
    // candidate's link finding: the source that confirmed the company. That finding then passes every check below, with
    // no exception and no second fallback. A citation of another candidate's own line is refused, as before
    const viaLink = !cited || !chosen?.linkFindingId ? null
      : cited.findingId === chosen.findingId ? 'own_line'
        : !ownLinkLines.has(cited.findingId) && isSearchFinding(cited, urls) && cited.source.url && !publishedDayOf(cited, urls) ? 'undated' : null;
    const f = viaLink ? resolveRef(chosen.linkFindingId) : cited;
    const date = f ? publishedDayOf(f, urls) : null;
    let reason = null;
    if (!f) reason = 'The fact it cited is not a finding on the record.';
    else if (ownLinkLines.has(f.findingId)) reason = 'The fact it cited is the form\'s own line on what the company sells, not a source\'s fact.';
    else if (!isSearchFinding(f, urls)) reason = 'The fact it cited is not a sourced fact from a search in this session.';
    else if (!f.source.url) reason = 'The fact has no link.';
    else if (!date) reason = 'The fact has no publication date.';
    else if (!about(f)) reason = `The fact is not about ${labelOf(choice)}.`;
    // the fact from the link shows a relationship finding's fact without its role, as companiesOf shows a relationship
    // (companies.js; review D6); a fact cited directly is stored as it is
    fields.fact = reason
      ? { ...fields.fact, state: 'not_verified', reason }
      : { ...fields.fact, state: 'filled', text: viaLink && f.kind === 'relationship' ? splitRole(f.fact).rest : f.fact, findingId: f.findingId, url: f.source.url, publishedDate: date, reason: null, ...(viaLink ? { fromLink: viaLink, citedFindingId: cited.findingId } : {}) };
    if (!reason && viaLink) notes.push({ code: `fact_from_link:${viaLink}`, field: 'fact', reason: FACT_FROM_LINK[viaLink] });
  }

  // the wrong-if: one condition, how it is checked, and the number or date itself (rulings R6)
  if (fields.wrongIf.state !== 'filled' && output.wrongIf != null) {
    const w = output.wrongIf;
    const refs = (Array.isArray(w.refs) ? w.refs : []).map(resolveRef).filter(Boolean);
    // the condition may state its own check's number: the percent from the list, the date it names (code checks both below)
    const own = [
      ...(FORM_PRICE_MOVE_PERCENTS.includes(w.percent) ? [{ fact: `${w.percent}% ${w.percent} percent` }] : []),
      ...(typeof w.date === 'string' && ISO_DAY.test(w.date) ? [{ fact: '', at: `${w.date}T12:00:00.000Z` }] : []),
    ];
    const check = FORM_WRONG_IF_CHECKS.includes(w.check) ? w.check : null;
    // a price check's words state the stock's move by design (its direction and percent are code's): the builder's
    // price-move rule is not read there; every other honesty rule is (review R2-3)
    const text = lineOf(clean(w.text).replace(/^it(?:'s|\s+is)\s+wrong\s+if\s+/i, ''), 'wrongIf', { held: [...held, ...refs, ...own], max: FIELD_TEXT_MAX, priceMove: check !== 'price' });
    let value = null;
    let reason = null;
    if (!text) reason = 'No wrong-if condition was left after its checks.';
    else if (!check) reason = 'The wrong-if did not say how it will be checked.';
    else if (check === 'price') {
      if (!FORM_PRICE_DIRECTIONS.includes(w.direction) || !FORM_PRICE_MOVE_PERCENTS.includes(w.percent)) reason = 'A price wrong-if needs a direction and a percent from the list.';
      else if (percentsIn(text).some((p) => p !== w.percent)) reason = `The wrong-if's words state another percent than its own ${w.percent}%.`;
      else { value = { percent: w.percent, direction: w.direction, close: null, closeDate: null, level: null }; needsClose = true; }
    } else if (check === 'date') {
      if (!isCalendarDay(w.date) || w.date <= todayEt) reason = 'A date wrong-if needs a real date after today.';
      else value = { date: w.date };
    } else if (check === 'figure') {
      const figure = clean(w.figure);
      const nums = numberTokensOf(figure);
      if (!figure || nums.length === 0) reason = 'A figure wrong-if needs the reported number.';
      else if (wordsFailOf(figure, { partnerName })) reason = 'The wrong-if\'s number broke an honesty rule (advice, a forecast, a confidence word or a price target).';
      else if (strayNumberOf(figure, [...refs.filter((f) => f.status === 'verified'), { fact: observation }]) !== undefined) reason = 'The wrong-if\'s number is not in a cited finding or in your words.';
      else value = { figure };
    }
    fields.wrongIf = reason
      ? { ...fields.wrongIf, state: 'not_verified', reason }
      : { ...fields.wrongIf, state: check === 'price' ? 'not_verified' : 'filled', text, check, value, findingIds: refs.map((f) => f.findingId), reason: check === 'price' ? CLOSE_UNREAD : null, awaitingClose: check === 'price' };
  }

  // peers: two or three on the list, each with a sourced finding that names it
  if (fields.peers.state !== 'filled' && Array.isArray(output.peers)) {
    const items = [...fields.peers.items];
    const dropped = [...fields.peers.dropped];
    for (const raw of output.peers) {
      const c = companyOf(raw, { universe, names });
      const drop = (reason) => {
        // a name the list does not hold is the model's words: it passes the honesty rules or is not stored
        const name = c.name || clean(raw?.name).slice(0, 120);
        const why = c.symbol ? null : wordsFailOf(name, { partnerName });
        if (why) {
          notes.push(nameRemovedNoteOf(why, 'peers'));
          removed.push({ kind: 'name', field: 'peers', code: why, ...writtenNameOf(raw) });
        }
        dropped.push({ name: why ? null : name, symbol: c.symbol, reason });
      };
      if (items.length >= FORM_PEERS_MAX) { drop(PEERS_CAPPED); continue; }
      if (!c.symbol) { drop(PEER_OFF_LIST); continue; }
      if (c.symbol === choice.symbol) { drop('It is the chosen stock itself.'); continue; }
      if (items.some((p) => p.symbol === c.symbol)) continue;
      if (!FORM_PEER_RELATIONS.includes(raw.relation)) { drop('It has no relation (supplier, customer or competitor).'); continue; }
      const f = resolveRef(raw.ref);
      // the finding supports the link between the two: it names the peer and the chosen stock (review A7)
      const findingNames = (who) => f.symbol === who.symbol || namesStockOf(f.fact, { symbol: who.symbol, name: who.name });
      if (!isSearchFinding(f, urls) || ownLinkLines.has(f.findingId) || !findingNames(c)) { drop('No sourced finding names it.'); continue; }
      if (!findingNames(choice)) { drop(`Its finding does not name ${labelOf(choice)}, so it does not support the link.`); continue; }
      const why = lineOf(raw.why, 'peers', { held: [...held, f], max: FIELD_TEXT_MAX });
      if (!why) { drop('Its line on why it moves the stock did not pass its checks.'); continue; }
      items.push({ symbol: c.symbol, name: c.name, relation: raw.relation, why, findingId: f.findingId });
    }
    const filled = items.length >= FORM_PEERS_MIN;
    fields.peers = { ...fields.peers, items, dropped, state: filled ? 'filled' : 'not_verified', reason: filled ? null : `Fewer than ${FORM_PEERS_MIN} peers have a sourced finding.` };
  }

  // what the next check looks at (the date is code's, set when the form is final)
  if (!fields.nextCheck.what && output.whatToCheck != null) {
    const what = lineOf(output.whatToCheck, 'nextCheck', { max: FIELD_TEXT_MAX, noDates: true });
    fields.nextCheck = { ...fields.nextCheck, what, reason: what ? NOT_YET : 'Nothing to check was left after its checks.' };
  }

  const plain = lineOf(output.plain, 'plain');
  return { form: { ...form, fields }, notes, written: [], words: [plain].filter(Boolean), needsClose: needsClose ? choice.symbol : null, removed, linkChecks: [] };
}

// ── one step, checked ───────────────────────────────────────────────────────

/**
 * Check one form step's model answer and build the form it leaves (before the market reads and the final checks:
 * settleFormStep). `kind`: the step's kind (formStepKindOf). Never fails for one bad sentence or one bad finding.
 * @param {object} ctx  { form, session, record, items, readAt, partnerExchangeId, nowIso, todayEt, mintFindingId,
 *                        universe, names, partnerName, observation, mapPeers } — `mapPeers` (the peer map's answer for the
 *                        chosen stock, beta task 1.4) only widens the last step's earnings read; nothing here shows it
 *                        to the model
 * @returns {{ ok: true, findings: object[], form: object, text: string, notes: object[], needs: { close: string|null,
 *   earnings: string[]|null, earningsFromMap: string[]|null }, removedSentences: object[], linkChecks: object[] }
 *   | { ok: false, rule: string }}  `earningsFromMap`: the symbols at the end of `earnings` that only the map adds; the
 *   route reads them apart (earningsWithMapOf).
 *   Beta task 2.2 (the event record; rulings Q-B, Q-C, Q-D and section 3), both INTERNAL — never stored on the form,
 *   never shown, never a step's words: `removedSentences`, what this step's checks took out, one entry per note that
 *   says so and in the notes' order — a sentence `{ kind: 'sentence', field, code, text }` (keptLinesOf), a company name
 *   `{ kind: 'name', field, code, name, symbol }` (both as the model wrote them), a finding screenedFindingsOf dropped
 *   `{ kind: 'finding', field: 'findings', code, url }` (its cited item's link, or null; no text) — and the question a
 *   check refused, `{ kind: 'question',
 *   field: 'question', code, text }`, which no note names. A finding validatedOf drops is not in it (the ruling names
 *   screenedFindingsOf). `linkChecks`, each candidate link a pass-1 step tested, in order: `{ name, symbol, passed, code,
 *   findingId, url }` — `passed` is the link check's own answer (linkOf), with LINK_REASONS' key as `code` when it is
 *   refused (null when it passed). A candidate whose link passed can still go to context for another reason (its line on
 *   what it sells; review EVR-A4): where it ends is the form's own (candidates, pending, context). A pass-2 step tests none.
 */
export function checkFormTurn(kind, output, ctx) {
  const { form, session, record, items = [], universe = gameUniverse, names = {}, partnerName = null, observation = '' } = ctx;
  if (!output || typeof output !== 'object') return { ok: false, rule: 'unparseable' };
  const current = currentFindingsOf(record);
  const searched = kind === 'retry' ? [] : items;
  const screened = screenedFindingsOf(kind === 'retry' ? [] : output.findings, { items: searched, current, universe, names, partnerName });
  const v = validatedOf(screened.findings, {
    record, items: searched, readAt: ctx.readAt ?? null, partnerExchangeId: ctx.partnerExchangeId, nowIso: ctx.nowIso, mintFindingId: ctx.mintFindingId,
    universe, names, partnerName,
  });
  if (!v.ok) return { ok: false, rule: v.rule };
  const built = v.checked.findings;
  const tempIds = v.checked.tempIds ?? {};
  const byId = new Map([...current, ...built].map((f) => [f.findingId, f]));
  const resolveRef = (ref) => {
    const r = clean(ref);
    if (!r) return null;
    return byId.get(Object.hasOwn(tempIds, r) ? tempIds[r] : r) ?? null;
  };
  const urls = searchedUrlsOf(session, searched);
  const held = [...[...byId.values()].filter((f) => f.status === 'verified'), { fact: observation }];
  // every name the answer gives with no symbol excuses its own capital words (rule (d), as validateStepTurn reads it)
  const unnamed = [
    ...(output.flow?.payers ?? []), ...(output.flow?.paid ?? []), ...(output.candidates ?? []), ...(output.context ?? []), ...(output.links ?? []), ...(output.peers ?? []),
    ...(output.sellers ?? []),
  ].filter((c) => c && !clean(c.symbol) && clean(c.name)).map((c) => ({ name: clean(c.name), candidate: null }));
  const scan = { universe: excusingUniverseOf(universe, { names: unnamed }) };
  const x = {
    form, universe, names, observation, todayEt: ctx.todayEt, resolveRef, urls, held, scan, partnerName,
    nowIso: ctx.nowIso, mintFindingId: ctx.mintFindingId, builtIds: new Set(built.map((f) => f.findingId)),
    pendingNames: form.pending.map((p) => ({ name: p.name, symbol: p.symbol })),
  };
  const r = kind === 'find' || kind === 'link' || kind === 'area' ? passOneOf(kind, output, x) : passTwoOf(kind, output, x);
  const notes = [...screened.notes, ...v.notes, ...r.notes];
  // the step's words: the model's own lines, as they passed, after code's own line when pass 1 ends with no company on
  // the list paid (passOneOf); a stand-in line only when none is left — never in their place
  let text = '';
  for (const w of r.words) {
    const next = text ? `${text} ${w}` : w;
    if (next.length > EXCHANGE_TEXT_ROOM) break;
    text = next;
  }
  if (!text) text = 'No line from this step passed its checks.';
  // pass 2 is final after this step when no field is open, or this was the retry, or no step is left
  let next = r.form;
  if (kind === 'fill' || kind === 'retry') {
    const final = kind === 'retry' || openFieldsOf(next).length === 0 || next.stepsUsed + 1 >= FORM_STEP_MAX;
    next = { ...next, next: final ? 'done' : 'step' };
  }
  const final = next.next === 'done';
  return {
    ok: true,
    findings: [...built, ...r.written],
    form: next,
    text,
    notes,
    needs: {
      close: r.needsClose ?? null,
      earnings: final && next.choice ? earningsSymbolsOf(next, ctx.mapPeers) : null,
      earningsFromMap: final && next.choice ? earningsSymbolsOf(next, ctx.mapPeers).slice(earningsSymbolsOf(next, null).length) : null,
    },
    removedSentences: [...screened.dropped, ...r.removed],
    linkChecks: r.linkChecks,
  };
}

/**
 * The last step's earnings symbols: the chosen stock and the agent's peers, then the peer map's peers on the session's
 * list (beta task 1.4). The route reads the first part as the read it makes with no map, and the map's part in a second
 * read of its own (task 1.7 review, KB-3: needs.earningsFromMap, earningsWithMapOf). The date uses the peers the merge
 * keeps and every agent peer its cap leaves out (nextCheckSymbolsOf): a date read for a map peer the cap leaves out is
 * never used.
 */
function earningsSymbolsOf(form, mapPeers) {
  const out = [form.choice.symbol, ...form.fields.peers.items.map((p) => p.symbol)];
  for (const p of mapPeers?.peers ?? []) if (!out.includes(p.symbol)) out.push(p.symbol);
  return out;
}

/**
 * The last step's earnings dates when the map adds symbols (task 1.7 review, KB-3): the route reads the step's own
 * symbols in the request it makes with no map, and the map's symbols in a second request, so a read that fails because
 * of a map symbol can never take a date away. `own`: the first read's answer; `fromMap`: the second's (null when the map
 * adds none); `mapSymbols`: the symbols the second read asked for. With no map, or when either read fails, the answer is
 * the first read's, exactly as with no map; else the first read's dates with the map symbols' own dates beside them.
 */
export function earningsWithMapOf(own, fromMap, mapSymbols = []) {
  if (!fromMap || !own?.ok || !fromMap.ok) return own;
  const dates = { ...own.dates };
  for (const s of mapSymbols) if (!Object.hasOwn(dates, s) && Object.hasOwn(fromMap.dates ?? {}, s)) dates[s] = fromMap.dates[s];
  return { ...own, dates };
}

// ── the peer map's peers (beta tasks 1.4 and 1.7) ──────────────────────────

const andList = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/**
 * The form's own line on where its peers came from: the map, this session's research, both, or neither. A map peer
 * whose link is past its expires_on says so; a peer both found, with another relation each, says which.
 */
function peersConfirmedOf(items) {
  const label = (p) => {
    const notes = [
      ...(p.dueForRecheck ? ['its link is due for re-check'] : []),
      ...(p.research && p.research.relation !== p.relation ? [`the map has it as a ${p.relation}, this session's research as a ${p.research.relation}`] : []),
    ];
    return `${labelOf(p)}${notes.length ? ` (${notes.join('; ')})` : ''}`;
  };
  const both = items.filter((p) => p.from === 'map' && p.research).map(label);
  const map = items.filter((p) => p.from === 'map' && !p.research).map(label);
  const research = items.filter((p) => p.from === 'research').map(labelOf);
  const lines = [];
  if (both.length) lines.push(`The peer map and this session's research confirmed ${andList(both)}.`);
  if (map.length) lines.push(`The peer map confirmed ${andList(map)}.`);
  if (research.length) lines.push(`This session's research confirmed ${andList(research)}.`);
  return lines.join(' ') || 'No peer was confirmed.';
}

/**
 * The order of the map's peers under the cap (beta task 1.7, the founder's ruling R2 of 13 Dec 2026): a stated share,
 * larger first; then floors ("10% or more", "more than 10%": a floor is not a share, so floors are not ordered by their
 * number); then links with no figure, or one the map cannot print (mapLinkWords.js shareKindOf, the same answer the
 * sentence prints by); then the later public date; last, the peer's symbol, A to Z — never the record's order, so a newer
 * file swapped in does not reshuffle peers.
 */
function mapOrderOf(a, b) {
  const rank = (p) => { const k = shareKindOf(p.figure); return k === 'share' ? 0 : k === 'floor' ? 1 : 2; };
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (rank(a) === 0 && a.figure.value !== b.figure.value) return b.figure.value - a.figure.value;
  const da = String(a.publishedDate ?? '');
  const db = String(b.publishedDate ?? '');
  if (da !== db) return da > db ? -1 : 1;
  return a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0;
}

/**
 * The peers field once the form is final, with the peer map's peers joined to the agent's: no company twice, at most
 * FORM_PEERS_MAX. `mapPeers`: peerMap.js peerMapPeersOf's answer for the chosen stock on the session's list, today. The
 * cap (beta task 1.7, the founder's ruling R2 of 13 Dec 2026):
 *   1. a company both the map and the agent found goes first, as one peer credited to both: the map's item, with the
 *      agent's own peer beside it as `research` ({ relation, why, findingId });
 *   2. the map's other peers then fill places, in mapOrderOf's order, until the form holds two when the agent has a peer
 *      the map does not give (one place stays for it), or three otherwise — a company both found takes one of them;
 *   3. the agent's own peers come next, until the form holds three.
 * A map peer is stored with its own evidence (from 'map', its source, its link id and the ids of the other links that
 * give it, the link sentence, its figure, the exact quote, its source address, its date, and whether it is due for a
 * re-check); the agent's are marked from this session's research. Never silent: a map peer the list or the cap leaves
 * out, and an agent's peer the cap now leaves out, go to `dropped` with the reason, each marked with where it came from
 * (the agent's earlier ones too). `confirmed` says which peers the map confirmed and which this session's research
 * confirmed. With no map peer kept, the field's state and reason stay as the agent's work left them; with one, it is
 * filled at FORM_PEERS_MIN peers. The next check still counts every agent peer the cap leaves out (nextCheckSymbolsOf).
 */
export function peersWithMapOf(field, mapPeers, choice) {
  const items = [];
  const dropped = field.dropped.map((d) => (d.from ? d : { ...d, from: 'research' }));
  const seen = new Set([choice?.symbol]);
  const ordered = [];
  for (const p of mapPeers?.peers ?? []) {
    if (seen.has(p.symbol)) continue;
    seen.add(p.symbol);
    ordered.push(p);
  }
  ordered.sort(mapOrderOf);
  const agentFound = new Set(field.items.map((p) => p.symbol));
  const mapGives = new Set(ordered.map((p) => p.symbol));
  const mapRoom = field.items.some((p) => !mapGives.has(p.symbol)) ? FORM_PEERS_MAX - 1 : FORM_PEERS_MAX;
  const fromMapOf = (p, reason) => ({ name: p.name, symbol: p.symbol, reason, from: 'map', source: p.source ?? null, linkId: p.linkId, otherLinkIds: p.otherLinkIds ?? [] });
  const keep = (p, room) => {
    if (items.length >= room) { dropped.push(fromMapOf(p, PEERS_CAPPED)); return; }
    items.push({
      symbol: p.symbol, name: p.name, relation: p.relation, from: 'map', source: p.source ?? null, linkId: p.linkId, otherLinkIds: p.otherLinkIds ?? [],
      link: p.link, figure: p.figure ?? null, quote: p.quote, url: p.url, publishedDate: p.publishedDate, namedAs: p.namedAs ?? null, expiresOn: p.expiresOn,
      dueForRecheck: p.dueForRecheck, research: null,
    });
  };
  for (const p of ordered) if (agentFound.has(p.symbol)) keep(p, FORM_PEERS_MAX);
  for (const p of ordered) if (!agentFound.has(p.symbol)) keep(p, mapRoom);
  for (const p of mapPeers?.offList ?? []) dropped.push(fromMapOf(p, p.reason ?? PEER_OFF_LIST));
  const fromMap = items.length;
  for (const p of field.items) {
    const held = items.find((q) => q.symbol === p.symbol);
    if (held) { if (held.from === 'map') held.research = { relation: p.relation, why: p.why, findingId: p.findingId }; continue; }
    if (items.length >= FORM_PEERS_MAX) { dropped.push({ name: p.name, symbol: p.symbol, reason: PEERS_CAPPED, from: 'research', findingId: p.findingId }); continue; }
    items.push({ ...p, from: 'research' });
  }
  const filled = items.length >= FORM_PEERS_MIN;
  const state = fromMap === 0 ? { state: field.state, reason: field.reason }
    : { state: filled ? 'filled' : 'not_verified', reason: filled ? null : `Fewer than ${FORM_PEERS_MIN} peers have a source: the peer map or a sourced finding.` };
  return { ...field, items, dropped, ...state, confirmed: peersConfirmedOf(items) };
}

// ── the step's end: market reads applied, and on the last step the final checks ──

/**
 * The match check (prompt §2.3): the chosen symbol, the company the fact's finding names, and — when the agent chose —
 * that company's role as a seller (its relationship finding on the record says Product owner or Supplier). The
 * player's pick and a ticker-first input check the first two.
 */
export function matchOf(form, findingsById) {
  const choice = form.choice;
  const no = (failedField, reason) => ({ ok: false, symbol: choice?.symbol ?? null, findingCompany: null, sellerRole: null, failedField, reason });
  if (!choice) return no('choice', 'No stock was chosen.');
  const fact = form.fields.fact.findingId ? findingsById.get(form.fields.fact.findingId) : null;
  if (!fact) return no('fact', 'There is no fact to match.');
  const named = fact.symbol ?? (namesStockOf(fact.fact, { symbol: choice.symbol, name: choice.name }) ? choice.symbol : null);
  if (named !== choice.symbol) return { ...no('fact', `The fact is about another company, not ${labelOf(choice)}.`), findingCompany: fact.symbol ?? null };
  if (choice.by !== 'agent') return { ok: true, symbol: choice.symbol, findingCompany: named, sellerRole: null, failedField: null, reason: null };
  const candidate = form.candidates.find((c) => c.symbol === choice.symbol);
  const rel = candidate ? findingsById.get(candidate.findingId) : null;
  const role = rel && rel.kind === 'relationship' && rel.status === 'verified' && rel.symbol === choice.symbol ? splitRole(rel.fact).role : null;
  if (!FORM_CANDIDATE_ROLES.includes(role)) return { ...no('choice', `${labelOf(choice)} is not a seller in this idea on the record.`), findingCompany: named, sellerRole: role };
  return { ok: true, symbol: choice.symbol, findingCompany: named, sellerRole: role, failedField: null, reason: null };
}

/**
 * The step's end. `close`: readLastClose's answer for a price wrong-if (or null); `earnings`: readEarningsDates's answer
 * (or null when this is not the last step); `step`: the step's entry (stepId, pass, kind, searched, costUsd, elapsedMs,
 * at; and `searchFailed` and `closeFailed`, each on it only when that read failed).
 * On the last step: the peer map's peers joined to the agent's (`mapPeers`: peerMap.js peerMapPeersOf's answer for
 * the chosen stock, which the route hands in; left out, the peers stay as the agent's work left them), the next check
 * date by code, every open field `not_verified` with its reason, the match check and the state (`complete` only when the
 * fields it needs are filled — all but the peers, FORM_COMPLETE_NEEDS_PEERS — and the match holds).
 */
/**
 * The next check's symbols (beta task 1.4; the founder's ruling: a map peer can only move the next check earlier): the
 * chosen stock, the peers the form keeps, then every agent peer that was on the peers field before the map's merge and
 * that the cap left out — its earnings date still counts. Never an agent peer the model step's own cap dropped earlier:
 * it never counted. With no map nothing is appended, so the symbols, and the date, are exactly as before.
 * @param {{ symbol: string }} choice
 * @param {{ items: { symbol: string }[] }} peers  the peers field as the form keeps it (after the merge)
 * @param {{ symbol: string }[]} [agentPeers]  the field's items before the merge
 */
export function nextCheckSymbolsOf(choice, peers, agentPeers = []) {
  const kept = [choice.symbol, ...peers.items.map((p) => p.symbol)];
  return [...kept, ...agentPeers.map((p) => p.symbol).filter((s) => !kept.includes(s))];
}

export function settleFormStep(form, { close = null, earnings = null, todayEt, step, findingsById, nowIso, mapPeers = null }) {
  let f = { ...form, fields: { ...form.fields } };
  const w = f.fields.wrongIf;
  let notFinalYet = false;
  if (w.awaitingClose === true && (close !== null || form.next === 'done')) {
    const level = close?.ok === true ? priceLevelOf({ close: close.close, percent: w.value.percent, direction: w.value.direction }) : null;
    f.fields.wrongIf = level === null
      ? { ...w, check: null, value: null, state: 'not_verified', reason: CLOSE_UNREAD, awaitingClose: false }
      : { ...w, value: { ...w.value, close: close.close, closeDate: close.date, level }, state: 'filled', reason: null, awaitingClose: false };
    // rule 7 (review A11): the step was called final before the close was read; with the wrong-if now empty, a step
    // that was not the retry and a step still left, the form is not final — the next step may fill it
    notFinalYet = level === null && form.next === 'done' && step?.kind !== 'retry' && form.stepsUsed + 1 < FORM_STEP_MAX;
  }
  f = {
    ...f,
    steps: [...f.steps, step],
    stepsUsed: f.stepsUsed + 1,
    searches: f.searches + (step.searched ? 1 : 0),
    costUsd: Math.round((f.costUsd + (Number.isFinite(step.costUsd) ? step.costUsd : 0)) * 1e6) / 1e6,
    notes: f.notes,
    updatedAt: nowIso,
  };
  if (notFinalYet) f = { ...f, next: 'step' };
  if (f.next !== 'done') return f;
  // the peer map (beta task 1.4): the chosen stock's map peers join the agent's here and only here, once the form is
  // final — no model step runs after this point, so the agent never sees them; before the date, so their earnings count.
  // The agent's peers before the merge still count for the date, kept or capped out: the map only moves it earlier.
  const agentPeers = f.fields.peers.items;
  if (mapPeers && f.choice) f.fields.peers = peersWithMapOf(f.fields.peers, mapPeers, f.choice);
  // the last step: the next check date by code
  const nc = f.fields.nextCheck;
  if (nc.what) {
    const set = nextCheckOf({ todayEt, symbols: nextCheckSymbolsOf(f.choice, f.fields.peers, agentPeers), earnings });
    f.fields.nextCheck = set.date
      ? { ...nc, ...set, state: 'filled', reason: null }
      : { ...nc, ...set, state: 'not_verified', reason: set.reason };
    // a calendar that ends inside the next 15 sessions shortens the earnings list: said, never silent (review A16)
    if (set.date && sessionAfter(todayEt, FORM_EARNINGS_LOOKAHEAD_SESSIONS) === null) {
      f = withNotes(f, [{ code: 'earnings_window_short', field: 'nextCheck', reason: `The market calendar does not cover all of the next ${FORM_EARNINGS_LOOKAHEAD_SESSIONS} sessions, so the earnings dates listed stop at the first check day.` }]);
    }
  }
  // every field still open is not verified, with its reason in plain words (rule 7, small thing 4)
  for (const k of FORM_FIELDS) {
    const field = f.fields[k];
    if (field.state === 'filled') continue;
    f.fields[k] = { ...field, state: 'not_verified', reason: field.reason && field.reason !== NOT_YET ? field.reason : 'It was still empty after the retry.' };
  }
  // a mismatch leaves the form incomplete: the fact it rests on is not verified, with the reason (an earlier reason stays)
  const match = matchOf(f, findingsById);
  if (!match.ok && f.fields.fact.state === 'filled') f.fields.fact = { ...f.fields.fact, state: 'not_verified', reason: match.reason };
  // complete: every field it needs filled and the match holding. The peers are not needed (FORM_COMPLETE_NEEDS_PEERS is
  // false; the peer map's first version keeps it so): their field stays as the agent's work and the map left it, filled
  // or not verified with its reason
  const allFilled = FORM_FIELDS.filter((k) => FORM_COMPLETE_NEEDS_PEERS || k !== 'peers').every((k) => f.fields[k].state === 'filled');
  return { ...f, match, state: allFilled && match.ok ? 'complete' : 'incomplete' };
}

/**
 * The symbols a step's names are read for: every symbol the model wrote (resolved on the session's list), every name it
 * wrote that the list's names resolve, and the form's own companies.
 */
export function formSymbolsOf(output, form, { universe = gameUniverse } = {}) {
  const out = new Set();
  const take = (c) => { const s = companyOf(c, { universe }).symbol; if (s) out.add(s); };
  for (const c of [...(output?.flow?.payers ?? []), ...(output?.flow?.paid ?? []), ...(output?.candidates ?? []), ...(output?.context ?? []), ...(output?.links ?? []), ...(output?.peers ?? []), ...(output?.sellers ?? [])]) take(c);
  for (const f of Array.isArray(output?.findings) ? output.findings : []) take({ name: f?.company, symbol: f?.symbol });
  for (const c of [...(form?.candidates ?? []), ...(form?.pending ?? []), ...(form?.context ?? []), ...(form?.fields?.peers?.items ?? [])]) if (c?.symbol) out.add(c.symbol);
  if (form?.choice?.symbol) out.add(form.choice.symbol);
  return [...out];
}

/** The finding ids the form rests on: never trimmed out of the prompt. */
export const formFindingIdsOf = (form) => [
  form?.premise?.findingId, ...(form?.candidates ?? []).flatMap((c) => [c.findingId, c.linkFindingId]), form?.fields?.fact?.findingId,
  ...(form?.fields?.wrongIf?.findingIds ?? []), ...(form?.fields?.peers?.items ?? []).map((p) => p.findingId),
].filter((id) => typeof id === 'string');

/** Notes join the form's own list, bounded (every removed sentence and narrowed name, with its reason). */
export const withNotes = (form, notes) => ({ ...form, notes: [...form.notes, ...notes].slice(-NOTES_MAX) });

const FAILED_STEPS_KEPT = 10;

/**
 * A step that failed (a reply cut off at the cap, a timeout, a check that threw, a lost save). It uses no step, but its
 * search and its cost stay on the form: a re-run never gets a free search (ruling R1: at most three for one idea), and
 * the cost the idea took counts every call made (section 2.3). After FORM_FAILED_STEPS_MAX failed steps the form ends
 * incomplete (the founder's answer to Q1): failedOutOf.
 */
export function failedFormStep(form, { step, nowIso }) {
  return failedOutOf(searchesSpentOf({
    ...form,
    failedSteps: [...(form.failedSteps ?? []), step].slice(-FAILED_STEPS_KEPT),
    searches: form.searches + (step.searched ? 1 : 0),
    costUsd: Math.round((form.costUsd + (Number.isFinite(step.costUsd) ? step.costUsd : 0)) * 1e6) / 1e6,
    updatedAt: nowIso,
  }));
}

const FAILED_OUT = 'Two steps of this form failed, so it stopped here.';

/**
 * A running form with FORM_FAILED_STEPS_MAX failed steps ends now, incomplete (Q1): every field not filled is not
 * verified with the reason, a filled one stays as it is; a candidate still waiting for its link is context, never left
 * waiting on a form that is done.
 */
function failedOutOf(form) {
  if (form.state !== 'running' || (form.failedSteps ?? []).length < FORM_FAILED_STEPS_MAX) return form;
  const fields = Object.fromEntries(FORM_FIELDS.map((k) => [k, form.fields[k].state === 'filled' ? form.fields[k] : { ...form.fields[k], state: 'not_verified', reason: FAILED_OUT, awaitingClose: false }]));
  const context = [...form.context];
  const notes = [{ code: 'steps_failed', field: 'form', reason: FAILED_OUT }];
  const why = contextWhyOf('unsupported', 'steps_failed');
  for (const p of form.pending ?? []) {
    if (context.some((c) => sameCompany(c, p))) continue;
    if (context.length >= CONTEXT_MAX) {
      notes.push({ code: 'context:over_cap', field: 'candidates', reason: `${labelOf(p)}: only ${CONTEXT_MAX} names are kept as context, so it was left out (${why})` });
      continue;
    }
    context.push(contextEntryOf(p, 'unsupported', { role: p.role, detail: 'steps_failed', ifRight: p.ifRight }));
    notes.push({ code: 'context:unsupported', field: 'candidates', reason: `${labelOf(p)}: ${why}` });
  }
  return withNotes({ ...form, fields, context, pending: [], state: 'incomplete', next: 'done' }, notes);
}

const SEARCHES_SPENT = 'The searches for this idea were used up by steps that failed, so no company could be looked for.';

/**
 * A pass-1 form whose next step would need a search after failed attempts spent all three (ruling R1) settles at once,
 * so it never waits on a step that cannot run (review B1, B2). With no find made: the form ends incomplete, every field
 * not verified with the reason. With candidates waiting for their link: each turns to context, unsupported, as when no
 * link step is left (passOneOf), and the choice comes next. Pass 2 needs nothing here: its retry never searches.
 */
function searchesSpentOf(form) {
  if (form.state !== 'running' || form.pass !== 1 || form.searches < FORM_SEARCHES_MAX) return form;
  if (form.steps.filter((s) => s.pass === 1).length === 0) {
    const fields = Object.fromEntries(FORM_FIELDS.map((k) => [k, { ...form.fields[k], state: 'not_verified', reason: SEARCHES_SPENT }]));
    return withNotes({ ...form, fields, state: 'incomplete', next: 'done' }, [{ code: 'searches_spent', field: 'form', reason: SEARCHES_SPENT }]);
  }
  if (form.next !== 'step' || form.pending.length === 0) return form;
  const context = [...form.context];
  const why = contextWhyOf('unsupported', 'searches_spent');
  const notes = [];
  for (const p of form.pending) {
    if (context.some((c) => sameCompany(c, p))) continue;
    // never silently dropped, and never said to be context when it is not: past the cap, the cap's note (review R2-9)
    if (context.length >= CONTEXT_MAX) {
      notes.push({ code: 'context:over_cap', field: 'candidates', reason: `${labelOf(p)}: only ${CONTEXT_MAX} names are kept as context, so it was left out (${why})` });
      continue;
    }
    context.push(contextEntryOf(p, 'unsupported', { role: p.role, detail: 'searches_spent', ifRight: p.ifRight }));
    notes.push({ code: 'context:unsupported', field: 'candidates', reason: `${labelOf(p)}: ${why}` });
  }
  const premiseBlocks = form.premise?.state === 'not_shown' || form.premise?.state === 'stale';
  const listedPaid = listedPaidOf(paidSideOf(form, form.flow, null), context.filter((c) => c.reason === 'loses'));
  const blocked = form.candidates.length === 0 && !listedPaid && !premiseBlocks ? 'no_listed_company' : form.blocked;
  return withNotes({ ...form, context, pending: [], blocked, next: 'choose' }, notes);
}
