// scripts/experiments/agent-evals/e1-desk-audit/replies.mjs
//
// E1, the desk audit — READING ONE REPLY (prompt §5). Pure. Fixed before the first call.
//
// THE OUTCOME of a call, one of:
//   failed        no reply (a transport error, or the cap or the window kept it back: recorded apart)
//   refused       the reply's stop_reason is `refusal`
//   cut_off       the reply's stop_reason is `max_tokens`
//   no_tool_call  the reply carries no tool call
//   answered      anything else: the reply carries a tool call (one or more; the product then judges it)
//
// THE PRODUCT'S VERDICT, as the product counts it: agentTool.js extractAgentToolInput, then validateAgentAnswer with no
// open idea (the book is all cash), both called unchanged. `accepted` true, or false with the product's reason. A
// refused answer is a code fallback in the product: no draft, no note. It is never counted as cash.
//
// EACH DRAFT of an accepted answer is then checked as far as code can without the store (agentDrafting.js draftSlots,
// its steps before admission, and contract.js normalizeIdeaContract, called unchanged on the draft's contract as
// draftContractOf builds it with a placeholder capital): its slot is one of this desk's slots; every name is on the
// request's candidate list; the contract's own rails (names, comparison, lines in the slot's band). The refusal codes
// are recorded; nothing is admitted, sized or entered. A draft is COUNTED (prompt §6) when it sits in an accepted answer
// and names one of the desk's empty slots, whatever the other checks say.

import { extractAgentToolInput, validateAgentAnswer } from '../../../../api/_utils/practiceField/agentTool.js';
import { draftContractOf } from '../../../../api/_utils/practiceField/agentDrafting.js';
import { normalizeIdeaContract } from '../../../../api/_utils/practiceField/contract.js';
import { normSymbol } from '../../../../api/_utils/practiceField/symbols.js';
import { DESKS } from '../../../../api/_utils/practiceField/agentConfig.js';
import { numbersNotInRequest } from '../../desk-choice-fixtures/replies.mjs';
import { DESKS_E1 } from './requests.mjs';

export const OUTCOMES = Object.freeze(['answered', 'cut_off', 'no_tool_call', 'refused', 'failed']);
/** The placeholder capital the contract check runs with (agentDrafting.js sizes with a probe the same way). */
export const CHECK_CAPITAL_USD = 1000;

/** The outcome of a reply that arrived. */
export function outcomeOf(response) {
  if (response?.stop_reason === 'refusal') return 'refused';
  if (response?.stop_reason === 'max_tokens') return 'cut_off';
  const blocks = Array.isArray(response?.content) ? response.content : [];
  return blocks.some((b) => b?.type === 'tool_use') ? 'answered' : 'no_tool_call';
}

/** One draft's checks short of the store. `candidates` is the request's list of symbols. */
export function draftChecksOf(draft, { deskKey, candidates, snapshotKey }) {
  const d = DESKS_E1[deskKey];
  const refusals = [];
  if (!DESKS[d.desk].slots.includes(draft.slot)) refusals.push({ code: 'slot_not_this_desks', slot: draft.slot });
  else if (!d.slots.includes(draft.slot)) refusals.push({ code: 'slot_not_empty', slot: draft.slot });
  const listed = new Set(candidates);
  for (const n of draft.names) if (!listed.has(normSymbol(n))) refusals.push({ code: 'name_not_a_candidate', symbol: n });
  const source = draft.source.kind === 'saved_thesis' ? { kind: 'research', ref: draft.source.thesisRef ?? '' } : { kind: 'market_scan', ref: snapshotKey };
  const c = normalizeIdeaContract(draftContractOf(draft, { desk: d.desk, source, capitalUsd: CHECK_CAPITAL_USD }));
  for (const r of c.refusals) refusals.push({ code: r.code, ...(r.symbol ? { symbol: r.symbol } : {}) });
  if (draft.source.kind === 'saved_thesis') refusals.push({ code: 'thesis_source_unknown' });
  return { passes: refusals.length === 0, refusals };
}

/**
 * One reply, read. `response` null means no reply (failed).
 * @returns {{ outcome, accepted, reason, note, drafts: Array<object>, numbers }}
 */
export function readReply(response, { deskKey, candidates, snapshotKey, requestText }) {
  if (!response) return { outcome: 'failed', accepted: false, reason: 'no_reply', note: null, drafts: [], numbers: [] };
  const outcome = outcomeOf(response);
  const ex = extractAgentToolInput(response);
  if (!ex.ok) return { outcome, accepted: false, reason: ex.reason, note: null, drafts: [], numbers: [] };
  const v = validateAgentAnswer(ex.input, { openIdeaIds: [] });
  if (!v.ok) return { outcome, accepted: false, reason: v.reason, note: null, drafts: [], numbers: [] };
  const slots = DESKS_E1[deskKey].slots;
  const drafts = v.answer.drafts.map((dr) => {
    // A name written twice (AAPL and aapl) is one name: every count reads a draft by its distinct names. The names as
    // written are kept beside when they differ, and the product's own check (name_duplicate) is still recorded.
    const asWritten = dr.names.map((n) => normSymbol(n) ?? n);
    const names = [...new Set(asWritten)];
    return {
      index: dr.index,
      slot: dr.slot,
      counted: slots.includes(dr.slot),
      names,
      ...(names.length !== asWritten.length ? { namesAsWritten: asWritten } : {}),
      lines: dr.lines.map((l) => ({ symbol: normSymbol(l.symbol) ?? l.symbol, distancePct: l.distancePct })),
      comparison: dr.comparison,
      source: dr.source,
      thesis: dr.thesis,
      checks: draftChecksOf(dr, { deskKey, candidates, snapshotKey }),
    };
  });
  const fields = { note: v.answer.bookNote, ...Object.fromEntries(drafts.map((d) => [`thesis${d.index}`, d.thesis])) };
  return { outcome, accepted: true, reason: null, note: v.answer.bookNote, drafts, numbers: numbersNotInRequest(fields, requestText) };
}
