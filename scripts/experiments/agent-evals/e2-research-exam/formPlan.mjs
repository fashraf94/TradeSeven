// scripts/experiments/agent-evals/e2-research-exam/formPlan.mjs
//
// The research form's exam — THE WORST CASE OF A SITTING, against its caps (beta task 1.2; ruling R1: "At the run stop,
// say whether the worst-case dollars fit each cap"). Arithmetic only.

import { CASES } from './definitions.mjs';
import { FORM_SITTING_RULES, FORM_ACTION_WORST, FORM_STEP_ATTEMPTS_MAX, FORM_READ_REQUESTS, TICKER_CASES } from './formDefinitions.mjs';
import { FORM_STEP_MAX, FORM_SEARCHES_MAX } from '../../../../src/constants/sharedResearch.js';

const r2 = (v) => Math.round(v * 100) / 100;

/**
 * A sitting's worst case. Searches: at most three for one form, a failed step's search counted (the form keeps it): the
 * sum below leaves out a form sent again after a search timed out, so past the room it leaves (8 searches in form-a3,
 * 16 in a fresh pack) the ledger holds the search cap too, as it holds the others (review R6-H5). Calls and dollars: every request the driver may make (six steps and one failed),
 * each at its reservation (two attempts; the dollars of one answered attempt at the prompt's ceiling and the full
 * 2,000-token answer) — the ledger refuses a send past a cap, so a sitting stops at its cap, never over it. A form sent
 * again once after a search timed out (the second repair round) draws on the same caps: the ledger refuses it too.
 * Beta task 1.5: each sentence form's read too (a ticker-first form has none), at its own reservation (no search).
 */
export function formPlanOf(sitting, { cases = CASES.length } = {}) {
  const rules = FORM_SITTING_RULES[sitting];
  if (!rules) throw new Error(`e2: ${sitting} is not a form sitting`);
  const w = FORM_ACTION_WORST.form_step;
  const rd = FORM_ACTION_WORST.form_read;
  const forms = (cases + (rules.tickers ? TICKER_CASES.length : 0)) * 2;
  const reads = cases * 2 * FORM_READ_REQUESTS;
  const searchesMax = forms * FORM_SEARCHES_MAX;
  const stepsMax = forms * FORM_STEP_MAX;
  const stepRequests = forms * FORM_STEP_ATTEMPTS_MAX;
  const requestsMax = stepRequests + reads;
  const callsMax = stepRequests * w.calls + reads * rd.calls;
  const usdSixSteps = r2(stepsMax * w.usd + reads * rd.usd);
  const usdEveryRequest = r2(stepRequests * w.usd + reads * rd.usd);
  return {
    sitting, forms, caps: rules.caps,
    searchesMax, searchesFit: searchesMax <= rules.caps.searches,
    stepsMax, reads, requestsMax, callsMax, callsFit: callsMax <= rules.caps.calls,
    usdSixSteps, usdEveryRequest, usdFit: usdEveryRequest <= rules.caps.usd,
  };
}
