// scripts/experiments/agent-evals/e2-research-exam/formDefinitions.mjs
//
// The research form's sittings (beta task 1.2, section 3), FIXED BEFORE THE FIRST CALL. Data and small pure functions
// only. The first two sittings (`first`, `after-1-1`), their caps, their cases and their readings are untouched: these
// are two new sittings with their own folders and their own ledgers under sittings/<name>/ (run.mjs).
//
//   form-a        the 24 cases of cases.json twice each, and the 8 ticker-first cases (cases.tickers.json) twice each
//   form-a-fresh  the sealed fresh pack (cases.fresh-1.json, E2_CASES_FILE) twice each; its hash is checked first
//
// The founder's rulings of 10 Dec 2026: R1 (each sitting's caps written here, only ever lowered; at most three searches
// for one idea, the retry step never searches), R2 (one step a request; a reply cut off at the 2,000-token cap is a
// failed step, and the exam counts it), R4 (one saved market snapshot, hashed, used by both sittings).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { HERE } from './definitions.mjs';

export const FORM_SITTINGS = Object.freeze(['form-a', 'form-a-fresh']);
export const isFormSitting = (sitting) => FORM_SITTINGS.includes(sitting);

/**
 * Each sitting's caps (ruling R1), its cases file and that file's SHA-256 (of its text with LF line ends: definitions.mjs
 * CASES_SHA256). A run of the sitting refuses to start, before any call, when the loaded cases file is not this one.
 * `tickers`: the sitting also runs the 8 ticker-first cases.
 */
export const FORM_SITTING_RULES = Object.freeze({
  'form-a': Object.freeze({
    caps: Object.freeze({ calls: 450, usd: 12, searches: 200 }),
    casesFile: 'cases.json', casesSha256: '926927685e9afdbe0ed3bdc0e7620ffd27a206edc52583c1fec942ccf734de1e', tickers: true,
  }),
  'form-a-fresh': Object.freeze({
    caps: Object.freeze({ calls: 340, usd: 10, searches: 160 }),
    casesFile: 'cases.fresh-1.json', casesSha256: '6ec5791e092473936bb467483777790cc69c6d1001c5fb913c22652915346881', tickers: false,
  }),
});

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

/** Requests one form may make at most: its six steps and one more for a failed one (a failed step uses no step). */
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
