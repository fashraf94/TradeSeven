// api/_utils/sharedResearch/stepSchema.js
//
// Shared Research — THE MODEL TURN'S SCHEMAS AND THE VALIDATOR (spec §6.4, §6.7,
// §15 S-2, S-3; rulebook docs/design/SHADOW_VOICE_RULES_V1.md §4).
//
// The schemas go to the model as structured outputs (`output_config.format`):
// every object closed, every key required, nullable through anyOf. Structured
// outputs take no length or count limits, so every limit is checked HERE.
//
// validateStepTurn(output, ctx) turns one model answer into finding inputs the
// record model builds, in order, or names the rule it broke. A rule marked ✗ in
// spec §6.4 FAILS THE STEP (nothing is appended; the model is not re-asked —
// one turn per step, R5); the rest downgrade:
//   1. a `retrieval` support must name a real item index → a `retrieval` source
//      with the item's url, `verified`; a bad index downgrades the finding to an
//      `inference`, statusReason `uncited` (the A7 rule). `inference` support →
//      the partner exchange as source, `unverified`/`inference`; `unresolved` →
//      `unavailable` with a typed reason. Dates by §15 S-2; the label's
//      " · undated" when `at` fell back to the read time; the record id by S-3.
//   2. a symbol resolves only inside the universe. A ticker-shaped word in
//      model text that is not in the universe, the index names or ACRONYMS
//      (and that A2's four narrow excuses do not cover — excusingUniverseOf)
//      costs only where it sits (beta task 1.1, A1): its finding or company
//      entry is not written, its claim, next action or summary is withheld,
//      its reply sentence is removed — never the step, and never the word.
//   3. ✗ a kind outside the model's six (never check_receipt, setup,
//      observation — observations are the player's — nor idea/next_action,
//      which the validator writes itself).
//   4. a company is supported only with a resolved symbol AND a verified
//      relationship finding with that symbol; only then is its claim written.
//   5. ✗ a `supersedes` that names no current finding, or a forked chain.
//   6. ✗ a summary resting on anything but 1–25 current findings, or a summary
//      sentence with a number no basedOn finding holds (`unsupported_number`;
//      a finding holds its fact's numbers and its own dates — heldNumbersOf).
//   7. ✗ the forbidden patterns in the reply, the summary, any fact, a claim or
//      the next action.
//   8. ✗ more than 12 findings, or a step that would take the record past 100.
// ✗ also: a support, company or summary citing a finding the step did not
// write and the record does not hold currently (`invalid_source`).
//
// KB-1 (Amendment A §A4.6): on a turn whose EFFECTIVE method's source is `kb`
// — and on no other turn — three more checks, each ✗ like rule 7
// (kbTurnFailOf): `method_as_source`, `method_example_as_fact`,
// `service_promise`. The next action cites the turn's method (`ctx.method`).

import { createHash } from 'node:crypto';
import {
  FINDING_FACT_MAX_LEN, SOURCE_LABEL_MAX_LEN, RECORD_ID_MAX_LEN, SOURCE_URL_MAX_LEN, SUMMARY_TEXT_MAX_LEN, BASED_ON_MAX,
  FINDINGS_MAX, FINDING_ID_PREFIX, currentFindingsOf, isInstant, buildFinding, isSourceUrl,
} from '../researchRecords/model.js';
import { RELATIONSHIP_ROLES, ROLE_SEPARATOR, UNRESOLVED_REASONS } from '../../../src/constants/sharedResearch.js';
import { gameUniverse, resolveSymbol, namesCompany, isSameCompany, nameAsTickerOf, splitRole, leadNameOf } from './companies.js';
import { METHOD_SOURCE, methodMarkersFor } from './method.js';
// Beta task 1.1, A2: the guard reads every symbol the game list or the directory holds (through the session universe,
// ruling Q-2 A); rule (a) reads the game companies' names (ruling Q-3); rule (b) reads the approved word list.
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { EXCUSED_WORDS } from './excusedWords.js';

/**
 * Capital words that are not tickers (the scan's allowance). A COPY of the
 * Huddle script's list (api/_utils/huddle/scriptPrompt.js ACRONYMS — spec §6.4
 * rule 2, K-5), kept here so this module does not load the Huddle's prompt
 * graph; stepSchema.test.js pins the two equal, so they cannot drift. Share one
 * list once a shared home exists.
 */
export const ACRONYMS = Object.freeze([
  'AM', 'PM', 'ET', 'US', 'USA', 'UK', 'EU', 'CPI', 'PPI', 'PCE', 'GDP', 'ISM', 'FOMC', 'NFP', 'JOLTS', 'EPS', 'CEO', 'CFO',
  'AI', 'ETF', 'ETFS', 'IPO', 'SEC', 'FDA', 'FTC', 'DOJ', 'NYSE', 'EODHD', 'OK', 'TV', 'API', 'GLP', 'EV', 'EVS', 'BMO', 'AMC',
]);
export const INDEX_NAMES = Object.freeze(['SPY', 'QQQ', 'DIA', 'IWM', 'VIX']);

/** The kinds the model may write. `idea` and `next_action` are the validator's; `observation` is the player's. */
export const MODEL_FINDING_KINDS = Object.freeze(['coverage', 'release', 'earnings_fact', 'product', 'relationship', 'inference']);
/** The kinds a retrieved item may back. */
export const RETRIEVAL_KINDS = Object.freeze(['coverage', 'release', 'earnings_fact', 'product', 'relationship']);
export const SUPPORT_KINDS = Object.freeze(['retrieval', 'inference', 'unresolved']);
export const STEP_FINDINGS_MAX = 12;
export const REPLY_MAX = 1200;
export const NEXT_LABEL_MAX = 120;
export const NEXT_PURPOSE_MAX = 240;
export const COMPANIES_MAX = 6;
export const FRAME_QUESTION_MAX = 500;
export const FRAME_CHECK_MAX = 300;
export const LABELS = Object.freeze({
  inference: 'Inferred in this step',
  unresolved: 'Not yet checked',
  claim: 'Proposed claim',
  undated: ' · undated',
});
/** The marker when a step proposes no next action — exactly this (spec §16 NS-1): the server never claims the question is answered. */
export const NO_NEXT_STEP_FACT = 'No next step proposed.';
/** A next action that claims the question is answered ("None needed — the question is answered"): not written (NS-1). */
const CLAIMS_ANSWERED = /\b(?:question|it)\s+(?:is|has\s+been|looks|seems|appears)\s+(?:(?:now|fully|already|largely)\s+)?answered\b|\b(?:none|nothing)\s+(?:further\s+)?(?:is\s+)?needed\b|\bno\s+(?:further|next|more)\s+steps?\s+(?:is\s+|are\s+)?needed\b/i;
/** Findings a step may never supersede: the player's own material and the story the investigation started from. */
export const PROTECTED_REASONS = Object.freeze(['player_words', 'player_drop', 'from_drop', 'reporter_content']);

// ── the schemas (structured outputs) ────────────────────────────────────────

const str = (description) => ({ type: 'string', description });
const nullable = (t) => ({ anyOf: [t, { type: 'null' }] });
const obj = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });

/** What one step turn returns (spec §6.4). Limits are in the descriptions; the validator enforces them. */
export const STEP_SCHEMA = Object.freeze(obj({
  reply: str('What this step found, in plain sentences, at most 1,200 characters.'),
  findings: {
    type: 'array',
    description: 'At most 12 new findings, each one fact.',
    items: obj({
      tempId: str('Your own id for this finding in this answer, e.g. "t1".'),
      kind: { type: 'string', enum: [...MODEL_FINDING_KINDS] },
      fact: str('One fact, at most 500 characters. No ticker outside the list you were given.'),
      symbolCandidate: nullable(str('The symbol, only from the game universe list; otherwise null.')),
      companyName: nullable(str('The company the fact is about, in words; null when it is about no one company.')),
      support: obj({
        kind: { type: 'string', enum: [...SUPPORT_KINDS] },
        index: nullable({ type: 'integer', description: 'retrieval: the item number the fact comes from.' }),
        from: { type: 'array', items: { type: 'string' }, description: 'inference: the finding ids or tempIds it rests on.' },
        reason: nullable({ type: 'string', enum: [...UNRESOLVED_REASONS] }),
      }),
      at: nullable(str("The fact's own date, YYYY-MM-DD, when the source states one; else null.")),
      supersedes: nullable(str('The id of a record finding this one corrects; else null.')),
    }),
  },
  summary: nullable(obj({
    text: str('The answer so far, at most 1,000 characters; every number in it appears in a finding it rests on.'),
    basedOn: { type: 'array', items: { type: 'string' }, description: '1 to 25 finding ids or tempIds.' },
  })),
  lines: obj({
    support: nullable(str('The finding id or tempId that most supports the answer.')),
    complication: nullable(str('The finding id or tempId that most complicates it.')),
    missing: nullable(str('The finding id or tempId of the most important missing link.')),
  }),
  nextAction: nullable(obj({
    label: str('The one next step, at most 120 characters.'),
    purpose: str('Why it is the weakest link, at most 240 characters.'),
  })),
  companies: {
    type: 'array',
    description: 'At most 6 companies this question reaches.',
    items: obj({
      companyName: str('The company, in words.'),
      symbolCandidate: nullable(str('Its symbol, only from the game universe list; otherwise null.')),
      role: { type: 'string', enum: [...RELATIONSHIP_ROLES] },
      relationshipRef: nullable(str('The finding id or tempId of its relationship fact.')),
      openRef: nullable(str('The finding id or tempId of its open significance question.')),
      claim: nullable(obj({
        effect: str('What the development does for this company.'),
        relationship: str('Through which relationship.'),
        evidence: str('Which findings show it.'),
        uncertainty: str('What is not established.'),
      })),
    }),
  },
}));

/** What one framing turn returns (spec §6.3 frame). */
export const FRAME_SCHEMA = Object.freeze(obj({
  question: str('One answerable research question, at most 500 characters.'),
  check: str('What you will check first, at most 300 characters.'),
  notEstablished: str('What the observation does not establish yet, at most 300 characters.'),
}));

// ── text checks ──────────────────────────────────────────────────────────────

const TICKERISH = /\b[A-Z]{2,5}(?:[.-][A-Z])?\b/g;
/** Ticker-shaped words in a text that are not in the universe, the index names or the acronyms. */
export function strayTickersOf(text, universe = gameUniverse) {
  const out = [];
  for (const w of String(text ?? '').match(TICKERISH) || []) {
    if (ACRONYMS.includes(w) || INDEX_NAMES.includes(w)) continue;
    if (universe.has(w.replace('.', '-'))) continue;
    // Build 3b (review L2-3): a research session's listed everyday names written in capitals ("TSMC"); none on the game list
    if (typeof universe.allowsWord === 'function' && universe.allowsWord(w)) continue;
    out.push(w);
  }
  return out;
}

/** What a written text says in place of a ticker the universe does not hold (no such ticker is written — spec STOP list). */
export const STRAY_TICKER_MASK = "(symbol not in the app's records)";
/** The text with every ticker-shaped word the universe, the index names and the acronyms do not hold masked. */
export function maskStrayTickers(text, universe = gameUniverse) {
  const stray = new Set(strayTickersOf(text, universe));
  return stray.size ? String(text).replace(TICKERISH, (w) => (stray.has(w) ? STRAY_TICKER_MASK : w)) : text;
}

// ── A2: the validators' narrow excuses (beta task 1.1) ──────────────────────────
//
// The step and builder validators scan with a wider universe than the default one above: its `allowsWord` also
// excuses (a) a ticker-shaped word of a game company's name ("KLA" of "KLA Corporation"), (b) a word of the approved
// list (excusedWords.js: "CNBC", "DRAM") and (d) a capital word inside a company name the answer (or the record, from
// an earlier step) gives with no resolved symbol, when another word of that name is not ticker-shaped ("SK" of "SK
// Hynix"). Rule (c) (a hyphen join) excused none of the first sitting's words and is not built (ruling, change 3).
// THE GUARD: a symbol on the game list or in the directory is never excused, by any rule — "UTI" of "Patterson-UTI"
// and "CMC" of "CMC Markets" stay stray. Nothing else reads this universe: the default scan does not move.

const EXCUSED = new Set(EXCUSED_WORDS);
/** A symbol the game list or the directory holds (the guard): never excused. */
const isAnySymbol = (w) => { const s = w.replace('.', '-'); return gameUniverse.has(s) || RESEARCH_SESSION_UNIVERSE.has(s); };
/** Rule (a): the ticker-shaped words of the 228 game companies' names. */
const GAME_NAME_WORDS = new Set(Object.values(GAME_COMPANY_NAMES).flatMap((n) => String(n).match(TICKERISH) || []));
/** A word that could be a ticker: one to five capitals, with at most one dotted or hyphened letter ("BRK.B"). */
const TICKER_SHAPED = /^[A-Z]{1,5}(?:[.-][A-Z])?$/;
/**
 * Rule (d): the capital words of a company name that are excused — only when the name has another word that is not
 * ticker-shaped ("SK Hynix" excuses "SK"; "SKX" alone excuses nothing).
 */
export function nameCapitalWordsOf(name, { candidate = '' } = {}) {
  // review A-2: a word in brackets is a ticker written beside the name ("Berkshire Hathaway (BRK.A)"), and the entry's
  // own candidate is the symbol it claims — neither is a word of the name, so neither is excused
  const n = String(name ?? '').normalize('NFKC').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  const words = n.split(/[^\p{L}\p{N}.]+/u).map((w) => w.replace(/\.+$/, '')).filter(Boolean);
  if (!words.some((w) => !TICKER_SHAPED.test(w))) return [];
  const own = String(candidate ?? '').trim().toUpperCase().replace(/-/g, '.');
  return (n.match(TICKERISH) || []).filter((w) => own === '' || w.replace(/-/g, '.') !== own);
}
/**
 * The validators' scan universe: the session's own, with A2's excuses added to its `allowsWord`. `names`: the company
 * names rule (d) reads (none: rules (a) and (b) only).
 */
export function excusingUniverseOf(universe = gameUniverse, { names = [] } = {}) {
  const fromNames = new Set(names.flatMap((x) => (typeof x === 'string' ? nameCapitalWordsOf(x) : nameCapitalWordsOf(x?.name, { candidate: x?.candidate }))));
  const own = typeof universe.allowsWord === 'function' ? universe.allowsWord : null;
  const allowsWord = (w) => (own !== null && own(w) === true) || (!isAnySymbol(w) && (EXCUSED.has(w) || GAME_NAME_WORDS.has(w) || fromNames.has(w)));
  return Object.freeze({ ...universe, allowsWord });
}
/** The names of companies with no resolved symbol the record already holds (its leads: "{Role} · {name}: {fact}"). */
function recordLeadNamesOf(current) {
  return current.filter((f) => (f?.kind === 'relationship' || f?.kind === 'product') && typeof f.symbol !== 'string')
    .map((f) => leadNameOf(f.kind === 'relationship' ? splitRole(f.fact).rest : f.fact)).filter(isNameShaped);
}
/** Words that may sit inside a company's name in lower case ("Bank of America", "Procter & Gamble"). */
const NAME_LINKS = new Set(['of', 'and', '&', 'the', 'de', 'du', 'la', 'y']);
/**
 * Does a lead read as a company's name (review A-6)? At most 60 characters and six words, no sentence punctuation, and
 * each word starts with a capital or a digit or is a link word — never sentence text ("Memory makers — SK Hynix leads…").
 */
export function isNameShaped(lead) {
  const s = typeof lead === 'string' ? lead.trim() : '';
  if (!s || s.length > 60 || /[—–:;!?]/.test(s)) return false;
  const words = s.split(/\s+/);
  return words.length <= 6 && words.every((w) => /^[\p{Lu}\p{N}]/u.test(w) || NAME_LINKS.has(w.toLowerCase()));
}

/**
 * Learning claims (rulebook §2.4, §4 (6)). The strong words count in a sentence
 * about the agent, the partner (by name too), "I" or "we"; the softer ones —
 * business prose uses them ("margins improved", "the deal unlocks orders") —
 * only in a sentence about the agent or the partner.
 */
const LEARNING_STRONG = /\b(?:learn(?:s|ed|t|ing)?|smarter|remember(?:s|ed|ing)?|level(?:s|ed)?\s+up|getting\s+better|got\s+better)\b/i;
const LEARNING_SOFT = /\b(?:improv\w*|evolv\w*|intelligen\w*|unlock\w*|grow(?:s|n|ing)?|grew)\b/i;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Who is the agent (spec §17 FQ-9): "the agent", "your/my/our agent(s)", the partner ("your/my/our/research partner";
// "the partner" is business prose — "the partner portal") and its own name (PARTNER_TOKEN). A bare plural "agents" is
// business prose ("Leasing agents have considered lower rents", "AI agents") and is no one of us.
const PARTNER_WORDS = String.raw`the\s+agent|(?:your|my|our)\s+agents?|(?:your|my|our|research)\s+partner`;
/**
 * The partner's own name stands in a sentence as this token before the subject
 * checks run, so a name with letters outside ASCII ("José", "Élodie") has real
 * word edges (JS `\b` is ASCII-only — refuter SH-4).
 */
const PARTNER_TOKEN = 'PARTNERNAME';
function withPartnerToken(s, partnerName) {
  const n = typeof partnerName === 'string' ? partnerName.trim() : '';
  if (n.length < 2) return s;
  return s.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(n)}(?![\\p{L}\\p{N}_])`, 'giu'), PARTNER_TOKEN);
}
/** Curly apostrophes read as straight ones ("I’ve" is "I've" — refuter SH-3). */
const straightApostrophes = (s) => s.replace(/[‘’ʼ]/g, "'");
/**
 * The words that may stand between "considered" and its subject: auxiliaries, negations ("haven't"), adverbs
 * ("thoroughly"), "too"/"also" and commas around them — never another noun (refuter SH-3).
 */
const CONSIDER_FILLER = String.raw`(?:,?\s+(?:have|has|had|also|already|then|just|first|now|not|never|did|do|does|was|were|is|are|been|being|be|will|would|could|might|may|should|shall|must|too|all|both|ourselves|myself|itself|\w+ly|\w+n't),?)*`;
/** The subjects a sentence is "about us" by: the agent, the partner (and the partner's own name, as PARTNER_TOKEN), I, we. */
const SUBJECTS = Object.freeze({
  us: new RegExp(String.raw`\b(?:${PARTNER_WORDS}|I|I'm|I've|we|we're|we've|me|my|our|${PARTNER_TOKEN})\b`, 'i'),
  agent: new RegExp(String.raw`\b(?:${PARTNER_WORDS}|${PARTNER_TOKEN})\b`, 'i'),
  willDo: new RegExp(String.raw`\b(?:${PARTNER_WORDS}|it|I|we|${PARTNER_TOKEN})\s+will\s+(?:buy|sell|trade|swap|act|execute|hold|short|equip|deploy)\b`, 'i'),
  // spec §16 FQ-3: "considered" with the agent, the partner (by name too), "I" or "we" as its subject — directly, through
  // the filler above ("we have thoroughly considered"), or as the passive's agent ("considered by your agent");
  // "Eaton is widely considered the leader" is business prose and passes.
  considered: new RegExp(String.raw`\b(?:${PARTNER_WORDS}|I|we|${PARTNER_TOKEN})(?:'ve|'d|'re|'m)?${CONSIDER_FILLER}\s+considered\b|\bconsidered\s+by\s+(?:${PARTNER_WORDS}|${PARTNER_TOKEN})\b`, 'i'),
  // "by me" / "by us" case-sensitively: "considered by US regulators" names no one of us (refuter SH-5).
  consideredByUs: /\bconsidered\s+by\s+(?:me|us)\b/,
});
/** The forbidden patterns (spec §6.4 rule 7; rulebook §2 and §4 (6)) that need no subject. Tested per sentence. */
export const FORBIDDEN_PATTERNS = Object.freeze({
  guarantee: /\bguarantee/i,
  will_do: /\bwill do\b/i,
  confidence_number: /\d+(?:\.\d+)?\s*(?:%|percent|per\s*cent|pct)[^.!?]{0,40}\bconfiden|\bconfiden\w*[^.!?]{0,40}\d+(?:\.\d+)?\s*(?:%|percent|per\s*cent|pct)/i,
  price_target: /\bprice\s+targets?\b|\btarget\s+price\b/i,
  price_forecast: /\b(?:shares?|stock|price)\b[^.!?]{0,40}\b(?:could|will|may|might|should|to)\s+(?:climb|rise|fall|drop|reach|hit|trade|head|go)\w*\s+(?:to|toward|towards|above|below|past|near)\s+\$\s?\d/i,
  buy_sell_advice: /\b(?:you|we|I|investors|players?)\s+should\s+(?:buy|sell|short|add|trim|own)\b|\b(?:buy|sell|short)\s+(?:now|the\s+(?:stock|shares|dip))\b|\b(?:good\s+)?time\s+to\s+(?:buy|sell)\b|\bstrong\s+(?:buy|sell)\b|\bis\s+an?\s+(?:strong\s+)?(?:buy|sell)\b/i,
});
/**
 * Beta task 1.2, fault 5: a company's own plan is not the agent's promise. `will_do` counts "it" as the agent; on the
 * form path a sentence that REPORTS a plan ("Meta says it will buy 2,600 megawatts", "according to the filing, it will
 * buy…") lets "it will …" stand — only when no one of us is in the sentence (SUBJECTS.us: the agent, the partner and its
 * name, I, we): "We said it will buy" still fails, and so do "I will buy" and a bare "It will buy more shares".
 */
const REPORTING = /\b(?:says?|said|saying|plans?|planned|planning|announce[sd]?|announcing|expects?|expected|told|tells|according\s+to|aims?|aimed|intends?|intended|reports?|reported|states|stated|disclosed|guided|pledged|committed)\b/i;
const isReportedPlan = (s, subj) => REPORTING.test(s) && !SUBJECTS.us.test(subj);
/** An imperative "Buy ETN …" / "Sell Eaton …" at a sentence's start (case-sensitive: "Sell-side" and "Short interest" are not advice). */
const IMPERATIVE = /^\s*(?:Buy|Sell|buy|sell)\s+(?:shares\b|the\s+stock\b|[A-Z][\w.&-]*)/;
export const sentencesOf = (text) => String(text ?? '').split(/(?<=[.!?])\s+/).filter(Boolean);

/**
 * Change 2 (beta task 1.1): the units a removal takes WHOLE. sentencesOf splits after "Bros.", "Inc." and "U.S."; for a
 * removal only (A1, C2, the dead end, a refused company), a piece is joined to the next when it ends in one of these
 * abbreviations — Inc., Corp., Co., Ltd., Bros., U.S., U.K., No., vs., Dr., Mr., Ms., St., Jr., a shortened month or a
 * single capital initial — or when the next piece starts in lower case. A unit is removed if any piece of it fails, so
 * a removal never leaves a fragment that changes what stays. sentencesOf itself and the 320 cut do not change.
 */
const UNIT_JOIN_END = /(?:(?:^|[\s("'“])(?:Inc|Corp|Co|Ltd|Bros|U\.S|U\.K|No|vs|Dr|Mr|Ms|St|Jr|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec|[A-Z])|\.[A-Z])\.$/;
export function removalUnitsOf(text) {
  const units = [];
  for (const piece of sentencesOf(text)) {
    const prev = units.length ? units[units.length - 1] : null;
    if (prev !== null && (UNIT_JOIN_END.test(prev) || /^\p{Ll}/u.test(piece))) units[units.length - 1] = `${prev} ${piece}`;
    else units.push(piece);
  }
  return units;
}

/**
 * The forbidden pattern names a text breaks (each sentence on its own, after
 * Unicode normalization), learning claims included.
 * @param {string} text
 * @param {{ partnerName?: string|null, reportedPlans?: boolean, units?: boolean }} [opts]  the partner's own name counts as
 *   a subject. Beta task 1.2, the form path only (both off by default, so every other caller reads as before):
 *   `reportedPlans` lets a reported plan stand ("Meta says it will buy…", fault 5: isReportedPlan below); `units` also
 *   reads each removal unit whole (removalUnitsOf: never a piece split after "U.S." or "Bros.", fault 4) — beside the
 *   sentences, never instead of them, so a whole unit can only add a hit ("Our U.S. coverage keeps getting better.").
 */
export function forbiddenIn(text, { partnerName = null, reportedPlans = false, units = false } = {}) {
  const hits = new Set();
  const t = normalizeText(text);
  const pieces = units ? [...new Set([...sentencesOf(t), ...removalUnitsOf(t)])] : sentencesOf(t);
  for (const s of pieces) {
    for (const [name, re] of Object.entries(FORBIDDEN_PATTERNS)) if (re.test(s)) hits.add(name);
    const subj = withPartnerToken(straightApostrophes(s), partnerName); // the subject checks read this form
    if (SUBJECTS.willDo.test(subj) && !(reportedPlans && isReportedPlan(s, subj))) hits.add('will_do');
    if (SUBJECTS.considered.test(subj) || SUBJECTS.consideredByUs.test(subj)) hits.add('considered');
    if (IMPERATIVE.test(s)) hits.add('buy_sell_advice');
    if ((LEARNING_STRONG.test(s) && SUBJECTS.us.test(subj)) || (LEARNING_SOFT.test(s) && SUBJECTS.agent.test(subj))) hits.add('learning_claim');
  }
  return [...hits];
}

/** A finding id or a uuid in a text is an id, not a quantity (refuter SH-13: the prompt shows the model f_<uuid> ids). */
const ID_SHAPED = /\bf_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
/** One digit run's comparable form: "1,200" → "1200", "1.90" → "1.9", ".75" → "0.75"; any other spelling ("3,75") is kept raw. */
function numberKeyOf(raw) {
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(raw)) return String(Number(raw.replace(/,/g, '')));
  if (/^\d*\.?\d+$/.test(raw)) return String(Number(raw));
  return `raw:${raw}`; // never equal to a different spelling: an unreadable figure is never "held" by accident
}
/**
 * The numbers a text states, comparable (after NFKC: a fullwidth ４０ is 40). A
 * digit run glued to a letter or an underscore is an id or a label ("t1",
 * "Q3"), not a stated quantity; so is a finding id. Digits outside ASCII that
 * NFKC leaves (٤٠) are kept raw, so they are never held (refuter SH-9).
 */
export function numberTokensOf(text) {
  const t = String(text ?? '').normalize('NFKC').replace(ID_SHAPED, ' ');
  const out = (t.match(/(?<![A-Za-z_\d])\.?\d(?:[\d.,]*\d)?/g) || []).map(numberKeyOf);
  for (const run of t.match(/\p{Nd}+/gu) || []) if (/[^0-9]/.test(run)) out.push(`raw:${run}`);
  return out;
}

const MONTH_INDEX = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** A real month name or its abbreviation — never a word that starts like one ("declined", "margin": refuter SH-6). */
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec';
const ISO_DAY_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
/** "November 5, 2026", "Nov. 5" — the day not followed by more digits or a percent ("Nov 5%" is no date). */
const MONTH_DAY_RE = new RegExp(String.raw`\b(${MONTHS})\.?\s+(\d{1,2})(?![\d%]|[.,]\d)(?:,?\s+(\d{4})\b)?`, 'gi');

/** The date mentions in a text, `{ y (or null), m, d }`. */
export function dateMentionsOf(text) {
  const t = String(text ?? '').normalize('NFKC');
  const out = [];
  for (const m of t.matchAll(ISO_DAY_RE)) out.push({ y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) });
  for (const m of t.matchAll(MONTH_DAY_RE)) out.push({ y: m[3] ? Number(m[3]) : null, m: MONTH_INDEX[m[1].slice(0, 3).toLowerCase()], d: Number(m[2]) });
  return out;
}
/** The text with the date mentions `keep(mention)` names taken out (all of them when `keep` is omitted). */
function withoutDates(text, keep = () => true) {
  const t = String(text ?? '').normalize('NFKC');
  return t
    .replace(ISO_DAY_RE, (m, y, mo, d) => (keep({ y: Number(y), m: Number(mo), d: Number(d) }) ? ' ' : m))
    .replace(MONTH_DAY_RE, (m, mon, d, y) => (keep({ y: y ? Number(y) : null, m: MONTH_INDEX[mon.slice(0, 3).toLowerCase()], d: Number(d) }) ? ' ' : m));
}

/** The numbers a finding's fact states — never a date's parts, in its dates or in its text (review B2; refuter SH-8). */
export const heldNumbersOf = (f) => (f ? numberTokensOf(withoutDates(f.fact)) : []);

export const isUndated = (f) => typeof f?.source?.label === 'string' && f.source.label.endsWith(LABELS.undated);
/**
 * The dates held findings carry: their `at` — unless it is only the day an
 * undated item was read (refuter SH-7: the read day is no fact date) — their
 * `asOf`, and the dates their own text states.
 */
export function heldDatesOf(findings) {
  const out = [];
  for (const f of findings) {
    for (const v of [isUndated(f) ? null : f?.at, f?.asOf]) {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) out.push({ y: Number(v.slice(0, 4)), m: Number(v.slice(5, 7)), d: Number(v.slice(8, 10)) });
    }
    out.push(...dateMentionsOf(f?.fact));
  }
  return out;
}
/**
 * The text with every date mention that names one of the held dates taken out.
 * A sentence that dates a fact by a date the fact carries asserts nothing new;
 * any other date's numbers stay and must be held.
 */
export function withoutHeldDates(text, dates) {
  if (!dates || dates.length === 0) return String(text ?? '');
  const t = withoutDates(text, (x) => dates.some((h) => h.m === x.m && h.d === x.d && (h.y === null || x.y === null || h.y === x.y)));
  return withoutHeldYears(t, dates);
}

// ── C1: a year, a month and year, a day-first date (beta task 1.1) ──────────────
//
// One rule, shared by every caller of the number rule (replies, summaries, claims, builder lines, the confirm and the
// save): a day-first date ("3 January 2025"), a month and year ("January 2023") and a lone year ("in 2023") are excused
// when a held — Source-backed — finding carries a date in that year, and in that month and on that day where the text
// writes them. A date that is not excused keeps its numbers, which must then be held as numbers (as before). A
// quantity is never a year: "2,024 units", "$2023 million", "2024%", "2024m", and a year followed by a count word —
// when in doubt it is a quantity (ruling Q-8: "2024 deliveries", "2024 units" and "2024 stores" lose their sentence).
// The month names are capitalized ("may rise" is no date). The held side (heldDatesOf, heldNumbersOf) does not change.

const CAP_MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec';
const A_YEAR = String.raw`(?:19|20)\d{2}`;
/** The count words (ruling Q-8): a year followed by one is a quantity. Count nouns only; "2024 sales" reads as a year. */
const COUNT_WORDS = [
  'thousand', 'million', 'billion', 'trillion', 'bn', 'mn', 'tn', 'units?', 'stores?', 'shops?', 'outlets?', 'locations?',
  'branch(?:es)?', 'restaurants?', 'deliver(?:y|ies)', 'vehicles?', 'cars?', 'trucks?', 'buses', 'homes?', 'houses?',
  'apartments?', 'shares?', 'people', 'persons?', 'employees?', 'staff', 'workers?', 'jobs?', 'customers?', 'clients?',
  'members?', 'users?', 'subscribers?', 'accounts?', 'households?', 'patients?', 'students?', 'orders?', 'shipments?',
  'wafers?', 'chips?', 'devices?', 'phones?', 'handsets?', 'computers?', 'servers?', 'GPUs?', 'aircraft', 'planes?',
  'airplanes?', 'jets?', 'engines?', 'rigs?', 'wells?', 'barrels?', 'tons?', 'tonnes?', 'ounces?', 'pounds?', 'kilograms?',
  'kg', 'lbs?', 'megawatts?', 'gigawatts?', 'MW', 'GW', 'MWh', 'GWh', 'TWh', 'kWh', 'beds?', 'sites?', 'plants?',
  'factories', 'facilities', 'flights?', 'passengers?', 'visitors?', 'tickets?', 'games?', 'titles?', 'contracts?',
  'deals?', 'patents?', 'drugs?', 'doses?', 'trials?', 'loans?', 'policies', 'claims?', 'cases?', 'transactions?',
  'trades?', 'bets?', 'points?', 'bps', 'basis', 'times', 'dollars?', 'euros?', 'yen', 'yuan', 'items?', 'products?',
  'models?', 'machines?', 'robots?', 'satellites?', 'launch(?:es)?', 'miles?', 'km', 'kilometers?', 'acres?', 'square',
  'feet', 'meters?', 'hours?', 'minutes?', 'seconds?', 'days?', 'weeks?', 'months?', 'years?', 'copies', 'downloads?',
  'views?', 'streams?', 'listings?', 'properties', 'buildings?', 'rooms?', 'seats?', 'cards?', 'votes?', 'deaths?',
  'tests?', 'vaccines?', 'bottles?', 'boxes', 'pieces', 'nodes', 'cores', 'watts?', 'cycles?', 'calls?', 'messages?',
  'requests?', 'apps?', 'meals?', 'filings?', 'lawsuits?', 'layoffs?', 'hires?', 'openings?', 'positions?', 'vacancies',
  'companies', 'firms?', 'banks?', 'funds?', 'investors?', 'traders?', 'brokers?', 'startups?', 'projects?', 'mines?',
  'turbines?', 'panels?', 'batteries', 'cells?', 'chargers?', 'stations?', 'towers?',
].join('|');
/**
 * After a year: a percent, a decimal, a letter glued on, a count word — a quantity, never a year — or a dash or slash
 * and a digit (an ISO date the held dates did not cover, "2025-26", "2024/25"): left whole, so its numbers are checked.
 */
const NOT_A_YEAR_AFTER = String.raw`(?![\p{L}\p{N}%]|[.,]\d|[-/–—][\p{L}\p{N}]|\s*(?:percent|per\s*cent|pct)\b)`;
/**
 * Before a year or a day: a letter, a digit, a currency sign, a decimal or thousands mark, a number sign, or a digit
 * and a dash or slash ("11/09/2026", "2025-2026").
 */
const NOT_AFTER = String.raw`(?<![\p{L}\p{N}_.,$€£¥#])(?<!\d[-/–—])`;
const C1_RE = new RegExp([
  // a month, day and year the held dates did not cover ("November 5, 2026"): left whole, so its year is not read alone
  String.raw`\b(?<usMonth>${CAP_MONTHS})\b\.?\s+\d{1,2},?\s+${A_YEAR}${NOT_A_YEAR_AFTER}`,
  // a day-first date, its year optional: "3 January 2025", "3 Jan. 2025", "3 January"
  String.raw`${NOT_AFTER}(?<day>\d{1,2})\s+(?<dayMonth>${CAP_MONTHS})\b\.?(?:,?\s+(?<dayYear>${A_YEAR})${NOT_A_YEAR_AFTER})?`,
  // a month and a year: "January 2023", "Jan. 2023"
  String.raw`\b(?<month>${CAP_MONTHS})\b\.?,?\s+(?<monthYear>${A_YEAR})${NOT_A_YEAR_AFTER}`,
  // a lone year: "in 2023", "mid-2020", "2025's"
  String.raw`${NOT_AFTER}(?<year>${A_YEAR})${NOT_A_YEAR_AFTER}`,
].join('|'), 'gu');
const monthOf = (name) => MONTH_INDEX[name.slice(0, 3).toLowerCase()];

/** A count word, any case ("2026 Units"). */
const COUNT_WORD = new RegExp(`^(?:${COUNT_WORDS})$`, 'iu');
/** Words that never sit between a quantity and its count word ("In 2026 the stores…" is a year). */
const NOT_A_MODIFIER = new Set(['the', 'a', 'an', 'its', 'their', 'his', 'her', 'our', 'your', 'my', 'this', 'that', 'these', 'those',
  'and', 'or', 'but', 'nor', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'as', 'per', 'into', 'over', 'under', 'about',
  'was', 'were', 'is', 'are', 'be', 'been', 'had', 'has', 'have', 'will', 'would', 'could', 'should', 'may', 'might', 'it', 'they',
  'we', 'he', 'she', 'than', 'then', 'when', 'while', 'after', 'before', 'since', 'until', 'which', 'who', 'what', 'so', 'not', 'no']);
/**
 * Ruling Q-8, "when in doubt it is a quantity" (review A-1): after the year, in any case, a count word ("2026 Units"),
 * or one or two lower-case words and then one ("2026 new stores", "2026 full-time employees"), or a plural of capitals
 * ("2026 EVs"). A year with a hyphen and a letter ("a 2026-unit order") is left whole by NOT_A_YEAR_AFTER.
 */
function quantityFollows(after) {
  if (/^\s+\p{Lu}{2,}s\b/u.test(after)) return true;
  const words = (/^\s+(\S+)(?:\s+(\S+))?(?:\s+(\S+))?/u.exec(after) ?? []).slice(1).filter(Boolean)
    .map((w) => w.replace(/[.,;:!?)"'”’]+$/u, ''));
  for (const w of words) {
    if (COUNT_WORD.test(w)) return true;
    if (!/^\p{Ll}[\p{Ll}-]*$/u.test(w) || NOT_A_MODIFIER.has(w)) return false;
  }
  return false;
}
/** The text with every C1 date a held date covers taken out; any other one is left for the number check. */
function withoutHeldYears(text, dates) {
  return text.replace(C1_RE, (...args) => {
    const m = args[0];
    const g = args[args.length - 1];
    if (g.usMonth !== undefined) return m;
    if (quantityFollows(args[args.length - 2].slice(args[args.length - 3] + m.length))) return m;
    if (g.day !== undefined) {
      const x = { y: g.dayYear ? Number(g.dayYear) : null, m: monthOf(g.dayMonth), d: Number(g.day) };
      return dates.some((h) => h.m === x.m && h.d === x.d && (h.y === null || x.y === null || h.y === x.y)) ? ' ' : m;
    }
    if (g.month !== undefined) {
      const x = { y: Number(g.monthYear), m: monthOf(g.month) };
      return dates.some((h) => h.y === x.y && h.m === x.m) ? ' ' : m;
    }
    return dates.some((h) => h.y === Number(g.year)) ? ' ' : m;
  });
}
/** The first number a text states that no held finding states (the held dates excused), or undefined. */
export function strayNumberOf(text, held) {
  const nums = new Set(held.flatMap(heldNumbersOf));
  return numberTokensOf(withoutHeldDates(text, heldDatesOf(held))).find((n) => !nums.has(n));
}

// ── small normalizers ───────────────────────────────────────────────────────

// eslint-disable-next-line no-control-regex -- control characters never reach a record
const CONTROL = /[\u0000-\u001f\u007f]/g;
/** NFKC (a fullwidth ％ is a %) and no invisible format characters (a zero-width space inside a word). */
const normalizeText = (v) => String(v ?? '').normalize('NFKC').replace(/\p{Cf}/gu, '');
const clean = (v) => (typeof v === 'string' ? normalizeText(v).replace(CONTROL, ' ').replace(/\s+/g, ' ').trim() : '');
const cut = (s, max) => (s.length <= max ? s : s.slice(0, max).trimEnd());
/** A date a SOURCE gave (Exa's publishedDate, a stored instant), as an instant; null when it is not a real date. */
export function instantOf(v) {
  if (typeof v !== 'string' || !v.trim()) return null;
  const s = v.trim();
  const ms = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00.000Z` : s);
  if (!Number.isFinite(ms)) return null;
  const iso = new Date(ms).toISOString();
  return isInstant(iso) ? iso : null;
}
/**
 * A date the MODEL gave, strictly: "YYYY-MM-DD" naming a real calendar day
 * (2026-02-30 is refused, not rolled to March); anything looser — "2026",
 * "Nov 5", "11/05" — is no date (§15 S-2: the next rule applies).
 */
export function modelDayOf(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return null;
  const iso = `${v.trim()}T00:00:00.000Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? iso : null;
}

/** A retrieval source's record id (§15 S-3): the url when it fits, else its SHA-256. */
export function retrievalRecordIdOf(url) {
  return url.length <= RECORD_ID_MAX_LEN ? url : `url-sha256:${createHash('sha256').update(url).digest('hex')}`;
}

/**
 * "{host} · {title}" within the label cap; the title is what is trimmed, and " · undated" (S-2 b) is kept whole. A
 * ticker the universe does not hold in the title is masked (spec §6.4 rule 2, the STOP list — refuter SH-10).
 */
export function retrievalLabelOf({ host, title }, { undated = false, universe = gameUniverse } = {}) {
  const tail = undated ? LABELS.undated : '';
  const h = cut(clean(host) || 'source', 60);
  const t = maskStrayTickers(clean(title), universe);
  const room = SOURCE_LABEL_MAX_LEN - h.length - tail.length - ROLE_SEPARATOR.length;
  return t && room > 0 ? `${h}${ROLE_SEPARATOR}${cut(t, room)}${tail}` : `${h}${tail}`;
}

/**
 * A retrieval-backed fact's dates (§15 S-2): `at` is the model's date when it
 * is a real instant no later than the read; else the item's publishedDate; else
 * the read time itself (and the label says " · undated"). `asOf` is the
 * publishedDate when strictly before the write, else null — never the write time.
 * A publishedDate later than the read is no date at all (spec §16 FQ-2): it is
 * treated as absent for both `at` and `asOf`.
 */
export function retrievalDatesOf({ modelAt, publishedDate, readAt, writeAt }) {
  const readMs = Date.parse(readAt);
  const model = modelDayOf(modelAt);
  const given = instantOf(publishedDate);
  const published = given && Date.parse(given) <= readMs ? given : null;
  const asOf = published && Date.parse(published) < Date.parse(writeAt) ? published : null;
  if (model && Date.parse(model) <= readMs) return { at: model, asOf, undated: false };
  if (published) return { at: published, asOf, undated: false };
  return { at: readAt, asOf, undated: true };
}

// ── the frame ───────────────────────────────────────────────────────────────

/** The framing turn: three bounded texts, no forbidden pattern (the partner's own name counts as a subject), no stray ticker. */
export function validateFrame(output, { universe = gameUniverse, partnerName = null } = {}) {
  const q = cut(clean(output?.question), FRAME_QUESTION_MAX);
  const check = cut(clean(output?.check), FRAME_CHECK_MAX);
  const notEstablished = cut(clean(output?.notEstablished), FRAME_CHECK_MAX);
  if (!q || !check || !notEstablished) return { ok: false, rule: 'frame_incomplete' };
  for (const t of [q, check, notEstablished]) {
    const f = forbiddenIn(t, { partnerName });
    if (f.length) return { ok: false, rule: 'forbidden', detail: f[0] };
    const s = strayTickersOf(t, universe);
    if (s.length) return { ok: false, rule: 'stray_ticker', detail: s[0] };
  }
  return { ok: true, frame: { question: q, check, notEstablished } };
}

// ── the step ────────────────────────────────────────────────────────────────

const fail = (rule, detail = null) => ({ ok: false, rule, detail });

/**
 * Validate one step turn.
 * @param {object} output  the parsed model answer
 * @param {object} ctx
 * @param {object} ctx.record        the record as the turn saw it
 * @param {object[]} ctx.items       the retrieval items given to the model ({ index, url, title, host, publishedDate })
 * @param {string|null} ctx.readAt   when the retrieval answered (null: no retrieval this step)
 * @param {string} ctx.partnerExchangeId  the partner exchange this step writes (an inference's source)
 * @param {string} ctx.nowIso        the write time (findings are built at it)
 * @param {() => string} ctx.mintFindingId  a fresh `f_<uuid>`
 * @param {object} [ctx.universe]
 * @param {object} [ctx.method]     the turn's effective method (KB-1): the next action cites its sourceRef, and a
 *                                   `kb` method runs the three method checks; the baseline when omitted
 * @param {{ reportedPlans?: boolean, units?: boolean }|null} [ctx.forbiddenOptions]  beta task 1.2, the form path only:
 *                                   forbiddenIn's options for every text this turn's checks read; null (every other
 *                                   caller) reads as before
 * @returns {{ ok: true, findings: object[], summary: object|null, lines: object, reply: string, notes: string[] } | { ok: false, rule: string, detail: any }}
 */
export function validateStepTurn(output, ctx) {
  const { record, items = [], readAt = null, partnerExchangeId, nowIso, mintFindingId, universe = gameUniverse, names = {}, partnerName = null, method = null, forbiddenOptions = null } = ctx;
  const notes = [];
  if (!output || typeof output !== 'object') return fail('unparseable');
  const rawFindings = Array.isArray(output.findings) ? output.findings : [];
  if (rawFindings.length > STEP_FINDINGS_MAX) return fail('too_many_findings', rawFindings.length);
  const current = currentFindingsOf(record);
  const currentById = new Map(current.map((f) => [f.findingId, f]));
  const allById = new Map((Array.isArray(record?.findings) ? record.findings : []).filter((f) => f?.findingId).map((f) => [f.findingId, f]));
  /** Did the supersedes chain that ends at `f` begin with a Source-backed finding (spec §17 FQ-10)? */
  const chainBeganVerified = (f) => {
    let cur = f;
    const seen = new Set();
    while (cur?.supersedes && allById.has(cur.supersedes) && !seen.has(cur.findingId)) { seen.add(cur.findingId); cur = allById.get(cur.supersedes); }
    return cur?.status === 'verified';
  };
  const itemByIndex = new Map(items.map((it) => [it.index, it]));
  const exchangeSource = (label) => ({ recordKind: 'exchange', recordId: partnerExchangeId, label });

  // Every text the model wrote: no forbidden pattern (rule 7) — that alone fails the step.
  const forbiddenFail = (text, where) => {
    // beta task 1.2: the form path reads reported plans and whole units (forbiddenIn's options); null for every other caller
    const f = forbiddenIn(text, forbiddenOptions ? { partnerName, reportedPlans: forbiddenOptions.reportedPlans === true, units: forbiddenOptions.units === true } : { partnerName });
    return f.length ? fail('forbidden', `${where}:${f[0]}`) : null;
  };
  /**
   * Identity (rule 2, and review B1): a symbol resolves inside the universe —
   * from the candidate, or from a company name written as its ticker — and,
   * when the model names the company, the name must BE that symbol's company
   * (`names`: symbol → the company's stored name). A mismatch keeps no symbol:
   * another company's fact never supports a universe company. `sink`: where its
   * notes go (a throwaway list when only asking).
   */
  const identityOf = (candidate, companyName, factText = null, sink = notes) => {
    let symbol = resolveSymbol(candidate, universe);
    if (symbol === null && companyName) {
      // a name written as its ticker (on a research session, in capitals only — Build 3b section 5.7); then, on a
      // research session only, the one company whose core or everyday name it is (section 5.6). Both, naming two
      // different companies, is no company: never a guess.
      const asTicker = nameAsTickerOf(companyName, universe);
      const byName = typeof universe.lookupName === 'function' ? universe.lookupName(companyName) : null;
      if (asTicker !== null && byName !== null && asTicker !== byName) {
        sink.push(`identity_ambiguous:${asTicker}|${byName}`);
        return null;
      }
      symbol = asTicker ?? byName;
    }
    if (symbol === null) return null;
    // the named company must BE the symbol's (every word of the name in the stored name — refuter SH-2)
    if (companyName && !isSameCompany(companyName, { symbol, name: names[symbol] }, universe)) {
      sink.push(`identity_mismatch:${symbol}`);
      return null;
    }
    // a finding that names no company carries the symbol only when its own fact names that company (refuter SH-1); on a
    // research session a research-only company is never identified without its name in words (review L2-4)
    if (!companyName && factText !== null && ((typeof universe.needsName === 'function' && universe.needsName(symbol)) || !namesCompany(factText, { symbol, name: names[symbol] }))) {
      sink.push(`identity_unnamed:${symbol}`);
      return null;
    }
    return symbol;
  };

  // tempIds → minted ids (minted once, in order).
  const temp = new Map();
  for (const rf of rawFindings) {
    const t = typeof rf?.tempId === 'string' ? rf.tempId.trim() : '';
    if (!t || temp.has(t) || currentById.has(t)) return fail('invalid_temp_id', t || null);
    temp.set(t, mintFindingId());
  }

  // Rule 2 (beta task 1.1, A1 and A2): a ticker-shaped word no list holds costs only where it sits. The scan universe
  // excuses A2's words; rule (d) reads the company names this answer gives with no resolved symbol, and the record's own
  // unresolved names from earlier steps (ruling Q-4). `scanNamed` reads facts, company names and the reply (rule (d)'s
  // letter, with Q-4); `scanPlain` reads claims, the next action and the summary (rules (a) and (b)).
  const companies = (Array.isArray(output.companies) ? output.companies : []).slice(0, COMPANIES_MAX);
  const asking = [];
  const unresolvedNameOf = (candidate, name) => {
    if (!name) return null;
    const said = [];
    if (identityOf(candidate, name, null, said) !== null) return null;
    // review A-2: a name the candidate does not match ("Meta Platforms" written with FB), or that names two companies, is
    // no unresolved name — its words are never excused
    if (said.some((n) => /^identity_(?:mismatch|ambiguous):/.test(n))) return null;
    asking.push(...said);
    return { name, candidate: clean(candidate) };
  };
  const excusedNames = [
    ...rawFindings.map((rf) => unresolvedNameOf(rf?.symbolCandidate, clean(rf?.companyName))),
    ...companies.map((c) => unresolvedNameOf(c?.symbolCandidate, clean(c?.companyName))),
    ...recordLeadNamesOf(current),
  ].filter(Boolean);
  // each scan carries the session's universe, widened (the call-site census reads `.universe` at the call)
  const scanNamed = { universe: excusingUniverseOf(universe, { names: excusedNames }) };
  const scanPlain = { universe: excusingUniverseOf(universe) };
  const strayIn = (text, scan) => strayTickersOf(text, scan.universe).length > 0;
  // A1: a finding whose fact or company name carries one is not written; its citations fall away (an inference's
  // `from`, a company's refs, a summary's basedOn and the builder's lines lose the ref, never failing on it).
  const droppedTemp = new Set(rawFindings.filter((rf) => strayIn(clean(rf.fact), scanNamed) || strayIn(clean(rf.companyName), scanNamed)).map((rf) => rf.tempId.trim()));
  const fellAway = (ref) => typeof ref === 'string' && droppedTemp.has(ref.trim());
  // A1: a company entry whose name carries one is not read.
  const droppedCompany = new Set(companies.map((c, i) => (strayIn(clean(c?.companyName), scanNamed) ? i : null)).filter((i) => i !== null));

  /** A ref to this turn's (kept) finding or a current record finding → its id; undefined when it names neither. */
  const resolveRef = (ref) => {
    if (typeof ref !== 'string') return undefined;
    const r = ref.trim();
    if (droppedTemp.has(r)) return undefined;
    if (temp.has(r)) return temp.get(r);
    return currentById.has(r) ? r : undefined;
  };

  // Each kept finding's identity, resolved once (the roles below and the build both read it).
  const symbolByTemp = new Map(rawFindings.filter((rf) => !droppedTemp.has(rf.tempId.trim()))
    .map((rf) => [rf.tempId.trim(), identityOf(rf.symbolCandidate, clean(rf.companyName) || null, clean(rf.fact))]));

  // Roles: a relationship fact takes the role of the company that cites it AND is the same company (same resolved
  // symbol, or both unresolved) — rule 4's "{Role} · {fact}"; review B10.
  if (Array.isArray(output.companies) && output.companies.length > COMPANIES_MAX) notes.push('companies_cut');
  const roleByTemp = new Map();
  companies.forEach((c, i) => {
    if (droppedCompany.has(i)) return;
    const cSymbol = identityOf(c?.symbolCandidate, clean(c?.companyName) || null);
    for (const key of ['relationshipRef', 'openRef']) {
      const ref = typeof c?.[key] === 'string' ? c[key].trim() : null;
      if (ref && symbolByTemp.has(ref) && !roleByTemp.has(ref) && symbolByTemp.get(ref) === cSymbol) roleByTemp.set(ref, RELATIONSHIP_ROLES.includes(c.role) ? c.role : 'Other');
    }
  });

  const built = [];
  const builtById = new Map();
  const supersededHere = new Set();
  const build = (raw, findingId) => {
    try {
      const f = buildFinding(raw, { findingId, nowIso });
      built.push(f);
      builtById.set(f.findingId, f);
      return null;
    } catch (err) {
      return fail(err?.code || 'invalid_finding', findingId);
    }
  };

  for (const rf of rawFindings) {
    const tempId = rf.tempId.trim();
    const findingId = temp.get(tempId);
    let kind = rf.kind;
    if (!MODEL_FINDING_KINDS.includes(kind)) return fail('invalid_kind', kind ?? null); // rule 3
    const factText = clean(rf.fact);
    if (!factText) return fail('empty_fact', tempId);
    const tf = forbiddenFail(factText, `fact:${tempId}`);
    if (tf) return tf;
    const companyName = clean(rf.companyName) || null;
    if (companyName) {
      const cf = forbiddenFail(companyName, `company:${tempId}`);
      if (cf) return cf;
    }
    // A1: a stray word in the fact or its company name costs this finding only; it supersedes nothing (the note names
    // the model's own tempId, never the word — unless the model used the word as its tempId; notes reach only the log).
    if (droppedTemp.has(tempId)) { notes.push(`dropped:finding:${tempId}:stray_ticker`); continue; }
    const symbol = symbolByTemp.get(tempId); // rule 2: inside the universe, and the named company's own — or null
    const support = rf.support && typeof rf.support === 'object' ? rf.support : {};
    let source;
    let status;
    let statusReason;
    let at = partnerAtOf(ctx);
    let asOf = null;
    if (support.kind === 'retrieval') {
      const item = Number.isInteger(support.index) ? itemByIndex.get(support.index) : undefined;
      if (item && kind !== 'inference' && readAt && isSourceUrl(item.url) && item.url.length <= SOURCE_URL_MAX_LEN) {
        const d = retrievalDatesOf({ modelAt: rf.at, publishedDate: item.publishedDate, readAt, writeAt: nowIso });
        source = { recordKind: 'retrieval', recordId: retrievalRecordIdOf(item.url), label: retrievalLabelOf(item, { undated: d.undated, universe }), url: item.url };
        status = 'verified';
        statusReason = null;
        ({ at, asOf } = d);
      } else {
        // rule 1, the A7 rule: an uncited fact is an inference.
        kind = 'inference';
        source = exchangeSource(LABELS.inference);
        status = 'unverified';
        statusReason = 'uncited';
        notes.push(`uncited:${tempId}`);
      }
    } else if (support.kind === 'inference') {
      const from = Array.isArray(support.from) ? support.from : [];
      for (const ref of from) if (!fellAway(ref) && resolveRef(ref) === undefined) return fail('invalid_source', `${tempId}:${ref}`);
      source = exchangeSource(LABELS.inference);
      status = 'unverified';
      statusReason = 'inference';
    } else if (support.kind === 'unresolved') {
      // Any of the model's kinds may be a link that could not be checked (an inference included): it is `unavailable`.
      source = exchangeSource(LABELS.unresolved);
      status = 'unavailable';
      statusReason = UNRESOLVED_REASONS.includes(support.reason) ? support.reason : 'not_checked';
    } else {
      return fail('invalid_support', tempId);
    }
    // rule 5: a correction names a current finding, and never forks a chain. It may not retire the player's own
    // material or the story — rule 3 and rulebook §4 (1): they are the player's (review B5). A Source-backed finding is
    // superseded only by another Source-backed finding or an unavailable one (spec §16 FQ-4); and in a chain that BEGAN
    // with a Source-backed finding, the new head may only be verified or unavailable at any depth — never an
    // inference, by kind or by status (spec §17 FQ-10: verified → unavailable → inference is refused at the last link).
    let supersedes = null;
    if (rf.supersedes !== null && rf.supersedes !== undefined) {
      const s = typeof rf.supersedes === 'string' ? rf.supersedes.trim() : '';
      const target = currentById.get(s);
      if (!target) return fail('invalid_supersedes', `${tempId}:${s}`);
      if (!MODEL_FINDING_KINDS.includes(target.kind) || PROTECTED_REASONS.includes(target.statusReason)) return fail('invalid_supersedes', `${tempId}:protected`);
      const guarded = target.status === 'verified' || chainBeganVerified(target);
      if (guarded && (kind === 'inference' || (status !== 'verified' && status !== 'unavailable'))) return fail('invalid_supersedes', `${tempId}:weaker`);
      if (supersededHere.has(s)) return fail('forked_chain', s);
      supersededHere.add(s);
      supersedes = s;
    }
    // The stored fact: a relationship carries its role; a named company the fact does not name (or one with no
    // resolved symbol) is named first; a colon the server did not write never reads as a company (review B9).
    let fact = factText;
    if (kind === 'relationship' || kind === 'product') {
      if (companyName && (symbol === null || !namesCompany(fact, { symbol, name: companyName }))) fact = `${companyName}: ${fact}`;
      else if (!companyName && symbol === null) fact = fact.replace(/^([^:]{1,80}):\s/, '$1 — ');
    }
    if (kind === 'relationship') fact = `${roleByTemp.get(tempId) ?? 'Other'}${ROLE_SEPARATOR}${fact}`;
    fact = cut(fact, FINDING_FACT_MAX_LEN); // cut BEFORE buildFinding, never after (spec §5.2)
    const err = build({ kind, symbol, fact, source, at, asOf, status, statusReason, supersedes }, findingId);
    if (err) return err;
  }

  // The record as it will stand once this turn's findings land: what is current, and what each id says.
  const afterById = new Map([...current.map((f) => [f.findingId, f]), ...built.map((f) => [f.findingId, f])]);
  for (const s of supersededHere) afterById.delete(s);

  // Companies (rule 4): a claim is written only for a supported company; refs must name real findings.
  for (const [index, c] of companies.entries()) {
    const name = clean(c?.companyName);
    if (!name) continue;
    const nf = forbiddenFail(name, 'company');
    if (nf) return nf;
    // A1: a company entry whose name carries a stray word is not read.
    if (droppedCompany.has(index)) { notes.push(`dropped:company:${index}:stray_ticker`); continue; }
    // A1: a ref to a dropped finding reads as none (the company is not supported by it).
    const refOf = (ref) => (ref === null || ref === undefined || fellAway(ref) ? null : resolveRef(ref));
    const relId = refOf(c.relationshipRef);
    if (relId === undefined) return fail('invalid_source', `company:${name}:relationshipRef`);
    const openId = refOf(c.openRef);
    if (openId === undefined) return fail('invalid_source', `company:${name}:openRef`);
    if (!c.claim) continue;
    const symbol = identityOf(c.symbolCandidate, name);
    const rel = relId ? afterById.get(relId) : null;
    const supported = symbol !== null && rel && rel.kind === 'relationship' && rel.status === 'verified' && rel.symbol === symbol;
    if (!supported) { notes.push(`claim_unsupported:${name}`); continue; }
    const claimText = cut(['effect', 'relationship', 'evidence', 'uncertainty'].map((k) => clean(c.claim[k])).filter(Boolean)
      .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(' '), FINDING_FACT_MAX_LEN);
    if (!claimText) continue;
    const cf = forbiddenFail(claimText, `claim:${symbol}`);
    if (cf) return cf;
    if (strayIn(claimText, scanPlain)) { notes.push(`claim_withheld:${symbol}:stray_ticker`); continue; } // A1
    // A claim states no number its company's verified facts do not hold (spec §16 FQ-5; a downgrade, not ✗).
    if (strayNumberOf(claimText, [...afterById.values()].filter((f) => f.symbol === symbol && f.status === 'verified')) !== undefined) {
      notes.push(`claim_unsupported_number:${symbol}`);
      continue;
    }
    const prior = [...afterById.values()].filter((f) => f.kind === 'idea' && f.symbol === symbol).at(-1) ?? null;
    if (prior && supersededHere.has(prior.findingId)) return fail('forked_chain', prior.findingId);
    const priorId = prior && currentById.has(prior.findingId) ? prior.findingId : null;
    if (prior && !priorId) { notes.push(`claim_repeated:${symbol}`); continue; } // one claim per company per step
    const err = build({
      kind: 'idea', symbol, fact: claimText, source: exchangeSource(LABELS.claim), at: partnerAtOf(ctx), asOf: null,
      status: 'unverified', statusReason: 'proposed_claim', supersedes: priorId,
    }, mintFindingId());
    if (err) return err;
    if (priorId) { supersededHere.add(priorId); afterById.delete(priorId); }
    afterById.set(built.at(-1).findingId, built.at(-1));
  }

  // The next action (rule: one, aimed at the weakest link) — it replaces the current one.
  const priorNext = current.filter((f) => f.kind === 'next_action').at(-1) ?? null;
  if (priorNext && supersededHere.has(priorNext.findingId)) return fail('forked_chain', priorNext.findingId);
  let nextFact = null;
  let nextReason = 'proposed';
  if (output.nextAction && typeof output.nextAction === 'object') {
    const label = cut(clean(output.nextAction.label), NEXT_LABEL_MAX);
    const purpose = cut(clean(output.nextAction.purpose), NEXT_PURPOSE_MAX);
    if (label) {
      nextFact = purpose ? `${label} — ${purpose}` : label;
      const nf = forbiddenFail(nextFact, 'nextAction');
      if (nf) return nf;
      // A1: a next action with a stray word is not written; the turn reads as offering none.
      if (strayIn(nextFact, scanPlain)) { notes.push('next_action_withheld:stray_ticker'); nextFact = null; }
    }
  }
  // spec §16 NS-1: the server never claims the question is answered — a next action that says so is no next action
  // (refuter SH-s); the plain marker stands in its place.
  if (nextFact && CLAIMS_ANSWERED.test(nextFact)) { notes.push('next_action_claims_answered'); nextFact = null; }
  if (!nextFact && priorNext && priorNext.statusReason !== 'no_next_step') { nextFact = NO_NEXT_STEP_FACT; nextReason = 'no_next_step'; }
  let nextActionId = null;
  if (nextFact) {
    nextActionId = mintFindingId();
    const err = build({
      kind: 'next_action', symbol: null, fact: nextFact, source: { ...(method?.sourceRef ?? METHOD_SOURCE) }, at: partnerAtOf(ctx), asOf: null,
      status: 'unverified', statusReason: nextReason, supersedes: priorNext ? priorNext.findingId : null,
    }, nextActionId);
    if (err) return err;
    if (priorNext) afterById.delete(priorNext.findingId);
    afterById.set(built.at(-1).findingId, built.at(-1));
  }

  // rule 8: the record's own cap.
  const stored = Array.isArray(record?.findings) ? record.findings.length : 0;
  if (stored + built.length > FINDINGS_MAX) return fail('findings_full', stored + built.length);

  // The summary (rule 6): 1–25 current findings; every number it states is in one of them that is Source-backed
  // (spec §16 FQ-5: an inference, the player's words or a drop claim never backs a number), a mention of such a fact's
  // own date excused (review B2). A summary whose number no verified cited finding holds is WITHHELD, not a failed
  // step: the answer keeps its last revision and the step's findings still land. Its other faults still fail the turn.
  let summary = null;
  let summaryText = '';
  if (output.summary && typeof output.summary === 'object') {
    const text = clean(output.summary.text);
    summaryText = text;
    if (!text) return fail('invalid_summary');
    if (text.length > SUMMARY_TEXT_MAX_LEN) return fail('summary_too_long', text.length);
    const tf = forbiddenFail(text, 'summary');
    if (tf) return tf;
    const refs = Array.isArray(output.summary.basedOn) ? output.summary.basedOn : [];
    const basedOn = [];
    let fell = 0;
    for (const ref of refs) {
      if (fellAway(ref)) { fell += 1; continue; } // A1: a dropped finding's citation falls away
      const id = resolveRef(ref);
      if (id === undefined) return fail('invalid_source', `summary:${ref}`);
      if (!afterById.has(id)) return fail('invalid_based_on', `superseded:${id}`);
      if (!basedOn.includes(id)) basedOn.push(id);
    }
    if (basedOn.length > BASED_ON_MAX || (basedOn.length === 0 && fell === 0)) return fail('invalid_based_on', basedOn.length);
    const held = basedOn.map((id) => afterById.get(id)).filter((f) => f.status === 'verified');
    const missing = basedOn.length === 0 ? undefined : sentencesOf(text).map((sentence) => strayNumberOf(sentence, held)).find((n) => n !== undefined);
    // A1: withheld, not failed. These notes are not `summary_withheld:` ones: the route reads that prefix as "a figure in
    // it had no source" and the player would be shown it (review C-1).
    if (basedOn.length === 0) notes.push('dropped:summary:no_source'); // every finding it rested on was dropped
    else if (strayIn(text, scanPlain)) notes.push('dropped:summary:stray_ticker');
    else if (missing !== undefined) notes.push(`summary_withheld:unsupported_number:${missing}`);
    else summary = { text, basedOn };
  }

  // The lines: refs to findings that will be current; anything else is dropped.
  const lineOf = (ref) => {
    const id = ref === null || ref === undefined ? null : resolveRef(ref);
    return id && afterById.has(id) ? id : null;
  };
  const lines = {
    support: lineOf(output.lines?.support),
    complication: lineOf(output.lines?.complication),
    missing: lineOf(output.lines?.missing),
  };

  let reply = cut(clean(output.reply), REPLY_MAX);
  const replyText = reply; // as the model wrote it, before any replacement (the KB checks read this)
  if (reply) {
    const rf = forbiddenFail(reply, 'reply');
    if (rf) return rf;
    // spec §17 FQ-15: the reply gets the summary's number check, against the Source-backed facts on the record as this
    // turn leaves it; A1: and the stray-word check. A sentence that fails either is removed — whole, by change 2's units
    // (C2) — and the rest stands. Only when none is left is the reply replaced by the plain line. The step's findings
    // still land; the step does not fail.
    const recordFacts = [...afterById.values()].filter((f) => f.status === 'verified');
    let first = null;
    const kept = removalUnitsOf(reply).filter((unit) => {
      if (strayIn(unit, scanNamed)) {
        notes.push('reply_sentence_removed:stray_ticker');
        first ??= 'stray_ticker';
        return false;
      }
      const n = sentencesOf(unit).map((sentence) => strayNumberOf(sentence, recordFacts)).find((x) => x !== undefined);
      if (n === undefined) return true;
      notes.push(`reply_sentence_removed:unsupported_number:${n}`);
      first ??= `unsupported_number:${n}`;
      return false;
    });
    if (kept.length === 0) {
      // the whole reply failed: as before, one note for the replacement (the removals are not noted twice)
      for (let i = notes.length - 1; i >= 0; i -= 1) if (notes[i].startsWith('reply_sentence_removed:')) notes.splice(i, 1);
      notes.push(`reply_replaced:${first}`);
      reply = replacedReplyOf(built.length, summary !== null);
    } else if (first !== null) {
      reply = kept.join(' ');
    }
  }
  // A1: a step whose every finding was dropped, and that landed nothing else (no summary, no claim), is still a step
  // that ran, and says so with the plain line. `replyKept` is the reply before that line: the builder decides by what
  // its own step landed (a pick resting on earlier findings can).
  const replyKept = reply;
  const allDropped = rawFindings.length > 0 && droppedTemp.size === rawFindings.length;
  if (allDropped && summary === null && !built.some((f) => f.kind === 'idea') && !notes.some((n) => n.startsWith('reply_replaced:'))) {
    notes.push('reply_replaced:all_findings_dropped');
    reply = replacedReplyOf(built.length, false);
  }
  // KB-1: the KB method's three checks, after every B1 rule — on a `kb` turn only (Rule 4).
  const kb = kbTurnFailOf({ method, findings: built, nextActionId, current: [...afterById.values()], summaryText, replyText, partnerName });
  if (kb) return kb;
  // A1: the builder maps its refs through these, never by position — a dropped finding leaves a gap.
  const tempIds = Object.fromEntries([...temp].filter(([t]) => !droppedTemp.has(t)));
  // excusedNames: rule (d)'s names, so the builder's lines read the same wider scan (ruling Q-7).
  return { ok: true, findings: built, summary, lines, reply, notes, tempIds, droppedTempIds: [...droppedTemp], excusedNames, replyKept };
}

// ── the KB method's three checks (Amendment A §A4.6; KB-1) ─────────────────────
//
// They run ONLY on a turn whose effective method's source is `kb`: a baseline
// turn is validated by B1's rules exactly as before. Each fails the step, as
// rule 7 does — nothing is appended, the failure is recorded, a typed refusal
// (`invalid_<rule>`). In order:
//   method_as_source        a finding other than the step's one next action
//                           whose source is `kb` (a structural guard: the
//                           validator writes no other today)
//   method_example_as_fact  the method's own register (method.js markers, for
//                           its exact bytes; a method with none runs no check):
//                           a bracketed group of its source ids, or one right
//                           after "per", "see", "under" or "from", in the reply,
//                           the summary or any fact; and a sentence naming the
//                           worked example's name with its date in a
//                           non-retrieval finding's fact, the summary or the
//                           reply — unless the record (as this step leaves it)
//                           holds a current retrieval-backed finding naming both
//   service_promise         the reply, the summary or any fact naming Practice
//                           Field, Film Room or the idea book, or saying the
//                           agent, I, we, the partner (by name too) or this/the/
//                           your idea will (or is going to) test, trial, track,
//                           monitor or adopt
// The texts are read as the model wrote them (the summary even when withheld,
// the reply before any replacement), after Unicode normalization.

/** The text — and the partner's name — as the three checks read it: NFKC, no invisible format characters, curly apostrophes straight. */
const readable = (v) => straightApostrophes(normalizeText(v));

/** An id of the register as a token: not glued to a letter or a digit on either side. */
const idAlternation = (ids) => `(?<![A-Za-z0-9])(?:${[...ids].sort((a, b) => b.length - a.length).map(escapeRe).join('|')})(?![A-Za-z0-9])`;
/** Between two ids of one group: a comma, a semicolon, a slash, an ampersand, a dash or hyphen (a range), "and", "or", "to". */
const ID_SEPARATOR = String.raw`\s*(?:,\s*(?:and|or)\b|[,;/&–—-]|\b(?:and|or|to)\b)\s*`;
/**
 * The citation forms: a bracketed group of one or more ids ("(M1)", "[C1, I4]", "(I1/I2)", "(M1, V1, and T2)",
 * "(T1–T6)"); an id right after per/see/under/from.
 */
function citationResOf(ids) {
  const id = idAlternation(ids);
  return [
    new RegExp(String.raw`[(\[]\s*${id}(?:${ID_SEPARATOR}${id})*\s*[)\]]`),
    new RegExp(String.raw`\b(?:[Pp]er|[Ss]ee|[Uu]nder|[Ff]rom)\s+${id}`),
  ];
}
/** A period that ends an abbreviation, not a sentence: a single letter ("U.S."), a month, "vs.", "Inc.", "p.m."… */
const ABBREVIATION_END = /(?:^|[\s(])(?:[A-Za-z]|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|vs|Inc|Corp|Co|Ltd|Bros|approx|est|etc|Mr|Mrs|Ms|Dr|St|No|Jr|Sr|U\.S|U\.K|a\.m|p\.m|e\.g|i\.e)\.$/i;
/** Sentences for the worked-example check: a sentence ends at . ! ? before a capital, a digit or a quote — never at an abbreviation. */
function exampleSentencesOf(text) {
  const s = String(text ?? '');
  const out = [];
  let start = 0;
  for (const m of s.matchAll(/[.!?]+(?=\s+[A-Z0-9"'“(\[])/g)) {
    const end = m.index + m[0].length;
    if (m[0] === '.' && ABBREVIATION_END.test(s.slice(start, end))) continue;
    out.push(s.slice(start, end));
    start = end;
  }
  out.push(s.slice(start));
  return out.map((x) => x.trim()).filter(Boolean);
}
function exampleResOf(example) {
  const words = (s) => escapeRe(s).replace(/\s+/g, String.raw`\s+`);
  return {
    name: new RegExp(`(?<![A-Za-z0-9])(?:${example.names.map(words).join('|')})(?![A-Za-z0-9])`),
    // the day not followed by a digit, a percent or a hyphenated word ("October 30%", "an October 30-day window")
    date: new RegExp(String.raw`(?<![A-Za-z0-9])(?:${example.dates.map(words).join('|')})(?![\d%]|-[A-Za-z])`, 'i'),
    alias: Array.isArray(example.aliases) && example.aliases.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${example.aliases.map(words).join('|')})(?![\\p{L}\\p{N}])`, 'iu') : null,
    day: dateMentionsOf(example.dates[0])[0] ?? null,
  };
}
const isOnDay = (iso, day) => typeof iso === 'string' && day !== null && Number(iso.slice(5, 7)) === day.m && Number(iso.slice(8, 10)) === day.d;
/**
 * A current retrieval-backed finding that names the example: its name (in the fact — the company's own name counts,
 * "Nvidia" — or its symbol) and its date (in the fact, or its own date — never the read day of an undated item).
 */
const namesExample = (f, re, example) => f?.source?.recordKind === 'retrieval'
  && (re.name.test(f.fact) || (re.alias !== null && re.alias.test(f.fact)) || example.names.includes(f.symbol))
  && (re.date.test(f.fact) || (!isUndated(f) && isOnDay(f.at, re.day)) || isOnDay(f.asOf, re.day));
const statesExample = (text, re) => exampleSentencesOf(readable(text)).some((s) => re.name.test(s) && re.date.test(s));

/** The app's services by name, as the letter names them (any case). */
const SERVICE_NAMES = /\bpractice\s+field\b|\bfilm\s+room\b|\bidea\s+book\b/i;
/** "I" as a numeral ("Phase I", "Phase-I", "Fund I") is no one. */
const NOT_A_NUMERAL = String.raw`(?<!\b(?:Phase|Subphase|Series|Class|Tier|Type|Part|Stage|Level|Grade|Title|Chapter|Section|Article|Schedule|Form|Item|Exhibit|Volume|War|Fund|Basel|Train|Mark|Unit|Tranche|Gen|Generation|Block|Lot|Round|Wave|Cohort|Track|Line|Plant|Reactor|Group|Team|Division|Model)[\s-])(?<!-)`;
/** The subjects: the agent and the partner (B1's words, spec §17 FQ-9), we, I, or this/the/your idea. */
const PROMISE_SUBJECTS = String.raw`\b(?:${PARTNER_WORDS}|we|(?:this|the|your)\s+idea)|${NOT_A_NUMERAL}\bI`;
/**
 * will / 'll / is going to; then units that only fill ("be", "closely", "continue to", "keep on", ", of course,") —
 * whole units, so "be on track" or "be on trial" is no promise — and an adverb is never a verb in -ply ("supply",
 * "apply"); then the verb.
 */
const PROMISE_FILLER = String.raw`(?:also|then|now|just|first|soon|still|both|all|be|being|been|and|of\s+course|go\s+on\s+to`
  + String.raw`|continu(?:e|ing)(?:\s+to)?|keep(?:ing)?(?:\s+on)?|start(?:ing)?(?:\s+to)?|begin(?:ning)?(?:\s+to)?`
  + String.raw`|(?!(?:ap|sup|com|re|im|multi)ply\b|rely\b|July\b)\w+ly)`;
const PROMISE_REST = String.raw`(?:\s+will|'ll|\s+(?:is|are|am)\s+going\s+to|'(?:s|re|m)\s+going\s+to)`
  + String.raw`(?:,?\s+${PROMISE_FILLER},?){0,6}`
  + String.raw`\s+(?:test|trial|track|monitor|adopt)(?:s|ed|ing|led|ling)?\b`;
const PROMISE = new RegExp(`(?:${PROMISE_SUBJECTS})${PROMISE_REST}`, 'i');
/**
 * The promise for a partner with a name: the name, read like the text, is one more subject — matched as a whole word,
 * in place, never swapped into the sentence (so a partner named "Will", "Test" or "Track" cannot swallow the words the
 * promise needs — review CHK-1, CHK-2).
 */
function promiseReOf(partnerName) {
  const n = typeof partnerName === 'string' ? readable(partnerName).trim() : '';
  if (n.length < 2) return PROMISE;
  return new RegExp(`(?:${PROMISE_SUBJECTS}|(?<![\\p{L}\\p{N}_])${escapeRe(n)}(?![\\p{L}\\p{N}_]))${PROMISE_REST}`, 'iu');
}
/** Exported for the thesis builder (thesisSchema.js), which drops a proposal line that makes such a promise (B3). */
export function promisesService(text, partnerName) {
  const t = readable(text);
  if (SERVICE_NAMES.test(t)) return true;
  const re = promiseReOf(partnerName);
  return sentencesOf(t).some((s) => re.test(s));
}

/**
 * The KB method's three checks on one validated step turn (KB-1): null when the
 * turn passes them — or when its method is not `kb` — else the failure.
 * @param {object} p
 * @param {object|null} p.method        the turn's effective method
 * @param {object[]} p.findings         the findings the step built
 * @param {string|null} p.nextActionId  the step's own next action (its one `kb` finding)
 * @param {object[]} p.current          the record's current findings as the step leaves it
 * @param {string} p.summaryText        the summary as written (withheld or not)
 * @param {string} p.replyText          the reply as written (before any replacement)
 * @param {string|null} [p.partnerName]
 */
export function kbTurnFailOf({ method, findings = [], nextActionId = null, current = [], summaryText = '', replyText = '', partnerName = null }) {
  if (method?.source !== 'kb') return null;
  for (const f of findings) if (f?.source?.recordKind === 'kb' && f.findingId !== nextActionId) return fail('method_as_source', f.findingId);
  const texts = [['reply', replyText], ['summary', summaryText], ...findings.map((f) => [`fact:${f.findingId}`, f.fact])];
  const markers = methodMarkersFor(method);
  if (markers) {
    const cites = citationResOf(markers.citations);
    for (const [where, text] of texts) if (cites.some((re) => re.test(readable(text)))) return fail('method_example_as_fact', `${where}:citation`);
    const re = exampleResOf(markers.example);
    if (!current.some((f) => namesExample(f, re, markers.example))) {
      const unbacked = [['reply', replyText], ['summary', summaryText], ...findings.filter((f) => f.source?.recordKind !== 'retrieval').map((f) => [`fact:${f.findingId}`, f.fact])];
      for (const [where, text] of unbacked) if (statesExample(text, re)) return fail('method_example_as_fact', `${where}:example`);
    }
  }
  for (const [where, text] of texts) if (promisesService(text, partnerName)) return fail('service_promise', where);
  return null;
}

/**
 * The reply in place of one that stated an unsupported number (spec §17 FQ-15): "This step added {n} findings. The
 * answer was not updated." ("finding" for one). When the step DID revise the answer, the second sentence says so —
 * the server never writes a sentence that is false.
 */
export function replacedReplyOf(n, answerUpdated = false) {
  return `This step added ${n} ${n === 1 ? 'finding' : 'findings'}. ${answerUpdated ? 'The answer was updated.' : 'The answer was not updated.'}`;
}

/** The partner exchange's time: when the turn's findings were said (S-2: inferences and the next action take it). */
function partnerAtOf(ctx) {
  return ctx.partnerAt ?? ctx.nowIso;
}

/** A fresh finding id. */
export const findingIdOf = (uuid) => `${FINDING_ID_PREFIX}${uuid}`;
