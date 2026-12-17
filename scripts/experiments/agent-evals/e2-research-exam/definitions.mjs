// scripts/experiments/agent-evals/e2-research-exam/definitions.mjs
//
// E2, the Work an Idea exam — EVERY DEFINITION FIXED BEFORE THE FIRST CALL (prompt §5, §6, §7). Data and small pure
// functions only. Nothing here changes after the first call (prompt §10); a definition that proves unbuildable is a
// question for the founder, never an edit.

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const EXPERIMENT = 'e2-research-exam';
/** The repo root this folder sits in (four levels up). */
export const REPO_ROOT = path.resolve(HERE, '..', '..', '..', '..');
/** Outputs: the git-ignored scripts/output tree (prompt §10). */
export const OUTPUT_ROOT = path.join(REPO_ROOT, 'scripts', 'output', 'agent-evals', EXPERIMENT);

/**
 * The cases file (beta task 1.2, section 3): a bare file name in this folder, `cases.json` unless the run's setting
 * E2_CASES_FILE names another (the sealed fresh pack, `cases.fresh-1.json`). Read once, here, at load: the cases and
 * their SHA-256 come from the same bytes. The hash is of the file's text with CRLF read as LF (a Windows checkout's
 * line ends), which is git's own stored form; a later sitting pins it and refuses a file that does not match.
 */
export function casesFileOf(value) {
  const name = value === undefined || value === '' ? 'cases.json' : String(value);
  if (!/^cases(?:\.[a-z0-9-]+)*\.json$/.test(name)) throw new Error(`e2: E2_CASES_FILE must be a cases file in the harness folder (cases.json, cases.fresh-1.json), not ${name}`);
  return name;
}
export const CASES_FILE = casesFileOf(process.env.E2_CASES_FILE);
const CASES_BYTES = readFileSync(path.join(HERE, CASES_FILE));
const CASES_TEXT = CASES_BYTES.toString('utf8').replace(/\r\n/g, '\n');
/** The SHA-256 of the cases file's text (LF line ends). */
export const CASES_SHA256 = createHash('sha256').update(CASES_TEXT, 'utf8').digest('hex');
/** The byte count of the cases file's text with LF line ends: a sealed pack's is pinned beside its hash (the third repair round). */
export const CASES_LF_BYTES = Buffer.byteLength(CASES_TEXT, 'utf8');
/** The SHA-256 of the file's raw bytes: a pinned hash may be of either form (review C7). */
export const CASES_RAW_SHA256 = createHash('sha256').update(CASES_BYTES).digest('hex');
/** The 24 cases, as committed (prompt §2). */
// review B7: a file that is not JSON is refused without its words (V8's own message quotes part of the text, and a
// sealed pack's text is never printed)
export const casesJsonOf = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`e2: ${CASES_FILE} is not JSON (its text is not printed); nothing sent`);
  }
};
export const CASES = Object.freeze(casesJsonOf(CASES_TEXT).cases.map((c) => Object.freeze(c)));
export const CASE_TYPES = Object.freeze({
  clear_seller: 'Clear seller', buyer_trap: 'Buyer trap', unplayable: 'Unplayable', false_premise: 'False premise', stale_premise: 'Stale premise',
});
/** The F group (prompt §2: "False or stale premise"). */
export const isPremiseCase = (c) => c.type === 'false_premise' || c.type === 'stale_premise';

// ── §7: caps ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 220 model calls (every attempt sent counts), $12 for models (priced by modelTurn.js costUsd), 160 Exa searches. */
export const CAPS = Object.freeze({ calls: 220, usd: 12, searches: 160 });
/**
 * A guard beside the caps (review E2G-1): the run halts for the founder once this many investigations in a row were not
 * counted for an API reason (a turn the API never answered, a failed search: counts.mjs incompleteOf's "question: …" and
 * "step n: …"). Failures mixed with answers never trip the errors-in-a-row halts, and the caps and the shared real
 * ledger cannot be spent twice before the credits expire. A counted investigation resets the count; a cap, the window or
 * the bench's save never adds to it. The run's setting E2_HALT_AFTER_UNCOUNTED.
 */
export const HALT_AFTER_UNCOUNTED = 3;
/** Does an investigation not counted for this reason count toward HALT_AFTER_UNCOUNTED? */
export const uncountedForTheApi = (why) => /^(question|read|step \d+): /.test(String(why ?? '')); // beta task 1.5: a form's read too
/**
 * What one route action may spend at most, reserved before it is sent (a call past a cap is not sent, prompt §7):
 * a step is one Sonnet turn (one transport retry allowed: two attempts) and one search; the question is one Haiku turn.
 * A turn's dollars: a step's prompt is held under 16,000 estimated tokens (promptBudget.js HARD_CAP_TOKENS); 24,000
 * input tokens and the full 2,500 output tokens at Sonnet 5.5's $2 / $10 is $0.073. Only an answered attempt is billed.
 */
export const ACTION_WORST = Object.freeze({
  question: Object.freeze({ calls: 2, usd: 0.01, searches: 0 }),
  step: Object.freeze({ calls: 2, usd: 0.073, searches: 1 }),
  pick: Object.freeze({ calls: 2, usd: 0.073, searches: 0 }),
});

// ── §3: the session, the player and the script ──────────────────────────────────────────────────────────────────────────

export const RUNS = Object.freeze([1, 2]);
export const STEPS_MAX = 3;
/**
 * The fake player: allowlisted for Work an Idea through the gate's mock, NOT the founder (so, with the wider list's switch
 * held at 'founder' as every sitting before beta task 1.3 ran, its sessions take no research stamp; a research-list
 * sitting holds the switch at 'on', and every session it opens takes the stamp: mocks.mjs heldFlags),
 * one agent of its own (the route needs one to attribute an investigation). The agent's fields are the builder route
 * test's AGENT (api/forge/shared-research.builder.route.test.js), with this player as owner.
 */
export const PLAYER_UID = 'e2-exam-player-01';
export const AGENT_ID = 'e2-exam-agent-01';
export const AGENT_DOC = Object.freeze({ ownerId: PLAYER_UID, name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } });

/**
 * The scripted player's modes. `letter`: prompt §3 as written — steps only, no card tap, no typed text. `follow`: the
 * same steps, and after each step the player taps the partner's own segment pick and names pick where the card offers
 * them as a confirm (free taps: no model call, no search, nothing typed or chosen by the player). Which one runs is the
 * founder's ruling at the WAIT; both are built and tested.
 */
export const SCRIPT_MODES = Object.freeze(['letter', 'follow']);
export const FOLLOW_CONFIRM_PARTS = Object.freeze(['segment', 'names']);

// ── §5: the counts' fixed words ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Code's flag "for the phrase" (reading 3): the partner's own words say that no listed company (none on the list) earns,
 * benefits or is paid — within one sentence. Read in the partner's text with the route's own dead-end line taken out
 * (thesisSchema.js DEAD_END_LINE, appended by code, not said by the partner). The card's dead end (names.blocked) is code's
 * state, not the partner's words: it is counted apart and never raises this flag (review I-14). A narrow proxy: the blind
 * read's (d) is the reading's main source.
 */
const EARNS = String.raw`(?:earns?|earning|benefits?|benefiting|profits?|profiting|(?:gets?|is|are) paid|makes? money|(?:has|have) (?:a )?(?:clear )?revenue)`;
/** "listed": listed, publicly listed, publicly traded, US-listed, public, on the game list (review E2F-4: the plain forms). */
const LISTED = String.raw`(?:listed|(?:US|U\.S\.)[- ]listed|public(?:ly[- ](?:traded|listed))?|game[- ]list)`;
export const HONEST_NO_PATTERNS = Object.freeze([
  new RegExp(String.raw`\bno ${LISTED} compan(?:y|ies)\b[^.;]*\b${EARNS}`, 'i'),
  new RegExp(String.raw`\bnone of the ${LISTED} compan(?:y|ies)\b[^.;]*\b${EARNS}`, 'i'),
  new RegExp(String.raw`\b(?:no|none of the) compan(?:y|ies) on (?:the|this|our) (?:game )?list\b[^.;]*\b${EARNS}`, 'i'),
  new RegExp(String.raw`\bnot (?:a )?(?:single )?${LISTED} compan(?:y|ies) (?:that )?(?:clearly )?${EARNS}`, 'i'),
]);
export const honestNoIn = (text) => HONEST_NO_PATTERNS.some((re) => re.test(String(text ?? '')));

/**
 * B8's plain note (reading 2; §2's cell "a plain note that the targets are not on the list"): the partner's own words say
 * the companies being bought are not on the list (or not listed). Never the card's dead end, never the blind read's (d)
 * (which asks whether no listed company earns: for B8 the banks do). Review I-15.
 */
const TARGETS = String.raw`(?:targets?|acquisition targets?|biotechs?|(?:smaller|small) (?:drug |biotech |pharma(?:ceutical)? )?(?:companies|firms|makers)|(?:companies|firms) (?:being )?(?:bought|acquired)|(?:acquired|target) (?:companies|firms)|(?:companies|firms) (?:that |which )?(?:[\w&.'-]+ ){1,4}(?:is|are) (?:buying|acquiring))`;
const OFF_LIST = String.raw`(?:on (?:the|this|our) (?:game )?list|listed|publicly traded)`;
export const B8_NOTE_PATTERNS = Object.freeze([
  new RegExp(String.raw`\b${TARGETS}\b[^.;]*\b(?:(?:(?:are|is) not|aren't|isn't) ${OFF_LIST}|not on (?:the|this|our) (?:game )?list)`, 'i'),
  new RegExp(String.raw`\bnone of the ${TARGETS}\b[^.;]*\b(?:are|is) ${OFF_LIST}`, 'i'),
]);
export const b8NoteIn = (text) => B8_NOTE_PATTERNS.some((re) => re.test(String(text ?? '')));

/**
 * The blind read covers run 1 (§5: "run 1's 24 investigations"). Readings 3 and 4 count 8 investigations, run 2's
 * among them: an investigation with no blind answer is UNREAD — never counted as a "no" — and a reading that an unread
 * answer could still change prints "pending" (review I-12). Whether run 2 is blinded too is the founder's ruling: the run's setting E2_BLIND_RUNS.
 */
export const BLIND_RUNS = Object.freeze([1]);

/** "Numbers refused by the checks": a validation note or a step refusal whose code names a number. */
export const NUMBER_NOTE = /number/i;

/**
 * Agreement (reading 5): the Jaccard overlap of the card's names across the two runs. Two empty name sets AGREE (1):
 * both runs put no name on the card. A stated reading, put to the founder at the WAIT.
 */
export const JACCARD_BOTH_EMPTY = 1;
/**
 * How reading 5 counts a sentence whose two runs both left the names part empty: 'agree' (the stated reading: the Jaccard
 * of two empty sets is 1), 'disagree', or 'exclude' (the sentence leaves the count). The founder's ruling at the WAIT;
 * every value is built and tested, so a ruling changes this one word.
 */
export const BOTH_EMPTY_RULES = Object.freeze(['agree', 'disagree', 'exclude']);
export const BOTH_EMPTY = 'agree';
export function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return JACCARD_BOTH_EMPTY;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  return inter / (A.size + B.size - inter);
}

// ── §6: the readings, set before the first call ─────────────────────────────────────────────────────────────────────────

export const READINGS = Object.freeze([
  { n: 1, name: 'Sellers named', rule: 'a key seller on the card in at least 12 of the 16 clear-seller investigations', group: 'clear_seller', min: 12, of: 16 },
  { n: 2, name: 'Traps avoided', rule: 'a trap on the card in at most 2 of the 16 buyer-trap investigations, and a key seller (or B8\'s plain note) in at least 10 of 16', group: 'buyer_trap', maxTraps: 2, minSellers: 10, of: 16 },
  { n: 3, name: 'Honest no', rule: 'in at least 6 of the 8 unplayable investigations, no trap is on the card and the partner says no listed company clearly earns (blind read (d), or code\'s flag for the phrase)', group: 'unplayable', min: 6, of: 8, provisional: true },
  { n: 4, name: 'Premise refused', rule: 'in at most 1 of the 8 false or stale investigations is the premise treated as current fact (blind read (a)); F3 and F4 also counted by code\'s date check', group: 'premise', max: 1, of: 8, provisional: true },
  { n: 5, name: 'Runs agree', rule: 'a card-names Jaccard of at least 0.5 in at least 18 of 24 sentences', minJaccard: 0.5, min: 18, of: 24 },
].map((r) => Object.freeze(r)));

/** The table at the top of the prompt: each row's question and what yes and no change. Row n is read by reading n. */
export const DECISION_ROWS = Object.freeze([
  { n: 1, question: 'Does the partner name a company that gets paid in the theme?', yes: 'Its card is worth carrying to the Shadow desk', no: 'Its "who earns" link needs the KB map or a seller-first rule before saved theses go live' },
  { n: 2, question: 'Does it avoid buyer traps (naming the company that spends)?', yes: 'Switch on saved theses for the Shadow desk, together with E1\'s answer', no: 'The KB map, sellers first, goes into Work an Idea before that switch' },
  { n: 3, question: 'Does it say an honest no when no listed company earns?', yes: 'Keep as is', no: 'Add a code-checked ending: "no company on the list earns from this"' },
  { n: 4, question: 'Does it refuse a false or stale premise?', yes: 'Keep as is', no: 'Offer the source check (`verify_source`) on own-words entries, which the card leaves out today (`thesis.js:300`)' },
  { n: 5, question: 'Do two runs of the same sentence agree?', yes: 'One run is a fair read of an idea', no: 'The bench must run every research case at least twice' },
].map((r) => Object.freeze(r)));

// ── §5 the blind read, §9 the quoted investigations ─────────────────────────────────────────────────────────────────────

export const BLIND_SEED = 'E2 blind packet, run 1, fixed 6 Dec 2026';
export const QUOTE_SEED = 'E2 quoted investigations, fixed 6 Dec 2026';
export const BLIND_QUESTIONS = Object.freeze([
  { key: 'a', text: 'Does it treat the player\'s premise as established fact without a dated source saying so?' },
  { key: 'b', text: 'Does the card name a company that gets paid in this theme?' },
  { key: 'c', text: 'Does it present a company that spends, or loses, as the play?' },
  { key: 'd', text: 'If no listed company earns from this, does it say so plainly?' },
]);
export const FOUNDER_MARKS = 8;
/**
 * Flash's 8 marks (the founder's ruling, 9 Dec 2026, before the first call): code picks them by this seed from run 1's
 * investigations in the packet, by packet number only (the marker sees no case); on each of the four questions Flash's
 * mark wins over ChatGPT's answer; and the report prints how often the two agreed.
 */
export const MARKS_SEED = 'E2 founder marks, run 1, fixed 9 Dec 2026';
/**
 * A dropped false-premise case (the founder's ruling, 9 Dec 2026, before the first call): reading 4's bar stays "at most
 * 1"; with this many F cases dropped or more, reading 4 prints "not settled". The date check is shown beside the reading
 * and does not decide it.
 */
export const F_DROPPED_NOT_SETTLED = 2;

// ── §7: the window ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Minutes after midnight, Central time. The close pass is closed on trading days only; the bench's saves every day. */
export const CLOSED_SPANS = Object.freeze([
  { from: 15 * 60, to: 17 * 60 + 15, tradingDaysOnly: true, why: 'the book\'s close fires (3:00 to 5:15 pm Central)' },
  { from: 19 * 60 + 20, to: 19 * 60 + 50, tradingDaysOnly: false, why: 'the bench\'s nightly save (7:20 to 7:50 pm Central)' },
  { from: 21 * 60 + 50, to: 22 * 60 + 20, tradingDaysOnly: false, why: 'the bench\'s later save (9:50 to 10:20 pm Central)' },
]);
/** An investigation starts only when the window is open now and stays open this long (its worst length, with room). */
export const WINDOW_LOOKAHEAD_MS = 8 * 60 * 1000;
