// api/_utils/ideaPlans/__fixtures__/planForms.js
//
// TEST SUPPORT for the plan file's store and route rows (beta task 2.1, session 2): research form sessions and their
// research records as the store holds them, made by the form's own functions (openingFormOf, readFormInput,
// awaitingReadOf, settleFormStep), never by hand. Never imported by a production path.
//
//   formDocs({ sessionId, userId, kind })   the session document and its research record, by store path:
//     'complete'     a ticker form (DE), its fact, wrong-if and next check filled: state complete, next done
//     'incomplete'   the same form with its fact not verified: a chosen stock, the form ended incomplete
//     'no_choice'    a sentence form still waiting for its read: no chosen stock
//     'ledger'       a ledger session (no form at all)

import { openingFormOf, readFormInput, awaitingReadOf, settleFormStep } from '../../sharedResearch/form.js';
import { gameUniverse } from '../../sharedResearch/companies.js';
import { GAME_COMPANY_NAMES } from '../../sharedResearch/gameCompanyNames.js';
import { buildFinding, FINDING_ID_PREFIX } from '../../researchRecords/model.js';
import { FORM_SHAPE } from '../../../../src/constants/sharedResearch.js';

export const FORM_DONE_AT = '2026-12-11T20:00:00.000Z';
const TODAY = '2026-12-11';
const names = { ...GAME_COMPANY_NAMES };
const fid = (n) => `${FINDING_ID_PREFIX}00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const url = (n) => `https://news${n}.example.com/story-${n}`;

const factFinding = () => buildFinding({
  kind: 'coverage', symbol: 'DE', fact: 'Deere & Company reported higher orders.',
  source: { recordKind: 'retrieval', recordId: url(1), label: 'news1.example.com · Story 1', url: url(1) },
  at: '2026-12-01T00:00:00.000Z', asOf: '2026-12-01T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: null,
}, { findingId: fid(1), nowIso: FORM_DONE_AT });

/** The fields as the form's step fills them (the fact from finding 1, dated 1 Dec), its last step done. */
function filled(form, { fact = true } = {}) {
  const f = form.fields;
  return {
    ...form,
    next: 'done',
    fields: {
      question: { ...f.question, state: 'filled', reason: null, text: 'Will the new orders hold up?' },
      fact: fact ? { ...f.fact, state: 'filled', reason: null, text: 'The company reported higher orders.', findingId: fid(1), url: url(1), publishedDate: '2026-12-01' } : f.fact,
      wrongIf: { ...f.wrongIf, state: 'filled', reason: null, text: 'Orders fall in the next report.', check: 'figure', value: { figure: '20' }, findingIds: [fid(1)] },
      peers: { ...f.peers, items: [], dropped: [], state: 'not_verified', reason: 'Fewer than 2 peers have a sourced finding.' },
      nextCheck: { ...f.nextCheck, what: 'Whether the next report shows orders still rising.' },
    },
  };
}
const settled = (form, findings) => settleFormStep(form, {
  close: null, earnings: { ok: true, dates: {} }, todayEt: TODAY, findingsById: new Map(findings.map((x) => [x.findingId, x])), nowIso: FORM_DONE_AT, mapPeers: null,
  step: { stepId: 's-last', pass: 2, kind: 'fill', searched: true, calls: 1, costUsd: 0.01, elapsedMs: 10, at: FORM_DONE_AT },
});
const tickerForm = () => openingFormOf({ text: 'DE', input: { read: 'ticker', symbol: 'DE' }, universe: gameUniverse, names, nowIso: FORM_DONE_AT });

/** The form a kind names (see the header). */
export function formOf(kind) {
  const findings = [factFinding()];
  if (kind === 'complete') return { form: settled(filled(tickerForm()), findings), findings };
  if (kind === 'incomplete') return { form: settled(filled(tickerForm(), { fact: false }), findings), findings };
  if (kind === 'no_choice') {
    const text = 'Data centers are running short of power.';
    return { form: awaitingReadOf(openingFormOf({ text, input: readFormInput(text, { universe: gameUniverse }), universe: gameUniverse, names, nowIso: FORM_DONE_AT })), findings: [] };
  }
  throw new Error(`planForms: no form of kind ${kind}`);
}

/** The session document and its research record, by store path. */
export function formDocs({ sessionId, userId = 'u1', kind = 'complete', status = 'open' }) {
  const researchWorkId = `sr_${sessionId}`;
  const base = { schemaVersion: 1, sessionId, userId, status, researchWorkId, exchanges: [], stepsUsed: 1, createdAt: FORM_DONE_AT, updatedAt: FORM_DONE_AT };
  const { form, findings } = kind === 'ledger' ? { form: undefined, findings: [] } : formOf(kind);
  const session = kind === 'ledger' ? { ...base, stepBudget: 10 } : { ...base, shape: FORM_SHAPE, stepBudget: 6, form };
  const record = { researchWorkId, userId, origin: 'shared_research', state: 'open', findings, host: { collection: 'sharedResearchSessions', id: sessionId } };
  return { [`sharedResearchSessions/${sessionId}`]: session, [`researchWork/${researchWorkId}`]: record };
}

/** A session id for row `n` (a v4 UUID, as the route mints them). */
export const sessionIdOf = (n) => `3c2b1a09-8f7e-4d6c-9b5a-${String(n).padStart(12, '0')}`;
