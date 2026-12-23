// api/_utils/directionPlans/fanOut.js
//
// OPENING THE FORMS, AS A RULE (plans from a direction, session 1; rulings section 3.2 and 3.8, section 4). When the
// first look of a run ends with a company, the agent chooses with no tap: a direction opens a form for each company it
// found, the first candidate first, as many as the month covers; an idea opens one, on its first candidate. No model
// call is made here. Pure: no clock of its own, no store, no network.
//
// The first candidate's choice is form.js's own (chooseIn, `{ agent: true }`), on the run's first session, exactly as a
// tap on "let the agent choose" lands it. Candidates two and three are chosen by agentChoiceOf below: the same refusals,
// the same four fields, for the candidate at its place. rules.test.js (beside this file) holds the two equal, field for
// field, at the first place. Every check on an agent's choice (form.js matchOf: the chosen symbol, the fact's company, the seller's
// role on the record) reads the stored `choice.by` and finds the candidate by its symbol, so it fires for the second and
// third exactly as for the first.
//
// A form of a direction other than the first is a new session: the first session as it stands when the forms open (its
// words, its first look's steps and exchanges, its budget already used, its list and method), with its own id, its own
// record (the first session's findings, in their order and under their own ids, so everything the copied form cites is
// on it), no step in flight, no request id, and the pointer to its run.

import { FORM_CANDIDATES_MAX } from '../../../src/constants/sharedResearch.js';
import { chooseIn, isDirectionForm } from '../sharedResearch/form.js';
import { runFormIdOf, runFormBlockOf } from './run.js';

/** The agent's choice of the candidate at `index`: chooseIn's `{ agent: true }`, at another place among the candidates. */
export function agentChoiceOf(form, index) {
  if (!form || form.pass !== 1 || form.next !== 'choose' || form.state !== 'running') return { ok: false, reason: 'not_choosing' };
  const candidate = Number.isInteger(index) && index >= 0 && Array.isArray(form.candidates) ? form.candidates[index] : undefined;
  if (!candidate) return { ok: false, reason: 'no_candidate' };
  const picked = { symbol: candidate.symbol, name: candidate.name, by: 'agent', fromContext: false };
  return { ok: true, form: { ...form, choice: picked, pass: 2, next: 'step' } };
}

/** How many forms a first look asks for: a direction one for each company it found (at most three), an idea one. */
export function formsWantedOf(form) {
  const found = Array.isArray(form?.candidates) ? Math.min(form.candidates.length, FORM_CANDIDATES_MAX) : 0;
  return isDirectionForm(form) ? found : Math.min(found, 1);
}

/**
 * The companies a direction found and the month did not cover: the ones past the first `opened`, each to be named with
 * its line (rulings section 4). An idea opens one form and leaves none out.
 */
export function leftOutOf(form, opened) {
  if (!isDirectionForm(form)) return [];
  return form.candidates.slice(Math.max(0, opened), formsWantedOf(form)).map((c) => ({ symbol: c.symbol, name: c.name, why: 'month' }));
}

/**
 * The forms a run opens: `covered` of the ones it wants (what the month has room for), the first candidate first.
 * `mint({ sessionId, uid, question, findings, nowIso })` is the research record's own maker (sharedResearch/store.js
 * mintRecord), handed in so this rule stays pure.
 * @returns {{ ok: true, origin: object, siblings: Array<{ session: object, record: object }>, leftOut: object[] } | { ok: false, reason: string }}
 */
export function fanOutOf({ origin, record, covered, nowIso, mint }) {
  const form = origin?.form;
  const wanted = formsWantedOf(form);
  const opened = Math.min(wanted, Number.isInteger(covered) ? covered : 0);
  if (opened < 1) return { ok: false, reason: wanted < 1 ? 'no_candidate' : 'no_room' };
  const first = chooseIn(form, { agent: true });
  if (!first.ok) return { ok: false, reason: first.reason };
  // the start's request id is the first session's own; so are the gaps its record counted (ideaEvents `eventGaps`): a
  // new form starts with none
  const { requestId: _theStartsOwn, eventGaps: _theFirstFormsOwn, ...shared } = origin;
  const ids = [origin.sessionId];
  const siblings = [];
  for (let index = 1; index < opened; index += 1) {
    const chosen = agentChoiceOf(form, index);
    if (!chosen.ok) return { ok: false, reason: chosen.reason };
    const sessionId = runFormIdOf(origin.run.id, index);
    const minted = mint({ sessionId, uid: origin.userId, question: record.question, findings: Array.isArray(record.findings) ? record.findings : [], nowIso });
    siblings.push({
      session: {
        ...shared, sessionId, createdAt: nowIso, updatedAt: nowIso, lastStep: null, researchWorkId: minted.researchWorkId,
        form: chosen.form, run: runFormBlockOf({ id: origin.run.id, index }),
      },
      record: minted,
    });
    ids.push(sessionId);
  }
  const leftOut = leftOutOf(form, opened);
  const passOne = { steps: Array.isArray(form.steps) ? form.steps.length : 0, searches: form.searches ?? 0, costUsd: form.costUsd ?? 0 };
  return {
    ok: true,
    origin: { ...origin, form: first.form, updatedAt: nowIso, run: { ...origin.run, forms: ids, found: wanted, leftOut, passOne } },
    siblings,
    leftOut,
  };
}
