// scripts/experiments/directions-paper-test/checks.mjs
//
// The Directions paper test — WHAT CODE CHECKS ON EVERY PLAN (prompt §3.1). Pure. Every check is the product's own function, called, never copied:
//   shape          agentTool.js validateAgentAnswer, on a one-plan answer (so one bad plan does not hide the others);
//                  the whole answer's verdict is kept beside it (run.mjs)
//   candidates     agentSources.js candidatesOf (the set run.mjs read), symbols.js isFundSymbol / normSymbol
//   rails          src/data/practiceFieldSlots.js B3 (names) and B5 (line bands); constants.js COMPARISON_TYPES;
//                  src/data/practiceFieldFunds.js (the fund list)
//   normalises     contract.js normalizeIdeaContract over agentDrafting.js draftContractOf (author agent, origin
//                  market_scan, desk shadow), exactly as drafting builds it
//   sizing         admission.js evaluateAdmission — pure — on the in-memory empty book (ideaBook.js buildIdeaBookDoc and
//                  buildIdeaBookEpochDoc), with admitsOwner true and no mark set (a book holding nothing needs none).
//                  Capital-limit refusals are left out as previewAdmission leaves them out; the plan is then evaluated
//                  again at its permitted maximum, as drafting admits it
//   at risk        contract.js planLegCents (the product's weighting: equal split, whole cents, rounded down) × each
//                  name's line distance: the dollars lost if every line is hit at its level

import { validateAgentAnswer } from '../../../api/_utils/practiceField/agentTool.js';
import { draftContractOf } from '../../../api/_utils/practiceField/agentDrafting.js';
import { normalizeIdeaContract, planLegCents } from '../../../api/_utils/practiceField/contract.js';
import { evaluateAdmission, CAPITAL_LIMIT_CODES } from '../../../api/_utils/practiceField/admission.js';
import { buildIdeaBookDoc, buildIdeaBookEpochDoc } from '../../../api/_utils/practiceField/ideaBook.js';
import { normSymbol, isFundSymbol, fundOf } from '../../../api/_utils/practiceField/symbols.js';
import { COMPARISON_TYPES } from '../../../api/_utils/practiceField/constants.js';
import { toCents } from '../../../api/_utils/practiceField/money.js';
import { PRACTICE_FIELD_SLOTS } from '../../../src/data/practiceFieldSlots.js';
import { planFieldProblems, MEASURES, fmtPct } from './directions.mjs';

/** The placeholder capital the sizing probe uses (agentDrafting.js PROBE_CAPITAL_USD, 1000: it decides no limit). */
export const PROBE_CAPITAL_USD = 1000;
export const RISK_BUDGET_SHARE = PRACTICE_FIELD_SLOTS.B7_RISK_BUDGET_SHARE;
const PAPER_IDS = Object.freeze({ bookId: 'paper-book', userId: 'paper-owner', attributionAgentId: 'paper-agent', epochId: 'paper-epoch' });

/** §2.1: the in-memory book, never stored — $100,000, every slot empty, no ideas, its last close the session read. */
export function emptyBook({ session, archetypeCodeId, nowIso }) {
  const book = buildIdeaBookDoc({ ...PAPER_IDS, archetypeCodeId, createdAt: nowIso, createOpId: null });
  book.execState = { ...book.execState, lastCloseKey: session };
  const epoch = buildIdeaBookEpochDoc({ bookId: PAPER_IDS.bookId, epochId: PAPER_IDS.epochId, archetypeCodeId, openedAt: nowIso });
  return { book, epoch, ideas: [] };
}

const inBand = (slot, d) => {
  const band = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE[slot];
  return band && Number.isFinite(d) && d >= band.min && d <= band.max;
};

/** The figure as the message printed it, or null (arm 1: no figures at all). */
const printedFigure = (printed, symbol, measure) => {
  const f = printed?.[normSymbol(symbol)];
  if (!f) return null;
  const v = f[MEASURES[measure]];
  return Number.isFinite(v) ? fmtPct(v) : null;
};

/**
 * Every check on one plan. `ctx`: { candidates: Set<string>, sizing: { book, epoch, ideas, coverageData }, nowIso,
 * snapshotKey, printed (symbol → { d50, d20 }) | null, slotsTaken: Set<string> }.
 * @returns {{ pass: boolean, failed: string[], codes: string[], room: boolean, permittedMaxUsd, binding, atRiskUsd, names }}
 */
export function checkPlan(plan, ctx) {
  const codes = [];
  const failed = {};
  const fail = (check, code) => { failed[check] = true; codes.push(code); };
  const names = Array.isArray(plan?.names) ? plan.names.map((n) => normSymbol(n) ?? String(n)) : [];

  // Shape: the product's validator on a one-plan answer (its fields only).
  const { angle, subject, kind, entry, wrongIf, nextIfWorks, nextIfNot, ...draft } = plan ?? {};
  const shape = validateAgentAnswer({ bookNote: 'plan check', actions: [], drafts: [draft] }, { openIdeaIds: [] });
  if (!shape.ok) fail('shape', shape.reason.replace('drafts[0]', 'plan'));
  for (const p of planFieldProblems(plan)) fail('added_fields', p);

  // Candidates, and never a fund.
  for (const n of names) {
    if (isFundSymbol(n)) fail('candidates', 'etf_not_a_name');
    else if (!ctx.candidates.has(n)) fail('candidates', 'name_not_a_candidate');
  }
  // The rails: names per idea, each line in its slot's band, the comparison and its fund.
  const { min, max } = PRACTICE_FIELD_SLOTS.B3_NAMES_PER_IDEA;
  if (names.length < min || names.length > max) fail('names_rail', 'names_count_invalid');
  if (!['medium', 'long'].includes(plan?.slot)) fail('slot', 'slot_not_medium_or_long');
  for (const l of Array.isArray(plan?.lines) ? plan.lines : []) if (!inBand(plan?.slot, l?.distancePct)) fail('line_band', 'line_distance_out_of_band');
  const cmp = plan?.comparison;
  if (!COMPARISON_TYPES.includes(cmp?.type)) fail('comparison', 'comparison_type_unsupported');
  else if (cmp.type === 'sector_fund' && !(Array.isArray(cmp.symbols) && cmp.symbols.length === 1 && fundOf(normSymbol(cmp.symbols[0])))) fail('comparison', 'comparison_fund_unknown');

  // The contract normalises (author agent, origin market_scan with the snapshot, desk shadow).
  const source = { kind: 'market_scan', ref: ctx.snapshotKey };
  const probe = normalizeIdeaContract(draftContractOf(draft, { desk: 'shadow', source, capitalUsd: PROBE_CAPITAL_USD }));
  for (const r of probe.refusals) fail('normalises', r.code);

  // Sizing on the empty book, then the plan again at its permitted maximum.
  let room = true;
  let permittedMaxUsd = null;
  let binding = [];
  let atRiskUsd = null;
  if (probe.contract) {
    const { book, epoch, ideas, coverageData } = ctx.sizing;
    const args = { book, epoch, ideas, coverageData, ideaRefKey: 'paper-plan', nowIso: ctx.nowIso, admitsOwner: true, markSet: ctx.sizing.markSet ?? null };
    const v = evaluateAdmission({ ...args, contract: probe.contract });
    for (const r of v.refusals.filter((x) => !CAPITAL_LIMIT_CODES.has(x.code))) {
      if (r.code === 'slot_occupied') room = false;
      else fail('admission', r.code);
    }
    permittedMaxUsd = v.permittedMaxUsd;
    binding = v.binding.map((b) => b.constraint);
    if (room && Object.keys(failed).length === 0 && permittedMaxUsd > 0) {
      const sized = normalizeIdeaContract(draftContractOf(draft, { desk: 'shadow', source, capitalUsd: permittedMaxUsd }));
      if (!sized.contract) for (const r of sized.refusals) fail('sized', r.code);
      else {
        const again = evaluateAdmission({ ...args, contract: sized.contract });
        for (const r of again.refusals) fail('sized', r.code);
        const legs = planLegCents(sized.contract, toCents(permittedMaxUsd));
        const dist = Object.fromEntries(sized.contract.lines.map((l) => [l.symbol, l.distancePct]));
        atRiskUsd = Math.round(Object.entries(legs).reduce((s, [sym, cents]) => s + cents * dist[sym], 0)) / 100;
      }
    } else if (room && Object.keys(failed).length === 0) fail('admission', 'no_capital_headroom');
  }

  // A wait rests on a figure the message printed, for one of the plan's own names, at the value printed.
  if (entry?.when === 'wait') {
    const f = entry.figure;
    const printed = f ? printedFigure(ctx.printed, f.symbol, f.measure) : null;
    if (!ctx.printed) fail('wait', 'wait_without_figures_in_message');
    else if (!f || !names.includes(normSymbol(f.symbol))) fail('wait', 'wait_figure_not_this_plans');
    else if (printed === null) fail('wait', 'wait_figure_not_in_message');
    else if (Number(printed.replace('%', '')).toFixed(1) !== Number(f.value).toFixed(1)) fail('wait', 'wait_figure_mismatch');
  }
  return { pass: Object.keys(failed).length === 0, failed: Object.keys(failed), codes, room, permittedMaxUsd, binding, atRiskUsd, names };
}

/** Names shared by two plans (as counts), and whether they are the same plan (§3.2: the same names count as one). */
export function overlap(a, b) {
  const shared = a.filter((n) => b.includes(n)).length;
  return { shared, same: shared === a.length && shared === b.length };
}

/** Upper-case tokens in free text that are not candidates, funds or common words: a count for bar 3, hand-checked. */
const COMMON = new Set(['I', 'A', 'AI', 'US', 'USA', 'ETF', 'ETFS', 'CEO', 'GLP', 'GLP-1', 'SPY', 'OK', 'IPO', 'EPS', 'GDP', 'FDA', 'EV', 'EVS', 'S', 'P', 'AND', 'OR', 'THE', 'NOT', 'NO', 'IF', 'TV', 'PC', 'AM', 'PM', 'ET', 'Q1', 'Q2', 'Q3', 'Q4']);
export function strayTickers(text, known) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/(?<![A-Za-z0-9$])\$?([A-Z]{2,5}(?:[.-][A-Z])?)(?![A-Za-z0-9])/g)) {
    const t = m[1];
    if (!known.has(t) && !COMMON.has(t)) out.push(t);
  }
  return out;
}
