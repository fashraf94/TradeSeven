// api/_utils/sharedResearch/questions.js
//
// Shared Research — THE FIVE QUESTIONS, a view of the card, pure (Amendment C N-4, §C2;
// docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md). The one function that says how far a
// thesis builder's card answers each question: the screen, Explore and any later reader take the states from here
// (thesis.js thesisViewOf carries them while the switch is on) and never recompute them. No I/O, no clock.
//
//   real    Is it real?                  the claim check; the theme (which never moves its state)
//   who     Who earns from it?           the segment, the names
//   why     Why would it pay off?        the why: the shared reason and each name's
//   breaks  What could break it?         the point against, the wrong-if
//   know    How and when will we know?   the checkpoint, the time frame
//
// Each entry is `{ id, n, state, missing, ...what only the server knows }`: `state` is open · partly · answered;
// `missing` is a list of `{ code, symbols? }` from the closed list QUESTION_MISSING. `real` adds `check` (the claim
// check's current Source-backed findings, at most three, and the first of them); `know` adds `checkpoint` (the next
// quarterly results of the names on the card — N-14: computed, never stored, and carrying no date).
//
// Every state reads the card as the view shows it (thesis.js partStatesOf: a stale part is not answered), so a
// question can never say more than the card does (BUILD_RULES §9). Nothing here reads readiness, and readiness reads
// nothing here (N-5: the save rule does not change).

import { THESIS_QUESTIONS, GOAL_QUESTION, PART_QUESTION } from '../../../src/constants/sharedResearch.js';
import { partStatesOf, blockedNow, namesWithoutReasonOf, againstNow, isSourceBacked, applyCardOp } from './thesis.js';

const OPEN = 'open';
const PARTLY = 'partly';
const ANSWERED = 'answered';
const SET = 'set';
/** The claim check's Source-backed findings `real` carries, at most (§C2). */
export const CHECK_FINDINGS_MAX = 3;

/** The question a research choice's step works on (§C2): its goal's; `strengthen` and `pick` their part's; `direction` none. */
export function questionOfGoal({ goal, part = null } = {}) {
  if (goal === 'strengthen' || goal === 'pick') return Object.hasOwn(PART_QUESTION, part ?? '') ? PART_QUESTION[part] : null;
  return Object.hasOwn(GOAL_QUESTION, goal ?? '') ? GOAL_QUESTION[goal] : null;
}

const code = (c, symbols = null) => (symbols ? { code: c, symbols: [...symbols] } : { code: c });

/** How each question reads the card, by id. Each answers `{ state, missing, ...extra }`. */
const READERS = Object.freeze({
  /**
   * Answered: a claim check completed and recorded a current Source-backed finding — any completed check (C7 R-5);
   * partly: checks completed with none.
   */
  real(card, ctx) {
    if (ctx.verified !== true) return { state: OPEN, missing: [code('not_checked')], check: null };
    const ids = (Array.isArray(ctx.checkIds) ? ctx.checkIds : []).filter((id) => isSourceBacked(ctx, id)).slice(0, CHECK_FINDINGS_MAX);
    if (ids.length === 0) return { state: PARTLY, missing: [code('no_source_found')], check: null };
    return { state: ANSWERED, missing: [], check: { findingIds: ids, lead: ids[0] } };
  },
  /**
   * Answered: the names are set (and still supported), and the segment, when chosen, still stands. Partly: the segment
   * is set, a segment map waits, a names choice waits (a supported company to choose, or the partner's names pick), the
   * names are stopped at the dead end, the set names went stale, or the names hold under a stale segment.
   */
  who(card, ctx, s) {
    // the names hold, and the optional segment does not stand stale (a stale segment blocks the save: readinessOf; review H2)
    if (s.names === SET && s.segment !== 'stale') return { state: ANSWERED, missing: [] };
    // C7 R-4: the names hold but the chosen segment went stale (it blocks the save: readinessOf)
    if (s.names === SET) return { state: PARTLY, missing: [code('segment_stale')] };
    const deadEnd = blockedNow(card, ctx);
    const segmentSet = card.segment.state === SET;
    const mapWaits = !segmentSet && Array.isArray(card.segment.map) && card.segment.map.length > 0;
    const namesWait = ctx.supported.length > 0 || card.pick?.part === 'names';
    const partly = segmentSet || mapWaits || namesWait || deadEnd || s.names === 'stale';
    const missing = deadEnd ? code('no_listed_company') : segmentSet || s.names === 'stale' ? code('names') : code('segment_or_names');
    return { state: partly ? PARTLY : OPEN, missing: [missing] };
  },
  /** Answered: the why is set (and holds). Partly: a why proposal waits, or the set why is stale. */
  why(card, ctx, s) {
    if (s.why === SET) return { state: ANSWERED, missing: [] };
    const names = card.names.state === SET ? card.names.value : [];
    if (s.why === 'stale') {
      // C7 R-2: a point against that no longer stands never makes the why stale (whyHolds), so a stale why has a reason
      // that no longer holds — for a name left without one, reason_for; else reasons
      const lacking = namesWithoutReasonOf(ctx, card.why.reasons, names);
      return { state: PARTLY, missing: [lacking.length ? code('reason_for', lacking) : code('reasons')] };
    }
    const proposal = card.why.proposal;
    if (proposal) {
      // C7 R-4: a complete proposal waits for the player's confirm (confirm_why); an incomplete one, for reasons. A proposal
      // whose confirm the card would refuse (its shared reason states a number its kept reasons do not hold, or names a
      // company the card does not) waits for no confirm: a why is still to be built (reasons; refuter C1)
      const lacking = namesWithoutReasonOf(ctx, proposal.reasons, names.length ? names : proposal.forNames);
      if (lacking.length) return { state: PARTLY, missing: [code('reason_for', lacking)] };
      return { state: PARTLY, missing: [applyCardOp(card, { op: 'confirm', part: 'why' }, ctx).ok ? code('confirm_why') : code('reasons')] };
    }
    return { state: OPEN, missing: [code('reasons')] };
  },
  /**
   * Answered: the wrong-if is set (and holds) and the set why has a point against still current. Partly: exactly one
   * of the two, or wrong-if options wait.
   */
  breaks(card, ctx, s) {
    const wrongIf = s.wrongIf === SET;
    const against = card.why.state === SET && againstNow(ctx, card.why.against) !== null;
    const missing = [...(against ? [] : [code('point_against')]), ...(wrongIf ? [] : [code('wrong_if')])];
    const optionsWait = card.wrongIf.state !== SET && card.wrongIf.options.length > 0;
    return { state: wrongIf && against ? ANSWERED : wrongIf || against || optionsWait ? PARTLY : OPEN, missing };
  },
  /** Answered: the time frame is set. Partly: one is suggested. The checkpoint: the names' next results, once the names are set. */
  know(card, ctx, s) {
    const checkpoint = s.names === SET ? { kind: 'next_results', symbols: [...card.names.value] } : null;
    if (s.timeFrame === SET) return { state: ANSWERED, missing: [], checkpoint };
    return { state: s.timeFrame === 'suggested' ? PARTLY : OPEN, missing: [code('time_frame')], checkpoint };
  },
});

/**
 * The questions view of a card (§C2), in the list's order: `{ id, n, state, missing, ...extra }` each. `list` is the
 * five by default; a different set reuses the frame by supplying its own ids (each needs a reader).
 * @param {object} card
 * @param {object} ctx   thesis.js cardContextOf(...)
 * @param {readonly string[]} [list]
 */
export function questionsOf(card, ctx, list = THESIS_QUESTIONS) {
  const states = partStatesOf(card, ctx);
  return list.map((id, i) => {
    if (!Object.hasOwn(READERS, id)) throw new Error(`sharedResearch: no reader for the question ${id}`);
    const { state, missing, ...extra } = READERS[id](card, ctx, states);
    return { id, n: i + 1, state, missing, ...extra };
  });
}

// ── the step's report (N-13, K-10) ───────────────────────────────────────────────

const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * What a step actually landed on the card, from the card before and after its landing (applyProposals, in the step's
 * own transaction), as codes from the closed list STEP_LANDED: a part's offer counts only when the card holds a new
 * one. A time-frame suggestion that is only an asked pick's own copy (§B14 Q-1) is reported as the pick.
 * @param {object} before  the card as the step's transaction read it
 * @param {object} after   the card applyProposals left
 * @param {object} ctx     cardContextOf(...) for the record as the step leaves it (a why proposal's completeness)
 * @returns {{ code: string, part?: string }[]}
 */
export function landedOf(before, after, ctx) {
  const out = [];
  if (!before || !after) return out;
  if (after.theme.suggestion && !sameJson(before.theme.suggestion, after.theme.suggestion)) out.push({ code: 'theme_suggestion' });
  if (after.segment.map && !sameJson(before.segment.map, after.segment.map)) out.push({ code: 'segment_map' });
  const proposal = after.why.proposal;
  if (proposal && !sameJson(before.why.proposal, proposal)) {
    const names = after.names.state === SET ? after.names.value : proposal.forNames;
    out.push({ code: namesWithoutReasonOf(ctx, proposal.reasons, names).length ? 'why_proposal_incomplete' : 'why_proposal' });
  }
  if (after.why.against && !sameJson(before.why.against, after.why.against)) out.push({ code: 'point_against' });
  if (after.wrongIf.options.length > 0 && !sameJson(before.wrongIf.options, after.wrongIf.options)) out.push({ code: 'wrong_if_options' });
  const tf = after.timeFrame.suggestion;
  const fromPick = after.pick?.part === 'timeFrame' && tf?.value === after.pick.value && tf?.reason === after.pick.reason;
  if (tf && !fromPick && !sameJson(before.timeFrame.suggestion, tf)) out.push({ code: 'time_frame_suggestion' });
  if (after.pick && !sameJson(before.pick, after.pick)) out.push({ code: 'pick', part: after.pick.part });
  return out;
}

/**
 * The report a completed builder step stores on its partner exchange (N-13), built by code from what was recorded —
 * the model writes none of it:
 *   question  the question the step worked on: its goal's (questionOfGoal); a `direction` step's is the question of the
 *             shape it was asked in when something landed, else null
 *   added     { findings, sourceBacked, leadFindingId }: how many findings it appended, how many are Source-backed, and
 *             the first Source-backed one's id (null when none is)
 *   landed    landedOf(before, after, ctx)
 * @param {object} p
 * @param {string} p.goal
 * @param {string|null} [p.part]
 * @param {{ goal: string, part?: string|null }} [p.shape]   the shape the turn was asked in (thesisSchema.turnShapeOf)
 * @param {object[]} p.findings   the findings the step appended, in order
 */
export function stepReportOf({ goal, part = null, shape = null, findings = [], before, after, ctx }) {
  const landed = landedOf(before, after, ctx);
  const question = goal === 'direction' ? (landed.length > 0 && shape ? questionOfGoal(shape) : null) : questionOfGoal({ goal, part });
  const sourced = (Array.isArray(findings) ? findings : []).filter((f) => f?.status === 'verified');
  return {
    question,
    added: { findings: Array.isArray(findings) ? findings.length : 0, sourceBacked: sourced.length, leadFindingId: sourced[0]?.findingId ?? null },
    landed,
  };
}

/**
 * The frame's two numbers (§C2), from the questions themselves — never from the part states: `answered`, how many are
 * answered; `nextQuestion`, the id the partner suggests next (Amendment C C7 R-1, replacing C2's "first open, else
 * first partly"): the first question in order that is not answered and that something on offer can move now — a
 * research choice whose `question` is its id, or a free choice whose part maps to it (PART_QUESTION). A `clear` never
 * counts, and the theme's free choices never count. A `real` whose check has run is skipped. Null when nothing
 * qualifies. B7b K-1 (the founder's ruling on Q-11): the wrong-if's price-line choice (`input: 'priceLines'`) never
 * counts either — price lines answer no question.
 * @param {object[]} questions        questionsOf(...)
 * @param {{ research?: object[], free?: object[] }} [choices]   the view's choices: research each with its `question`
 */
export function frameOf(questions, { research = [], free = [] } = {}) {
  const list = Array.isArray(questions) ? questions : [];
  const suggestable = (q) => !(q.id === 'real' && q.state !== OPEN);
  const movable = (id) => (Array.isArray(research) ? research : []).some((g) => g?.question === id)
    || (Array.isArray(free) ? free : []).some((c) => c?.op !== 'clear' && c?.part !== 'theme' && c?.input !== 'priceLines' && Object.hasOwn(PART_QUESTION, c?.part ?? '') && PART_QUESTION[c.part] === id);
  const next = list.find((q) => q.state !== ANSWERED && suggestable(q) && movable(q.id)) ?? null;
  return { answered: list.filter((q) => q.state === ANSWERED).length, nextQuestion: next ? next.id : null };
}
