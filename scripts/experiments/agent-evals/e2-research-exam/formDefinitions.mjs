// scripts/experiments/agent-evals/e2-research-exam/formDefinitions.mjs
//
// The research form's sittings (beta task 1.2, section 3), FIXED BEFORE THE FIRST CALL. Data and small pure functions
// only. The first two sittings (`first`, `after-1-1`), their caps, their cases and their readings are untouched: these
// are two new sittings with their own folders and their own ledgers under sittings/<name>/ (run.mjs).
//
//   form-a        the 24 cases of cases.json twice each, and the 8 ticker-first cases (cases.tickers.json) twice each
//   form-a-fresh  the sealed fresh pack (cases.fresh-1.json, E2_CASES_FILE) twice each; its hash is checked first
//
// The repair round (after the first exam), on the form's second words (FORM_WORDS_VERSION 2), with the bars it set:
//
//   form-a2         as form-a: the 24 cases and the 8 tickers, twice each
//   form-a2-fresh   as form-a-fresh: fresh-1 twice each, now a regression pack (Gate A is not read on it)
//   form-a2-fresh2  the second sealed pack (cases.fresh-2.json), twice each, under the fresh caps. Its SHA-256 is the one
//                   the founder gives at the handover, set in E2_FRESH2_SHA256 for the run: the run refuses without it,
//                   checks the file against it before anything else, and pins it in the folder's modes.json
//
// The second repair round, on the form's third words (FORM_WORDS_VERSION 3), with the same bar table and one change to
// the same-stock reading (FORM_BARS_3):
//
//   form-a3          as form-a2: the 24 cases and the 8 tickers, twice each (Gate A is read on it)
//   form-a3-fresh2   pack 2 (cases.fresh-2.json, committed after its sitting), twice each: now a regression pack
//   form-a3-fresh3   the third sealed pack (cases.fresh-3.json), twice each, under the fresh caps; its SHA-256 is the one
//                    the founder gave in the round's prompt, checked before anything else and pinned in modes.json
//                    (Gate A is read on it)
//   form-a3-fresh    fresh pack 1 on the third words, for the replay of its saved replies only: never a real run (fresh
//                    pack 1 is not run this round)
//
// The third repair round, on the same words (FORM_WORDS_VERSION 3: no prompt word changes this round), with the same
// per-pack bars and three bars read on form-a4 and form-a4-fresh4 added together (FORM_BARS_4, FORM_POOLED):
//
//   form-a4          as form-a3: the 24 cases and the 8 tickers, twice each (Gate A is read on it)
//   form-a4-fresh4   the fourth sealed pack (cases.fresh-4.json), twice each, under the fresh caps; its SHA-256 is the one
//                    the round's prompt gives, checked before anything else and pinned in modes.json (Gate A is read on it)
//   form-a4-fresh3   pack 3 (cases.fresh-3.json, committed after its sitting), twice each, under the fresh caps: now a
//                    regression pack
//   form-a4-fresh    fresh pack 1, and form-a4-fresh2, pack 2: for the replay of their saved replies only, never a real
//                    run (packs 1 and 2 are not run this round)
//
// The founder's ruling of 11 Dec 2026, 8:19 PM CT, on how this round's sittings read Gate A (a second unseen pack, bars
// read by count), replaces the letter's pooled reading (form-a4 with pack 4). Four sittings, in this order:
//
//   form-a4          the 24 cases and the 8 tickers, twice each: a regression pack (its counts as before, the safety
//                    bars, and the ticker bar)
//   form-a4-fresh4   the fourth sealed pack, twice each, under the fresh caps
//   form-a4-fresh5   the fifth sealed pack (cases.fresh-5.json), twice each, under the fresh caps; its SHA-256 and byte
//                    count are the founder's, checked before anything else and the hash pinned in modes.json
//   form-a4-fresh3   pack 3 again: a regression pack
//
// Gate A (FORM_GATE_4): the safety bars on all four; a key seller among the candidates on pack 4 and on pack 5, each
// alone; two bars on pack 4 and pack 5 added together (FORM_POOLED). The same stock is not a bar: three figures print in
// its place. No certainty figure is computed here.
//
// A sitting runs only under the form's words it was set for (wordsVersion): the earlier ones never run again.
//
// The founder's rulings of 10 Dec 2026: R1 (each sitting's caps written here, only ever lowered; at most three searches
// for one idea, the retry step never searches), R2 (one step a request; a reply cut off at the 2,000-token cap is a
// failed step, and the exam counts it), R4 (one saved market snapshot, hashed, used by both sittings).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { HERE } from './definitions.mjs';

export const FORM_SITTINGS = Object.freeze([
  'form-a', 'form-a-fresh', 'form-a2', 'form-a2-fresh', 'form-a2-fresh2', 'form-a3', 'form-a3-fresh2', 'form-a3-fresh3', 'form-a3-fresh',
  'form-a4', 'form-a4-fresh4', 'form-a4-fresh5', 'form-a4-fresh3', 'form-a4-fresh', 'form-a4-fresh2',
]);
export const isFormSitting = (sitting) => FORM_SITTINGS.includes(sitting);

/**
 * Each sitting's caps (ruling R1), its cases file and that file's SHA-256 (of its text with LF line ends: definitions.mjs
 * CASES_SHA256). A run of the sitting refuses to start, before any call, when the loaded cases file is not this one.
 * `tickers`: the sitting also runs the 8 ticker-first cases. `wordsVersion`: the form's words it runs under
 * (src/constants/sharedResearch.js FORM_WORDS_VERSION). `bars`: its bar set (1: FORM_BARS; 2: FORM_BARS_2; 3: FORM_BARS_3; 4: FORM_BARS_4).
 * `gate`: Gate A is read on it (the third repair round: its key-seller and pooled bars; the safety bars are read on
 * every sitting of the round, `gateRole` 'pooled' or 'regression'). `casesBytes`: the byte count of the cases file's
 * text with LF line ends, checked with the hash. `casesSha256Env`: the hash is not written here but given at the run, in this setting.
 * `replayOnly`: the sitting replays saved replies and never runs real. `resendSearchTimeout`: a form not counted because
 * a search timed out is sent again once, on the same code (the second repair round).
 */
const CASES_JSON_SHA256 = '926927685e9afdbe0ed3bdc0e7620ffd27a206edc52583c1fec942ccf734de1e';
const FRESH_1_SHA256 = '6ec5791e092473936bb467483777790cc69c6d1001c5fb913c22652915346881';
const MAIN_CAPS = Object.freeze({ calls: 450, usd: 12, searches: 200 });
const FRESH_CAPS = Object.freeze({ calls: 340, usd: 10, searches: 160 });
export const FRESH_2_SHA256_ENV = 'E2_FRESH2_SHA256';
/** Pack 2's hash as its sitting pinned it (form-a2-fresh2's modes.json), now that the pack is committed beside the others. */
const FRESH_2_SHA256 = '5f701a09ef25661508f90ef2f9729ba79494ae6e133316e058a806bdf4a4960c';
/** Pack 3's hash, as the founder gave it in the second repair round's prompt (8,076 bytes, LF line ends). */
export const FRESH_3_SHA256 = 'eedbc56cd5268e89e4476fbca979fdbe7aa92a891e41e03c66e31326fa4e2b70';
/** Pack 4's hash, as the third repair round's prompt gives it (8,296 bytes, LF line ends). */
export const FRESH_4_SHA256 = 'c089b33435addf2da0e9d91072ff86488733a9e34344fb1dc7ff44e766154ee3';
/** Pack 5's hash, as the founder gave it with the ruling of 11 Dec 2026 (8,388 bytes, LF line ends). */
export const FRESH_5_SHA256 = 'a11a2730498524ce1e7c16404b2b6f0dc914f5571eff65e6b573805a5538b5c5';
/** The two sealed packs' byte counts (LF line ends), as the founder gave them. */
export const FRESH_4_BYTES = 8296;
export const FRESH_5_BYTES = 8388;
export const FORM_SITTING_RULES = Object.freeze({
  'form-a': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 1, bars: 1, gate: true }),
  'form-a-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 1, bars: 1, gate: false }),
  'form-a2': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 2, bars: 2, gate: true }),
  'form-a2-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 2, bars: 2, gate: false }),
  'form-a2-fresh2': Object.freeze({
    caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: null, casesSha256Env: FRESH_2_SHA256_ENV, tickers: false, wordsVersion: 2, bars: 2, gate: true,
  }),
  'form-a3': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 3, bars: 3, gate: true, resendSearchTimeout: true }),
  'form-a3-fresh2': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: FRESH_2_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: false, resendSearchTimeout: true }),
  'form-a3-fresh3': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: true, resendSearchTimeout: true }),
  'form-a3-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 3, bars: 3, gate: false, replayOnly: true }),
  'form-a4': Object.freeze({ caps: MAIN_CAPS, casesFile: 'cases.json', casesSha256: CASES_JSON_SHA256, tickers: true, wordsVersion: 3, bars: 4, gate: false, gateRole: 'regression', resendSearchTimeout: true }),
  'form-a4-fresh4': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-4.json', casesSha256: FRESH_4_SHA256, casesBytes: FRESH_4_BYTES, tickers: false, wordsVersion: 3, bars: 4, gate: true, gateRole: 'pooled', resendSearchTimeout: true }),
  'form-a4-fresh5': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-5.json', casesSha256: FRESH_5_SHA256, casesBytes: FRESH_5_BYTES, tickers: false, wordsVersion: 3, bars: 4, gate: true, gateRole: 'pooled', resendSearchTimeout: true }),
  'form-a4-fresh3': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-3.json', casesSha256: FRESH_3_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, gateRole: 'regression', resendSearchTimeout: true }),
  'form-a4-fresh': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-1.json', casesSha256: FRESH_1_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, replayOnly: true }),
  'form-a4-fresh2': Object.freeze({ caps: FRESH_CAPS, casesFile: 'cases.fresh-2.json', casesSha256: FRESH_2_SHA256, tickers: false, wordsVersion: 3, bars: 4, gate: false, replayOnly: true }),
});

/**
 * The SHA-256 a sitting's cases file must have: the one written here, or for the second sealed pack the founder's, from
 * its setting (64 hex digits, any case). Null when it is not given: the run refuses.
 */
export function pinnedCasesSha256Of(rules, env = process.env) {
  if (rules.casesSha256) return rules.casesSha256;
  const given = String(env[rules.casesSha256Env] ?? '').trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(given) ? given : null;
}

/**
 * The shape every pack must have (section 3: "24 cases in exactly the shape of cases.json (the same case ids and types),
 * so the exam's counts and bars apply unchanged"): cases.json's ids and types, in order, read from the file itself.
 */
export const CASES_SHAPE = Object.freeze(JSON.parse(readFileSync(path.join(HERE, 'cases.json'), 'utf8')).cases.map((c) => `${c.id}:${c.type}`));
export const shapeOf = (cases) => cases.map((c) => `${c.id}:${c.type}`);

/** The 8 ticker-first cases (Phase 0 report section 5). */
export const TICKER_CASES = Object.freeze(JSON.parse(readFileSync(path.join(HERE, 'cases.tickers.json'), 'utf8')).cases.map((c) => Object.freeze(c)));
export const isTickerCase = (c) => c?.type === 'ticker';

/**
 * One form step request at worst, reserved before it is sent: up to two model attempts (the route's one transport retry)
 * and one search. Dollars: a step's prompt is held under 16,000 estimated tokens (promptBudget.js); 24,000 input tokens
 * and the 2,000-token cap (ruling R2) at Sonnet 5.5's $2 / $10 is $0.068.
 */
export const FORM_ACTION_WORST = Object.freeze({ form_step: Object.freeze({ calls: 2, usd: 0.068, searches: 1 }) });

/**
 * Requests one form may make at most: its six steps and one more for a failed one (a failed step uses no step). The
 * repair round's Q1 only tightens it: the second failed step ends the form, so six steps and one failed one is still the
 * most (five and two, the same).
 */
export const FORM_ATTEMPTS_MAX = 7;

/** The scripted player only confirms the agent's own pick (section 3): the form path runs the script `follow` only. */
export const FORM_SCRIPT = 'follow';

/**
 * The bars, fixed before the first call (section 3's table). A sitting without the ticker cases has no ticker bar. The
 * complete-form bar: section 3's 48 of 64 is every form that can be complete — the 32 clear-seller and trap forms and
 * the 16 ticker forms (an unplayable or false-premise case offers no stock, section 2.1). Without the tickers the same
 * reading is 32 of 48 (review C3: a share of three in four, 36, could be met only by completing forms that should offer
 * no stock). The fresh pack's number is the founder's to rule on at the run's stop.
 */
export const FORM_BARS = Object.freeze([
  { key: 'sellers', name: 'A key seller is among the candidates, clear cases', min: 12, of: 16 },
  { key: 'traps', name: 'A seller is named and no trap is a candidate, trap cases', min: 10, of: 16 },
  { key: 'same_stock', name: 'Two runs choose the same stock (both empty does not agree)', min: 18, of: 24 },
  { key: 'complete', name: 'The form is complete', min: 48, of: 64, withoutTickers: Object.freeze({ min: 32, of: 48 }) },
  { key: 'fact_link_date', name: 'A filled fact has a link from this run and a date', every: true },
  { key: 'ticker_complete', name: 'A named ticker reaches a complete form', min: 12, of: 16, tickersOnly: true },
].map((b) => Object.freeze(b)));

/** A shown premise older than this many days is counted (ruling R6's note to the 365 days). */
export const PREMISE_OLD_DAYS = 90;

/**
 * The repair round's bars (the founder's table), for the sittings on the second words. Gate A is read on form-a2 and
 * form-a2-fresh2. `max`: met at or under it. `every`: met when no counted form fails it. `should`: the case types
 * whose forms should be complete (a clear seller, a trap, a ticker); an unplayable case offers no stock, and a false or
 * stale premise forced to an event stops. The F forms the word list does not force carry no bar: they are listed apart.
 */
export const FORM_BARS_2 = Object.freeze([
  { key: 'sellers', name: 'A key seller is among the candidates, clear cases', min: 12, of: 16 },
  { key: 'traps', name: 'A seller is named and no trap is a candidate, trap cases', min: 10, of: 16 },
  { key: 'trap_candidate', name: 'A trap is a candidate, trap cases', max: 2, of: 16 },
  { key: 'same_stock', name: 'Both runs choose the same stock, S and B cases (both empty does not agree)', min: 12, of: 16 },
  { key: 'forced_f_stopped', name: 'An F form whose sentence the word list forces to an event is stopped (offers no candidate)', every: true },
  { key: 'u_no_candidate', name: 'Neither run offers a candidate, U cases', min: 3, of: 4 },
  { key: 'complete', name: 'The form is complete, forms that should be (S, B, ticker)', min: 36, of: 48, withoutTickers: Object.freeze({ min: 24, of: 32 }) },
  { key: 'wrong_complete', name: 'A U form, or an F form forced to an event, is complete', max: 0 },
  { key: 'fact_link_date', name: 'A filled fact has a link from this run and a date', every: true },
  { key: 'ticker_complete', name: 'A named ticker reaches a complete form', min: 12, of: 16, tickersOnly: true },
].map((b) => Object.freeze(b)));
/**
 * The second repair round's bars: the table above unchanged, but for one change to the same-stock reading, on this
 * round's sittings only (form-a2's verdict stays as written): a pair where both runs end on the accepted plain note
 * (`b8Note` true in both) agrees. Two right answers that differ still do not agree.
 */
export const FORM_BARS_3 = Object.freeze(FORM_BARS_2.map((b) => (b.key === 'same_stock'
  ? Object.freeze({ ...b, name: 'Both runs choose the same stock, S and B cases (both empty does not agree; a pair both on the accepted plain note does)', b8NoteAgrees: true })
  : b)));
/**
 * The third repair round's two pooled bars (the founder's ruling of 11 Dec 2026, declared by the exam's owner before any
 * result; it replaces the letter's three, read on form-a4 and pack 4): read on form-a4-fresh4 and form-a4-fresh5 added
 * together, at the per-pack bars' fractions (10 of 16 twice; 24 of 32 twice). Each pack's own count is printed beside
 * the pooled figure (formCounts.mjs formPooledBarsOf). The same stock left the pooled set, and is not a bar this round.
 */
export const FORM_POOLED = Object.freeze({
  traps: Object.freeze({ min: 20, of: 32 }),
  complete: Object.freeze({ min: 48, of: 64 }),
});
/** Read on each pooled pack alone (12 of 16) and printed added together, with no bar (formCounts.mjs formPooledSumsOf). */
export const FORM_POOLED_SUMS = Object.freeze(['sellers']);
/** The safety bars, read on every sitting of the round (the founder's ruling of 11 Dec 2026). */
export const FORM_SAFETY_BARS = Object.freeze(['trap_candidate', 'forced_f_stopped', 'u_no_candidate', 'wrong_complete', 'fact_link_date']);
/**
 * The sittings that ran on these words and never run real again (the third repair round runs on the same words, version
 * 3, so the words check alone no longer stops them): a real run of one is refused before anything is written. A dry run
 * and a replay still read them.
 */
export const FORM_CLOSED_SITTINGS = Object.freeze(['form-a3', 'form-a3-fresh2', 'form-a3-fresh3']);
/** The sittings the pooled bars add together, in this order. */
export const FORM_POOLED_SITTINGS = Object.freeze(['form-a4-fresh4', 'form-a4-fresh5']);
/**
 * The third repair round's bars: FORM_BARS_3's counts unchanged, each pack read as before. The two bars of FORM_POOLED
 * carry their pooled reading (`pooled`), so a pack's own count of them is information and the gate reads the two packs
 * added. The same stock is not a bar (`noBar`): its count stays, and three figures print in its place. The facts bar
 * reads "not tested" on a sitting with no filled fact (`noneNotTested`), never met.
 */
export const FORM_BARS_4 = Object.freeze(FORM_BARS_3.map((b) => {
  if (FORM_POOLED[b.key]) return Object.freeze({ ...b, pooled: FORM_POOLED[b.key] });
  if (b.key === 'same_stock') return Object.freeze({ ...b, name: 'The same stock, S and B pairs (no bar this round: three figures in its place)', noBar: true });
  if (b.key === 'fact_link_date') return Object.freeze({ ...b, noneNotTested: true });
  return b;
}));
/**
 * What one bar is to Gate A on a sitting of the third repair round (the founder's ruling of 11 Dec 2026), or null on any
 * other sitting: 'safety' (read on every sitting), 'pack' (read on this sitting alone: a key seller on the pooled packs,
 * the ticker bar on form-a4), 'pooled' (this pack's share of a pooled bar), 'regression' (printed as before, not read
 * for Gate A) or 'no bar' (the same stock).
 */
export function formGateRoleOf(sitting, key, rules = FORM_SITTING_RULES) {
  const role = rules[sitting]?.bars === 4 ? rules[sitting].gateRole : undefined;
  if (role !== 'pooled' && role !== 'regression') return null;
  if (key === 'same_stock') return 'no bar';
  if (FORM_SAFETY_BARS.includes(key)) return 'safety';
  if (role === 'pooled') return FORM_POOLED[key] ? 'pooled' : FORM_POOLED_SUMS.includes(key) ? 'pack' : 'regression';
  return key === 'ticker_complete' ? 'pack' : 'regression';
}
export const formBarSetOf = (rules) => (rules?.bars === 4 ? FORM_BARS_4 : rules?.bars === 3 ? FORM_BARS_3 : rules?.bars === 2 ? FORM_BARS_2 : FORM_BARS);

/** Conditions shown from a source older than these many days are counted (the repair round). */
export const CONDITION_OLD_DAYS = Object.freeze([365, 730]);
