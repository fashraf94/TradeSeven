// src/constants/sharedResearch.js
//
// Shared Research "Work an idea" — THE VOCABULARY, one source for the server
// (api/_utils/sharedResearch/*) and B2's sheet (spec of record
// docs/specs/20261109_SHARED_RESEARCH_B1_B2_BUILD_SPEC_V1_2.md §6.1, §7.3, §8,
// §15). The server writes what this file names and the sheet reads the same
// words, so a label and its record can never drift (BUILD_RULES §9).
//
// IMPORTS NOTHING, on purpose: it is Node-clean for the api/ importers under the
// BUILD_RULES §4 import rule (their test imports are the dependency-surface
// guard), and the §2.3 import-boundary scan (archetypeRegistry.test.js) walks it.
// Values restated from other modules (the horizon windows) are pinned equal to
// their sources by sharedResearch.test.js.

/**
 * What an entry's itemRef may name (spec §6.3): a FantasyTimes story, the caller's own SignalDrop, or an Explore story
 * (B6a X-2). A session field; a story's kind is also the source its opening finding cites.
 */
export const ENTRY_ITEM_RECORD_KINDS = Object.freeze(['fantasyTimesStories', 'signalDrops', 'exploreStories']);
/** An Explore story (B6a X-2): its record kind and its collection, one name. */
export const EXPLORE_RECORD_KIND = 'exploreStories';
/** The kinds an `item` entry may name: a story, of either kind. A SignalDrop is the `signaldrop` entry's. */
export const STORY_RECORD_KINDS = Object.freeze(['fantasyTimesStories', EXPLORE_RECORD_KIND]);
/** How an investigation started. */
export const ENTRY_KINDS = Object.freeze(['item', 'observation', 'signaldrop']);

/**
 * One question per FantasyTimes reporter beat (spec §8, R3), keyed by the
 * story's `reporterBeat` exactly as the reporters write it
 * (api/_utils/fantasyTimesPrompts.js REPORTER_PROFILES). Copy for the founder's
 * eye; the player edits it, and the stored question is whatever they confirmed.
 */
export const BEAT_QUESTIONS = Object.freeze({
  'Market Pulse': 'What changed in the market this story describes, and which businesses does it reach?',
  'Stock Spotlight': 'What business development, if any, is behind this move, and who else does it touch?',
  'Economics Desk': 'Which businesses does this economic development reach, and through what?',
  'Earnings Analyst': "What changed in this company's business, and does it reach its suppliers, customers or competitors?",
  'Sector Strategist': 'Which companies earn from the development this story describes, and how directly?',
});
/** Any other beat (Thematic & Industry Research included). */
export const DEFAULT_BEAT_QUESTION = 'What changed here, who does it reach, and which company earns from it?';
/** The question for a story's beat; the default for an unknown or missing beat. */
export const questionForBeat = (beat) => (typeof beat === 'string' && Object.hasOwn(BEAT_QUESTIONS, beat) ? BEAT_QUESTIONS[beat] : DEFAULT_BEAT_QUESTION);

/** The four step intents (spec §4.3). */
export const STEP_INTENTS = Object.freeze(['next', 'examine', 'refresh', 'direction']);
/** How the player ends an investigation (spec §4.5). */
export const CLOSE_REASONS = Object.freeze(['concluded', 'abandoned']);

// ── budgets (spec D-1, §6.12) ────────────────────────────────────────────────
/** Steps per investigation. */
export const STEP_BUDGET = 10;
/** New investigations per player per ET day (counted at `open`). */
export const PER_DAY = 3;
/** Framings per player per ET day (counted when the model call is made). */
export const FRAMINGS_PER_DAY = 10;
/**
 * A player's step CALLS per ET day — the spec's "30 Sonnet steps a day" (§6.12 control 3: 3 investigations × 10
 * steps), counted when the model call is made, so failed steps count too and saved-up investigations cannot exceed it.
 */
export const STEP_CALLS_PER_DAY = PER_DAY * STEP_BUDGET;
/** The app's step CALLS per ET day, as a multiple of its persisted-step ceiling (failed steps are calls too). */
export const GLOBAL_STEP_CALLS_FACTOR = 2;
/** The whole app's research steps per ET day; SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY overrides it at call time. */
export const GLOBAL_STEPS_PER_DAY_DEFAULT = 150;
/** The whole app's framings per ET day. */
export const GLOBAL_FRAMINGS_PER_DAY_DEFAULT = 300;
/** A summary older than this many ET calendar days shows "{age} old · Refresh" (routine 8). */
export const AGE_DAYS = 2;

// ── horizons (spec F9, routine 9, §7.3) ─────────────────────────────────────
/** The three horizons the picker offers (the Practice Field's three); never intraday, never unspecified. */
export const ADOPTABLE_HORIZONS = Object.freeze(['swing', 'positional', 'longterm']);
/** Each offered horizon's window in trading sessions — HORIZON_WINDOW_SESSIONS restated (pinned equal by test). */
export const HORIZON_SESSIONS = Object.freeze({ swing: 10, positional: 30, longterm: 60 });
export const HORIZON_LABELS = Object.freeze({
  swing: 'swing · about 10 sessions',
  positional: 'positional · about 30 sessions',
  longterm: 'longterm · about 60 sessions',
});
export const HORIZON_HELPER = "How long you expect the business effect to take. Separate from any game's length.";

// ── companies (spec §6.7) ───────────────────────────────────────────────────
/** A relationship fact is written "{Role} · {fact}" with Role from this closed list; companiesOf reads the prefix. */
export const RELATIONSHIP_ROLES = Object.freeze(['Product owner', 'Supplier', 'Customer', 'Partner', 'Competitor', 'Other']);
/** The separator between a relationship's role and its fact. */
export const ROLE_SEPARATOR = ' · ';
/** The typed words an unresolved link carries (spec §5.2). */
export const UNRESOLVED_REASONS = Object.freeze(['not_checked', 'not_disclosed', 'identity_unresolved', 'single_source']);
/** Game eligibility, from code (spec F12, §6.7). */
export const ELIGIBILITY_LABELS = Object.freeze({
  eligible: "In the game's universe",
  outside: "Outside the game's universe · research still valid",
  // Research universe Build 3b (section 5.8): a research-only company, on a research session; never eligible
  research: 'Research only · not in the game',
  unresolved: "Symbol · not in the app's records",
});

// ── what the screen calls each finding (spec §7.3) ──────────────────────────
/** By status. */
export const STATUS_LABELS = Object.freeze({ verified: 'Source-backed', unverified: 'Inferred', unavailable: 'Unresolved' });
/** By the typed statusReason the server writes; a reason not listed reads STATUS_REASON_FALLBACK. */
export const STATUS_REASON_LABELS = Object.freeze({
  reporter_content: 'From FantasyTimes',
  player_words: 'Your observation',
  player_drop: 'Your drop',
  from_drop: 'From your drop',
  inference: 'Inferred',
  uncited: 'Inferred · no source cited',
  proposed: 'Proposed next step',
  proposed_claim: 'Proposed claim',
  no_next_step: 'No next step proposed',
  not_checked: 'Not yet checked',
  not_disclosed: 'Not disclosed',
  identity_unresolved: "Symbol · not in the app's records",
  single_source: 'Single source',
});
export const STATUS_REASON_FALLBACK = 'Unresolved';
/** A label for a finding from (kind, status, statusReason) — the rule of spec §7.3, here so both sides read one table. */
export function findingLabelOf({ kind, status, statusReason } = {}) {
  if (status === 'verified') return STATUS_LABELS.verified;
  if (kind === 'observation') return statusReason === 'player_drop' ? STATUS_REASON_LABELS.player_drop : STATUS_REASON_LABELS.player_words;
  if (kind === 'coverage' && statusReason === 'reporter_content') return STATUS_REASON_LABELS.reporter_content;
  if (kind === 'inference' && statusReason === 'from_drop') return STATUS_REASON_LABELS.from_drop;
  if (status === 'unavailable') {
    const reason = Object.hasOwn(STATUS_REASON_LABELS, statusReason ?? '') ? STATUS_REASON_LABELS[statusReason] : STATUS_REASON_FALLBACK;
    return `${STATUS_LABELS.unavailable} · ${reason}`;
  }
  return STATUS_LABELS.unverified;
}

// ── the thesis builder (Amendment B, docs/specs/20261116_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_B_THESIS_BUILDER.md) ──
// One vocabulary for the server (api/_utils/sharedResearch/thesis.js, thesisSchema.js) and B4's work view.

/** A session's shape (§B2): stamped `builder` at `open` when the builder mode is on; no stamp reads as `ledger` (§B10 S-B2). */
export const SESSION_SHAPES = Object.freeze(['ledger', 'builder']);
/** The builder's one step intent (§B4.2); the ledger's four stay STEP_INTENTS. */
export const BUILD_INTENT = 'build';
/**
 * What a builder step works toward (§B4.2): the server offers them from the card; the model never invents one.
 * `find_against` (Amendment C N-7) is offered only while the five questions' switch is on.
 */
export const BUILD_GOALS = Object.freeze(['verify_source', 'map_segments', 'find_names', 'build_why', 'strengthen', 'pick', 'direction', 'find_against']);
/** The card's six parts, in the sentence's order (§B3). */
export const THESIS_PARTS = Object.freeze(['theme', 'segment', 'names', 'why', 'wrongIf', 'timeFrame']);
/** A part's state as the card shows it (§B3). `suggested` and `stale` are derived on every read, as `ready` is. */
export const PART_STATES = Object.freeze(['unset', 'suggested', 'set', 'stale']);
/** Who set a part (§B3): the player's words, the player's choice, or the partner's suggestion the player confirmed. */
export const SET_BY = Object.freeze(['player_wrote', 'player_chose', 'partner_suggested_confirmed']);
/** The free action's operations (§B4.3). */
export const CARD_OPS = Object.freeze(['confirm', 'set', 'clear']);
/** The parts a pick may be for: Atlas's pick on a free choice, or the `pick` goal's answer (§B4.2, DR-2). */
export const PICK_PARTS = Object.freeze(['segment', 'names', 'wrongIf', 'timeFrame']);
/** What a change clears (§B3): changing the segment clears the names and the why; changing the names clears the why (and the price lines). */
export const THESIS_DEPENDENTS = Object.freeze({ segment: Object.freeze(['names', 'why']), names: Object.freeze(['why']) });
/** Why the names part stopped (§B4.5): no listed company has a sourced connection. */
export const NAMES_BLOCKED = Object.freeze(['no_listed_company']);
/** The card's limits (§B3, §B4.2; §B10 S-B3). */
export const THEME_MAX = 80;
export const THESIS_LIMITS = Object.freeze({
  theme: THEME_MAX, segmentLabel: 60, segmentLine: 120, segmentsMin: 2, segmentsMax: 5, namesMin: 1, namesMax: 4,
  shared: 160, reason: 200, reasonsPerName: 3, against: 240, wrongIf: 200, wrongIfOption: 160, wrongIfOptions: 3,
  pickReason: 140, pickReasons: 3, reply: 600,
});

// ── the five questions (Amendment C, docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md §C2) ──
// The frame's vocabulary, one source for the server (api/_utils/sharedResearch/questions.js) and B7b's screen. The ids
// and their order are the server's; the words of each question are the screen's. A different set of questions reuses
// the frame by supplying its own list (questions.js questionsOf).

/** The five questions, in order (§C0): is it real · who earns from it · why would it pay off · what could break it · how and when will we know. */
export const THESIS_QUESTIONS = Object.freeze(['real', 'who', 'why', 'breaks', 'know']);
/** A question's state (§C2). */
export const QUESTION_STATES = Object.freeze(['open', 'partly', 'answered']);
/** The question each goal works on (§C2); `strengthen` and `pick` work on their part's question; `direction` on none. */
export const GOAL_QUESTION = Object.freeze({
  verify_source: 'real', map_segments: 'who', find_names: 'who', build_why: 'why', find_against: 'breaks', direction: null,
});
/** The question each card part belongs to (§C2): the theme belongs to `real` but never moves its state. */
export const PART_QUESTION = Object.freeze({ theme: 'real', segment: 'who', names: 'who', why: 'why', wrongIf: 'breaks', timeFrame: 'know' });
/**
 * What may still be missing from each question (§C2), the closed list. `reason_for` carries the names it is missing for.
 * Amendment C C7 R-4 added `segment_stale` (the names hold under a stale chosen segment) and `confirm_why` (a complete
 * why proposal waits for the player's confirm).
 */
export const QUESTION_MISSING = Object.freeze({
  real: Object.freeze(['not_checked', 'no_source_found']),
  who: Object.freeze(['segment_or_names', 'names', 'no_listed_company', 'segment_stale']),
  why: Object.freeze(['reasons', 'reason_for', 'confirm_why']),
  breaks: Object.freeze(['point_against', 'wrong_if']),
  know: Object.freeze(['time_frame']),
});
/**
 * What a step can land on the card (Amendment C N-13, K-10), the closed list its report names: a theme suggestion, a
 * segment map, a why proposal (complete, or incomplete: a name has no Source-backed reason), a point against, wrong-if
 * options, a time-frame suggestion, and a pick (with its part).
 */
export const STEP_LANDED = Object.freeze([
  'theme_suggestion', 'segment_map', 'why_proposal', 'why_proposal_incomplete', 'point_against', 'wrong_if_options', 'time_frame_suggestion', 'pick',
]);
/** The investigation's question (N-11): the player's own edit, at most this many characters. */
export const INVESTIGATION_QUESTION_MAX = 140;
/** Who wrote the investigation's question (N-11): the partner's one proposal, or the player's edit. */
export const INVESTIGATION_QUESTION_BY = Object.freeze(['partner_proposed', 'player_wrote']);

// ── the research form, slice A (beta task 1.2) ─────────────────────────────────────────────────────────────────────
//
// Every setting the form's server path reads, in one place (prompt §2.1: "the two interval settings read from one
// place"). Code computes every date and count from these; the model never writes a date.

/** The stored form's schema id (prompt §2.3). */
export const FORM_SCHEMA_ID = 'research-form/v1';
/** The session shape a form session is stamped with at open (ruling R3). The stamp never changes. */
export const FORM_SHAPE = 'form';
/** A form step's intent, on its running step and its exchange (the builder's is BUILD_INTENT). */
export const FORM_INTENT = 'form';
/** At most six steps for one idea (prompt §1 rule 8): a form session's step budget. */
export const FORM_STEP_MAX = 6;
/** Pass 1 uses at most two of them: find the sellers, then confirm a link (rule 8). */
export const FORM_PASS1_STEPS_MAX = 2;
/** At most three searches for one idea; the retry step never searches (ruling R1). */
export const FORM_SEARCHES_MAX = 3;
/** A form step's model answer is capped at this many output tokens (ruling R2); a reply cut off at it fails its step. */
export const FORM_STEP_OUTPUT_TOKENS = 2000;
/**
 * What a form step asks for, sized to fit that cap: at most this many new findings a step, each at most this many
 * characters, and at most this many context names from the model. At 10 findings of 400 characters a find answer could
 * reach about 2,100 tokens; at these it stays near 1,300 (beta task 1.2, the run stop's note).
 */
export const FORM_STEP_FINDINGS_MAX = 6;
export const FORM_FINDING_FACT_CHARS = 250;
export const FORM_MODEL_CONTEXT_MAX = 5;
/** Pass 1 offers at most this many candidates (prompt §2.1). */
export const FORM_CANDIDATES_MAX = 3;
/** Only these roles can be a candidate (prompt §2.1); every other role is stored as context, with its reason. */
export const FORM_CANDIDATE_ROLES = Object.freeze(['Product owner', 'Supplier']);
/** Peers: two or three stocks on the session's list (prompt §2.1). */
export const FORM_PEERS_MIN = 2;
export const FORM_PEERS_MAX = 3;
export const FORM_PEER_RELATIONS = Object.freeze(['supplier', 'customer', 'competitor']);
/** How a wrong-if is checked (prompt §2.1). */
export const FORM_WRONG_IF_CHECKS = Object.freeze(['price', 'date', 'figure', 'news']);
/**
 * A `price` wrong-if is a move from the close on the form's date, by one of these percents (ruling R6: a short list
 * kept in code, never a free number; code stores the close, its date and the level). A PLACEHOLDER until Astra's
 * numbers.
 */
export const FORM_PRICE_MOVE_PERCENTS = Object.freeze([10, 15, 20, 25]);
export const FORM_PRICE_DIRECTIONS = Object.freeze(['falls', 'rises']);
/** The first check comes within this many market sessions (the founder's ruling of 9 Dec). */
export const FORM_FIRST_CHECK_SESSIONS = 5;
/** The regular review interval for an idea that is only followed. Stored on the form; nothing is scheduled with it. */
export const FORM_REVIEW_SESSIONS = 10;
/** Earnings dates of the stock and its peers within this many sessions are stored on the form, for the later monitor. */
export const FORM_EARNINGS_LOOKAHEAD_SESSIONS = 15;
/** A premise whose source is older than this many days is `stale` (code computes it from the finding's own date). */
export const FORM_PREMISE_STALE_DAYS = 365;
/**
 * What the player's sentence claims (the repair round, the founder's answer to Q5): an `event` is one thing that
 * happened at a point in time (a deal, an announcement, a filing, a resignation, one day's move) and keeps the 365 days
 * above; a `condition` is ongoing or repeated (a trend, a shortage, spending that continues, deals signed over time): a
 * dated source of any age shows it, and with none it stands as the player's own observation, which does not stop the form.
 */
export const FORM_PREMISE_CLAIMS = Object.freeze(['event', 'condition']);
/**
 * The closed list of words that make the claim an event whatever the model reads (code only tightens): each a whole word
 * in any case, "this week" as two words. A word is never added from a case's answer.
 */
export const FORM_EVENT_WORDS = Object.freeze(['just', 'today', 'yesterday', 'announced', 'filed', 'this week']);
/** A failed step uses no step, but a form ends incomplete after this many of them (the founder's answer to Q1). */
export const FORM_FAILED_STEPS_MAX = 2;
/**
 * Does a complete form need its peers? Not yet: the complete state does not read the peers field, which keeps its own
 * items, state and reason. The peer map's first version (task 1.4) joins the map's peers to a final form (which can
 * change those three) and keeps this false, as its build prompt says; turning it on is a later ruling.
 */
export const FORM_COMPLETE_NEEDS_PEERS = false;
/**
 * The prompt words a form ran under, stored on it: 1 for the first sitting's words, 2 for the repair round's, 3 for the
 * second repair round's (a candidate marks whether it gains, a name's unit is written as its listed parent, a condition
 * is stale only on a source from the last year). None = 1.
 */
export const FORM_WORDS_VERSION = 3;

// ── beta task 1.5: a typed direction as a way in ───────────────────────────────────────────────────────────────────
//
// A sentence form's first request is the read step: one model call with no search reads the sentence, and code decides
// the route, only ever tightening (in doubt, an idea). An idea's form then runs main's find, link, fill and retry with
// their words unchanged (FORM_WORDS_VERSION stays 3); the read and the area step carry their own versions.

/** The routes code decides for a sentence after its read step. */
export const FORM_ROUTES = Object.freeze(['idea', 'direction', 'one_company', 'none']);
/** The three kinds of a `none` reading, each with its own fixed line (formWords.js FORM_NONE_LINES). */
export const FORM_NONE_KINDS = Object.freeze(['market_view', 'too_loose', 'not_research']);
/**
 * Why code turned the model's reading into an idea: the read failed or its answer was not one code reads; the sentence
 * holds an event word or a figure with a unit; a direction or none names a listed company; a one_company reading did not
 * find exactly one listed company, or found another; a direction's area words did not pass the honesty checks.
 */
export const FORM_ROUTE_OVERRIDES = Object.freeze([
  'read_failed', 'unrecognised', 'event_word', 'figure', 'names_company', 'company_count', 'company_mismatch', 'area_words',
]);
/**
 * The read step's prompt words, and the area step's: each its own version, apart from FORM_WORDS_VERSION.
 * The area step's words are version 2 since 24 Dec 2026 (the plan's ruling: it asks for the area's companies, the ones
 * whose own business the area names, no longer for who sells into the area). A stored form and a recorded fixture keep
 * the version they were written under.
 */
export const FORM_READ_WORDS_VERSION = 1;
export const FORM_AREA_WORDS_VERSION = 2;
/** The read step's own limits (the plan's ruling on Q2): its own request, one call with no search. */
export const FORM_READ_MODEL_MS = 10_000;
export const FORM_READ_OUTPUT_TOKENS = 300;
/** A direction's area, in the model's few plain words: at most this many characters, or the sentence is an idea. */
export const FORM_AREA_WORDS_MAX = 80;
/** The form's field states, and its overall states (complete only when all five fields are filled and the match holds). */
export const FORM_FIELD_STATES = Object.freeze(['filled', 'not_verified']);
export const FORM_STATES = Object.freeze(['running', 'complete', 'incomplete']);
export const FORM_FIELDS = Object.freeze(['question', 'fact', 'wrongIf', 'peers', 'nextCheck']);
/**
 * Plans from a direction (the rulings of 22 Dec 2026, answer 7): the research form's own day. A player starts two a day,
 * by a run or by the older form's open; one more is let in when an earlier run that day ended with no finished plan (the
 * give-back, worked out from the day's runs, never stored); and a day holds 42 step calls on the form's path. The older
 * investigation flow keeps PER_DAY and STEP_CALLS_PER_DAY.
 */
export const FORM_PER_DAY = 2;
export const FORM_GIVE_BACK_MAX = 1;
export const FORM_STEP_CALLS_PER_DAY = 42;
