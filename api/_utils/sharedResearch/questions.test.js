// api/_utils/sharedResearch/questions.test.js
//
// Shared Research B7a (Amendment C) — THE FIVE QUESTIONS, pure: the questions view (N-4, §C2) — each question in each
// state from the card and record that produce it, every `missing` code, `answered`, `nextQuestion` across an own-words
// run and a story run, a `real` whose check has run never suggested again, an older builder session read with the switch
// on; the view's frame keys only with the switch (N-2); readiness unchanged either way (N-5); the offers (N-6, N-7); the
// point against's landing (N-8, N-9); a confirm that keeps it (N-10); and the step's report (N-13).

import { describe, it, expect } from 'vitest';
import {
  emptyCard, cardContextOf, readinessOf, thesisViewOf, offeredGoalsOf, isGoalOffered, applyCardOp, applyProposals, carriedIdsOf,
  partStatesOf, verifiedOf, steeringGoalsOf, savedCardOf, standingCardOf, saveIssueOf,
} from './thesis.js';
import { KEPT_FINDINGS_MAX } from './adoptPreview.js';
import { turnShapeOf } from './thesisSchema.js';
import { questionsOf, frameOf, questionOfGoal, landedOf, stepReportOf, CHECK_FINDINGS_MAX } from './questions.js';
import {
  THESIS_QUESTIONS, QUESTION_STATES, QUESTION_MISSING, GOAL_QUESTION, PART_QUESTION, STEP_LANDED, BUILD_GOALS, THESIS_PARTS,
} from '../../../src/constants/sharedResearch.js';

const F = (findingId, kind, symbol, status, extra = {}) => ({
  findingId, kind, symbol, status, fact: `${findingId} fact`, source: { recordKind: 'retrieval', recordId: `https://x.example/${findingId}`, label: 'x.example · t', url: `https://x.example/${findingId}` },
  at: '2026-11-10T00:00:00.000Z', asOf: null, statusReason: null, supersedes: null, ...extra,
});
const BASE = [
  F('rN', 'relationship', 'NVDA', 'verified'), F('rA', 'relationship', 'AMD', 'verified'),
  F('eN', 'earnings_fact', 'NVDA', 'verified'), F('eA', 'earnings_fact', 'AMD', 'verified'),
  F('iN', 'inference', 'NVDA', 'unverified'), F('c1', 'coverage', null, 'verified'), F('c2', 'coverage', null, 'verified'),
  F('o1', 'observation', null, 'unverified'), F('v1', 'release', 'NVDA', 'verified'), F('v2', 'release', null, 'verified'),
  F('v3', 'coverage', null, 'verified'), F('v4', 'coverage', null, 'verified'), F('u1', 'coverage', null, 'unverified'),
];
const recordOf = (findings = BASE, state = 'open') => ({ researchWorkId: 'sr_s1', state, findings });
const SUPPORTED = [{ symbol: 'NVDA', relationshipFindingId: 'rN' }, { symbol: 'AMD', relationshipFindingId: 'rA' }];
const checkEx = (findingIds) => ({ who: 'partner', kind: 'step', goal: 'verify_source', findingIds, text: 'checked', at: '2026-11-29T15:00:00.000Z' });
const session = (over = {}) => ({ status: 'open', stepsUsed: 2, stepBudget: 10, entry: { kind: 'observation' }, exchanges: [], ...over });
const ctxOf = ({ findings = BASE, supported = SUPPORTED, s = session(), frame = true } = {}) => cardContextOf({ record: recordOf(findings), supported, session: s, frame });

/** A card with the given parts set; the rest unset. */
function cardWith(over = {}) {
  const c = emptyCard();
  if (over.theme !== false) c.theme = { state: 'set', value: 'AI', by: 'player_wrote', suggestion: null };
  if (over.segment) c.segment = { state: 'set', value: 'GPUs and accelerators', by: 'player_chose', findingIds: ['c1'], skipped: false, map: [{ label: 'GPUs and accelerators', line: 'The chips', findingIds: ['c1'] }, { label: 'Networking', line: 'The links', findingIds: [] }] };
  if (over.names) c.names = { state: 'set', value: over.names, by: 'player_chose', blocked: null };
  if (over.why) {
    c.why = {
      state: 'set', by: 'player_chose', shared: 'they sell accelerators to data centers',
      reasons: over.names.map((s) => ({ symbol: s, text: `${s} sells chips`, findingIds: [s === 'NVDA' ? 'eN' : 'eA'] })),
      against: over.against === undefined ? { text: 'A few buyers dominate', findingIds: ['c1'] } : over.against, proposal: null,
    };
  }
  if (over.wrongIf) c.wrongIf = { ...c.wrongIf, state: 'set', by: 'player_wrote', text: 'big buyers cut spending for two quarters', findingIds: [] };
  if (over.timeFrame) c.timeFrame = { state: 'set', by: 'player_chose', value: over.timeFrame, suggestion: null };
  return c;
}
const byId = (qs) => Object.fromEntries(qs.map((q) => [q.id, q]));
const q = (card, ctx = ctxOf()) => byId(questionsOf(card, ctx));

// ── the vocabulary ─────────────────────────────────────────────────────────────────

describe('the vocabulary (K-2, §C2)', () => {
  it('five questions in order, three states, and the two tables', () => {
    expect(THESIS_QUESTIONS).toEqual(['real', 'who', 'why', 'breaks', 'know']);
    expect(QUESTION_STATES).toEqual(['open', 'partly', 'answered']);
    expect(GOAL_QUESTION).toEqual({ verify_source: 'real', map_segments: 'who', find_names: 'who', build_why: 'why', find_against: 'breaks', direction: null });
    expect(PART_QUESTION).toEqual({ theme: 'real', segment: 'who', names: 'who', why: 'why', wrongIf: 'breaks', timeFrame: 'know' });
    expect(Object.keys(PART_QUESTION)).toEqual([...THESIS_PARTS]);
    // C7 R-4 appended segment_stale and confirm_why
    expect(QUESTION_MISSING).toEqual({ real: ['not_checked', 'no_source_found'], who: ['segment_or_names', 'names', 'no_listed_company', 'segment_stale'], why: ['reasons', 'reason_for', 'confirm_why'], breaks: ['point_against', 'wrong_if'], know: ['time_frame'] });
    expect(STEP_LANDED).toEqual(['theme_suggestion', 'segment_map', 'why_proposal', 'why_proposal_incomplete', 'point_against', 'wrong_if_options', 'time_frame_suggestion', 'pick']);
    for (const x of [THESIS_QUESTIONS, QUESTION_STATES, GOAL_QUESTION, PART_QUESTION, QUESTION_MISSING, STEP_LANDED]) expect(Object.isFrozen(x)).toBe(true);
  });
  it('BUILD_GOALS gains find_against, last', () => {
    expect(BUILD_GOALS).toEqual(['verify_source', 'map_segments', 'find_names', 'build_why', 'strengthen', 'pick', 'direction', 'find_against']);
  });
  it('each research choice names its question: the goal\'s, a strengthen or pick its part\'s, direction none', () => {
    expect(questionOfGoal({ goal: 'verify_source' })).toBe('real');
    expect(questionOfGoal({ goal: 'map_segments' })).toBe('who');
    expect(questionOfGoal({ goal: 'find_names' })).toBe('who');
    expect(questionOfGoal({ goal: 'build_why' })).toBe('why');
    expect(questionOfGoal({ goal: 'find_against' })).toBe('breaks');
    expect(questionOfGoal({ goal: 'direction' })).toBeNull();
    for (const part of THESIS_PARTS) expect(questionOfGoal({ goal: 'strengthen', part })).toBe(PART_QUESTION[part]);
    expect(questionOfGoal({ goal: 'pick', part: 'timeFrame' })).toBe('know');
    expect(questionOfGoal({ goal: 'pick', part: 'toString' })).toBeNull();
    expect(questionOfGoal({ goal: 'toString' })).toBeNull();
  });
});

// ── each question in each state (§C2) ──────────────────────────────────────────────

describe('real — is it real? (the claim check; the theme never moves it)', () => {
  it('open, not_checked: no claim check has completed — a set theme changes nothing', () => {
    expect(q(cardWith())).toMatchObject({ real: { id: 'real', n: 1, state: 'open', missing: [{ code: 'not_checked' }], check: null } });
    expect(q(cardWith({ theme: false })).real.state).toBe('open');
  });
  it('partly, no_source_found: the check completed and recorded no current Source-backed finding', () => {
    const ctx = ctxOf({ s: session({ exchanges: [checkEx(['u1', 'iN'])] }) });
    expect(q(cardWith(), ctx).real).toMatchObject({ state: 'partly', missing: [{ code: 'no_source_found' }], check: null });
    expect(q(cardWith(), ctxOf({ s: session({ exchanges: [checkEx([])] }) })).real.state).toBe('partly');
  });
  it('answered: the check recorded a current Source-backed finding — check carries at most three, and the first is the lead', () => {
    const ctx = ctxOf({ s: session({ exchanges: [checkEx(['u1', 'v1', 'v2', 'v3', 'v4'])] }) });
    expect(q(cardWith(), ctx).real).toMatchObject({ state: 'answered', missing: [], check: { findingIds: ['v1', 'v2', 'v3'], lead: 'v1' } });
    expect(CHECK_FINDINGS_MAX).toBe(3);
  });
  it('a superseded check finding no longer counts (current only)', () => {
    const findings = [...BASE, F('v9', 'release', 'NVDA', 'verified', { supersedes: 'v1' })];
    const ctx = ctxOf({ findings, s: session({ exchanges: [checkEx(['v1'])] }) });
    expect(q(cardWith(), ctx).real.state).toBe('partly');
  });
  it('C7 R-5: every completed check is read, not only the latest — an earlier check\'s Source-backed finding answers it', () => {
    const ctx = ctxOf({ s: session({ exchanges: [checkEx(['v1']), checkEx(['u1', 'v2'])] }) });
    expect(q(cardWith(), ctx).real).toMatchObject({ state: 'answered', check: { findingIds: ['v1', 'v2'], lead: 'v1' } });
    expect(q(cardWith(), ctxOf({ s: session({ exchanges: [checkEx(['u1']), checkEx(['iN'])] }) })).real.state).toBe('partly');
  });
});

describe('who — who earns from it? (the segment, the names)', () => {
  it('open, segment_or_names: nothing chosen, no map, no supported company', () => {
    expect(q(cardWith(), ctxOf({ supported: [] })).who).toEqual({ id: 'who', n: 2, state: 'open', missing: [{ code: 'segment_or_names' }] });
  });
  it('partly, segment_or_names: a segment map waits', () => {
    const c = cardWith();
    c.segment.map = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    expect(q(c, ctxOf({ supported: [] })).who).toMatchObject({ state: 'partly', missing: [{ code: 'segment_or_names' }] });
  });
  it('partly, names: the segment is set (or skipped)', () => {
    expect(q(cardWith({ segment: true }), ctxOf({ supported: [] })).who).toMatchObject({ state: 'partly', missing: [{ code: 'names' }] });
    const skipped = cardWith();
    skipped.segment = { ...skipped.segment, state: 'set', skipped: true, value: null, by: 'player_chose' };
    expect(q(skipped, ctxOf({ supported: [] })).who).toMatchObject({ state: 'partly', missing: [{ code: 'names' }] });
  });
  it('partly: a names choice waits (a supported company, or the partner\'s names pick)', () => {
    expect(q(cardWith()).who.state).toBe('partly');
    const c = cardWith();
    c.pick = { part: 'names', value: ['NVDA'], reason: 'r', findingIds: [], reasons: [], asked: false };
    expect(q(c, ctxOf({ supported: [] })).who.state).toBe('partly');
  });
  it('partly, no_listed_company: the names are stopped at the dead end', () => {
    const c = cardWith({ segment: true });
    c.names.blocked = 'no_listed_company';
    expect(q(c, ctxOf({ supported: [] })).who).toMatchObject({ state: 'partly', missing: [{ code: 'no_listed_company' }] });
  });
  it('the names hold but the chosen segment went stale: partly, never answered — the save is blocked on it (review H2)', () => {
    const card = cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'swing' });
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    const ctx = ctxOf({ findings: superseded, s: session({ exchanges: [checkEx(['v1'])] }) });
    expect(q(card, ctx).who).toEqual({ id: 'who', n: 2, state: 'partly', missing: [{ code: 'segment_stale' }] }); // C7 R-4
    const v = thesisViewOf(card, ctx);
    expect(v.ready).toBe(false);
    expect(v.answered).toBeLessThan(5);
    expect(v.nextQuestion).toBe('who');
  });
  it('answered: the names are set and supported; stale names are partly, missing names', () => {
    expect(q(cardWith({ segment: true, names: ['NVDA'] })).who).toEqual({ id: 'who', n: 2, state: 'answered', missing: [] });
    expect(q(cardWith({ segment: true, names: ['NVDA'] }), ctxOf({ supported: [] })).who).toMatchObject({ state: 'partly', missing: [{ code: 'names' }] });
  });
});

describe('why — why would it pay off? (the shared reason and each name\'s)', () => {
  it('open, reasons: no proposal, nothing set', () => {
    expect(q(cardWith({ names: ['NVDA'] })).why).toEqual({ id: 'why', n: 3, state: 'open', missing: [{ code: 'reasons' }] });
  });
  it('partly, confirm_why: a complete why proposal waits for the player\'s confirm (C7 R-4)', () => {
    const c = cardWith({ names: ['NVDA'] });
    c.why.proposal = { shared: 's', reasons: [{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }], against: null, forNames: ['NVDA'] };
    expect(q(c).why).toMatchObject({ state: 'partly', missing: [{ code: 'confirm_why' }] });
  });
  it('partly, reasons: a complete proposal the card would refuse to confirm waits for no confirm (refuter C1)', () => {
    const c = cardWith({ names: ['NVDA'] });
    c.why.proposal = { shared: 'they sell 90 percent of the chips', reasons: [{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }], against: null, forNames: ['NVDA'] };
    expect(applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf())).toEqual({ ok: false, reason: 'shared_unsupported' });
    expect(q(c).why).toMatchObject({ state: 'partly', missing: [{ code: 'reasons' }] });
  });
  it('partly, reason_for with symbols: an incomplete proposal waits', () => {
    const c = cardWith({ names: ['NVDA', 'AMD'] });
    c.why.proposal = { shared: 's', reasons: [{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }, { symbol: 'AMD', text: 't', findingIds: ['iN'] }], against: null, forNames: ['NVDA', 'AMD'] };
    expect(q(c).why).toMatchObject({ state: 'partly', missing: [{ code: 'reason_for', symbols: ['AMD'] }] });
  });
  it('partly: the set why is stale — reason_for when a name lost its reason; reasons when a reason no longer holds; a point against\'s finding changing never makes it stale (C7 R-2)', () => {
    const lost = cardWith({ names: ['NVDA', 'AMD'], why: true });
    const findings = [...BASE.filter((f) => f.findingId !== 'eA'), F('eA', 'earnings_fact', 'AMD', 'unverified')];
    expect(q(lost, ctxOf({ findings })).why).toMatchObject({ state: 'partly', missing: [{ code: 'reason_for', symbols: ['AMD'] }] });
    // NVDA keeps one holding reason, but its second rests on a finding since superseded
    const twoReasons = cardWith({ names: ['NVDA'], why: true });
    twoReasons.why.reasons.push({ symbol: 'NVDA', text: 'NVDA ships the chips', findingIds: ['v1'] });
    const reasonGone = [...BASE, F('v8', 'release', 'NVDA', 'verified', { supersedes: 'v1' })];
    expect(q(twoReasons, ctxOf({ findings: reasonGone })).why).toMatchObject({ state: 'partly', missing: [{ code: 'reasons' }] });
    // C7 R-2: only the point against's finding changed — the why still holds; `breaks` names the point against
    const againstGone = cardWith({ names: ['NVDA'], why: true });
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    expect(q(againstGone, ctxOf({ findings: superseded })).why).toEqual({ id: 'why', n: 3, state: 'answered', missing: [] });
    expect(q(againstGone, ctxOf({ findings: superseded })).breaks.missing).toContainEqual({ code: 'point_against' });
  });
  it('answered: the why is set and holds', () => {
    expect(q(cardWith({ names: ['NVDA'], why: true })).why).toEqual({ id: 'why', n: 3, state: 'answered', missing: [] });
  });
});

describe('breaks — what could break it? (the point against, the wrong-if)', () => {
  it('open, point_against and wrong_if: neither holds, no options wait', () => {
    expect(q(cardWith({ names: ['NVDA'] })).breaks).toEqual({ id: 'breaks', n: 4, state: 'open', missing: [{ code: 'point_against' }, { code: 'wrong_if' }] });
  });
  it('partly: wrong-if options wait', () => {
    const c = cardWith({ names: ['NVDA'] });
    c.wrongIf.options = [{ text: 'buyers stop', findingIds: [] }];
    expect(q(c).breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }, { code: 'wrong_if' }] });
  });
  it('partly: exactly one holds — the point against only, or the wrong-if only', () => {
    expect(q(cardWith({ names: ['NVDA'], why: true })).breaks).toMatchObject({ state: 'partly', missing: [{ code: 'wrong_if' }] });
    expect(q(cardWith({ names: ['NVDA'], why: true, against: null, wrongIf: true })).breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }] });
  });
  it('a point against whose finding is no longer current does not count', () => {
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    expect(q(cardWith({ names: ['NVDA'], why: true, wrongIf: true }), ctxOf({ findings: superseded })).breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }] });
  });
  it('answered: the wrong-if is set and the why has a point against', () => {
    expect(q(cardWith({ names: ['NVDA'], why: true, wrongIf: true })).breaks).toEqual({ id: 'breaks', n: 4, state: 'answered', missing: [] });
  });
});

describe('know — how and when will we know? (the checkpoint, the time frame)', () => {
  it('open, time_frame; no checkpoint until the names are set', () => {
    expect(q(cardWith()).know).toEqual({ id: 'know', n: 5, state: 'open', missing: [{ code: 'time_frame' }], checkpoint: null });
  });
  it('partly: a time frame is suggested (a suggestion, or an asked pick)', () => {
    const c = cardWith({ names: ['NVDA'] });
    c.timeFrame.suggestion = { value: 'positional', reason: 'r' };
    expect(q(c).know).toMatchObject({ state: 'partly', missing: [{ code: 'time_frame' }] });
  });
  it('answered, with the checkpoint: the names\' next results — no date (N-14)', () => {
    expect(q(cardWith({ names: ['NVDA', 'AMD'], timeFrame: 'swing' })).know).toEqual({
      id: 'know', n: 5, state: 'answered', missing: [], checkpoint: { kind: 'next_results', symbols: ['NVDA', 'AMD'] },
    });
  });
});

// ── answered, nextQuestion ──────────────────────────────────────────────────────────

describe('answered and nextQuestion (§C2)', () => {
  it('answered counts the questions answered — never the part states', () => {
    // two parts set (theme, segment) and nothing answered: the view's `filled` is 2, `answered` 0
    const c = cardWith({ segment: true });
    const ctx = ctxOf({ supported: [] });
    const v = thesisViewOf(c, ctx);
    expect(v.filled).toBe(2);
    expect(v.answered).toBe(0);
    expect(frameOf(questionsOf(c, ctx)).answered).toBe(0);
    // every question answered: five; the six parts set
    const all = cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'positional' });
    const checked = ctxOf({ s: session({ exchanges: [checkEx(['v1'])] }) });
    expect(thesisViewOf(all, checked)).toMatchObject({ filled: 6, answered: 5, nextQuestion: null });
  });
  it('C7 R-1: the first question not answered that something on offer can move — a research choice of its question, or a free choice of its part', () => {
    const qs = [{ id: 'real', state: 'answered' }, { id: 'who', state: 'partly' }, { id: 'why', state: 'open' }];
    expect(frameOf(qs, { research: [{ goal: 'build_why', question: 'why' }], free: [] })).toEqual({ answered: 1, nextQuestion: 'why' });
    expect(frameOf(qs, { research: [{ goal: 'build_why', question: 'why' }], free: [{ op: 'set', part: 'names' }] })).toEqual({ answered: 1, nextQuestion: 'who' });
    expect(frameOf(qs, { research: [{ goal: 'map_segments', question: 'who' }], free: [] }).nextQuestion).toBe('who');
    expect(frameOf([{ id: 'real', state: 'answered' }, { id: 'who', state: 'answered' }], { research: [{ goal: 'map_segments', question: 'who' }] })).toEqual({ answered: 2, nextQuestion: null });
  });
  it('C7 R-1: a clear never counts, nor the theme\'s free choices, nor a direction; null when nothing qualifies', () => {
    const qs = [{ id: 'real', state: 'open' }, { id: 'who', state: 'partly' }, { id: 'why', state: 'open' }];
    expect(frameOf(qs, { research: [{ goal: 'direction', question: null }], free: [{ op: 'clear', part: 'segment' }, { op: 'set', part: 'theme' }, { op: 'confirm', part: 'theme' }] }).nextQuestion).toBeNull();
    expect(frameOf(qs).nextQuestion).toBeNull();
    expect(frameOf(qs, { free: [{ op: 'clear', part: 'why' }, { op: 'confirm', part: 'why' }] }).nextQuestion).toBe('why');
  });
  it('a real whose check has run is never suggested again — partly included, even with the check on offer (C7 R-1, R-5)', () => {
    const research = [{ goal: 'verify_source', question: 'real' }, { goal: 'build_why', question: 'why' }];
    expect(frameOf([{ id: 'real', state: 'partly' }, { id: 'who', state: 'answered' }, { id: 'why', state: 'partly' }], { research }).nextQuestion).toBe('why');
    expect(frameOf([{ id: 'real', state: 'partly' }, { id: 'who', state: 'answered' }], { research }).nextQuestion).toBeNull();
    expect(frameOf([{ id: 'real', state: 'open' }, { id: 'who', state: 'open' }], { research }).nextQuestion).toBe('real');
  });
  it('C7 R-1 (Q-1): after a map lands on own words, with no names yet, the next question is "who", never "why"', () => {
    const c = cardWith({ theme: false });
    c.segment.map = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    const v = thesisViewOf(c, ctxOf({ supported: [], s: session({ exchanges: [checkEx(['v1'])] }) }));
    expect(byId(v.questions).why.state).toBe('open');
    expect(v.nextQuestion).toBe('who');
    // nothing on offer moves a question: a closed investigation suggests none
    expect(thesisViewOf(c, ctxOf({ supported: [], s: session({ status: 'completed' }) })).nextQuestion).toBeNull();
  });
  it('an own-words run: real first, then who, why, breaks, know as each is answered', () => {
    const steps = [];
    const read = (card, s = session()) => { const v = thesisViewOf(card, ctxOf({ s })); steps.push([v.nextQuestion, v.answered]); return v; };
    read(cardWith({ theme: false }), session()); // fresh: the claim check is open
    const checked = session({ exchanges: [checkEx(['v1'])] });
    read(cardWith({ theme: false }), checked); // checked: who is partly — a supported company waits to be chosen (C7 R-1)
    read(cardWith({ segment: true, names: ['NVDA'] }), checked);
    read(cardWith({ segment: true, names: ['NVDA'], why: true, against: null }), checked);
    read(cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true }), checked);
    read(cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'longterm' }), checked);
    expect(steps).toEqual([['real', 0], ['who', 1], ['why', 2], ['breaks', 3], ['know', 4], [null, 5]]);
  });
  it('a story run: real while the source check gates, and a check that found nothing never comes back', () => {
    const story = (exchanges = []) => session({ entry: { kind: 'item' }, exchanges });
    const fresh = thesisViewOf(emptyCard(), ctxOf({ s: story(), supported: [] }));
    expect([fresh.nextQuestion, fresh.answered]).toEqual(['real', 0]);
    expect(fresh.choices.research.map((g) => g.goal)).toEqual(['verify_source', 'direction']);
    const empty = thesisViewOf(emptyCard(), ctxOf({ s: story([checkEx([])]), supported: [] }));
    expect(byId(empty.questions).real.state).toBe('partly');
    expect(empty.nextQuestion).toBe('who');
  });
  it('an older builder session (no claim check, no question, no report) reads with the switch on', () => {
    const older = { status: 'open', stepsUsed: 4, stepBudget: 10, entry: { kind: 'observation' }, exchanges: [{ who: 'player', kind: 'observation', text: 'I want to play AI', at: '2026-11-18T10:00:00.000Z' }, { who: 'partner', kind: 'step', goal: 'map_segments', stepId: 's1', text: 'map', at: '2026-11-18T10:01:00.000Z' }] };
    const v = thesisViewOf(cardWith({ segment: true, names: ['NVDA'], why: true }), cardContextOf({ record: recordOf(), supported: SUPPORTED, session: older, frame: true }));
    expect(v.questions.map((x) => [x.id, x.state])).toEqual([['real', 'open'], ['who', 'answered'], ['why', 'answered'], ['breaks', 'partly'], ['know', 'open']]);
    expect([v.answered, v.nextQuestion]).toEqual([2, 'real']);
  });
});

describe('C7 R-4: no partly state reads `missing: []` — swept across the fixtures', () => {
  it('every partly question names what is missing; every answered one names nothing; every open one names something', () => {
    const map2 = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    const withMap = () => { const c = cardWith({ theme: false }); c.segment.map = map2; return c; };
    const proposalCard = (reasons, names = ['NVDA']) => { const c = cardWith({ names }); c.why.proposal = { shared: 's', reasons, against: null, forNames: names }; return c; };
    const deadEnd = () => { const c = cardWith({ segment: true }); c.names.blocked = 'no_listed_company'; return c; };
    const optionsWait = () => { const c = cardWith({ names: ['NVDA'], why: true, against: null }); c.wrongIf.options = [{ text: 'buyers stop', findingIds: ['c2'] }]; return c; };
    const suggested = () => { const c = cardWith({ names: ['NVDA'] }); c.timeFrame.suggestion = { value: 'swing', reason: 'r' }; return c; };
    const namesPick = () => { const c = cardWith(); c.pick = { part: 'names', value: ['NVDA'], reason: 'r', findingIds: [], reasons: [], asked: false }; return c; };
    const keptAgainst = () => applyCardOp(cardWith({ names: ['NVDA'], why: true }), { op: 'clear', part: 'why' }, ctxOf()).card;
    const cards = [
      emptyCard(), cardWith(), cardWith({ theme: false }), withMap(), cardWith({ segment: true }), deadEnd(), namesPick(),
      cardWith({ names: ['NVDA'] }), cardWith({ segment: true, names: ['NVDA', 'AMD'] }),
      proposalCard([{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }]),
      proposalCard([{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }, { symbol: 'AMD', text: 't', findingIds: ['iN'] }], ['NVDA', 'AMD']),
      cardWith({ names: ['NVDA'], why: true }), cardWith({ names: ['NVDA', 'AMD'], why: true }), cardWith({ names: ['NVDA'], why: true, against: null }),
      optionsWait(), suggested(), keptAgainst(),
      cardWith({ names: ['NVDA'], why: true, wrongIf: true }), cardWith({ names: ['NVDA'], why: true, against: null, wrongIf: true }),
      cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'swing' }),
    ];
    const sup = (id) => F(`${id}x`, 'coverage', null, 'verified', { supersedes: id });
    const contexts = [
      ctxOf(), ctxOf({ supported: [] }), ctxOf({ supported: [SUPPORTED[0]] }),
      ctxOf({ findings: [...BASE, sup('c1')] }), ctxOf({ findings: [...BASE, sup('c2')] }), ctxOf({ findings: [...BASE, sup('eA')] }), ctxOf({ findings: [...BASE, sup('eN')] }),
      ctxOf({ s: session({ exchanges: [checkEx([])] }) }), ctxOf({ s: session({ exchanges: [checkEx(['v1'])] }) }),
      ctxOf({ findings: [...BASE, sup('v1')], s: session({ exchanges: [checkEx(['v1'])] }) }),
      ctxOf({ s: session({ entry: { kind: 'item' } }) }), ctxOf({ s: session({ status: 'completed' }) }),
    ];
    let partly = 0;
    for (const [i, card] of cards.entries()) {
      for (const [j, ctx] of contexts.entries()) {
        for (const x of questionsOf(card, ctx)) {
          const where = `card ${i}, context ${j}, ${x.id}`;
          if (x.state === 'partly') { partly += 1; expect(x.missing.length, where).toBeGreaterThan(0); }
          if (x.state === 'answered') expect(x.missing, where).toEqual([]);
          if (x.state === 'open') expect(x.missing.length, where).toBeGreaterThan(0);
          for (const m of x.missing) expect(QUESTION_MISSING[x.id], where).toContain(m.code);
        }
      }
    }
    expect(partly).toBeGreaterThan(50); // the sweep reaches the partly states it is about
  });
});

// ── the view, on and off (N-2, N-4) ─────────────────────────────────────────────────

describe('the view carries the frame only while the switch is on (N-2, N-4)', () => {
  const c = cardWith({ segment: true, names: ['NVDA'], why: true });
  it('off (or a context built without it): today\'s keys exactly, no question on a research choice', () => {
    const off = thesisViewOf(c, ctxOf({ frame: false }));
    const bare = thesisViewOf(c, cardContextOf({ record: recordOf(), supported: SUPPORTED, session: session() }));
    for (const v of [off, bare]) {
      expect(Object.keys(v)).toEqual(['schemaVersion', 'rev', 'parts', 'pick', 'filled', 'saveIssue', 'ready', 'blockers', 'sentence', 'dependents', 'choices']);
      for (const g of v.choices.research) expect(Object.keys(g)).not.toContain('question');
    }
    expect(JSON.stringify(off)).toBe(JSON.stringify(bare));
  });
  it('on: the same keys, then questions, answered and nextQuestion; every research choice names its question', () => {
    const on = thesisViewOf(c, ctxOf());
    const off = thesisViewOf(c, ctxOf({ frame: false }));
    expect(Object.keys(on)).toEqual([...Object.keys(off), 'questions', 'answered', 'nextQuestion']);
    for (const k of Object.keys(off)) if (k !== 'choices') expect(on[k], k).toEqual(off[k]);
    expect(on.choices.free).toEqual(off.choices.free);
    expect(on.choices.research.map((g) => g.question)).toEqual(on.choices.research.map((g) => questionOfGoal(g)));
    expect(on.choices.research.find((g) => g.goal === 'direction').question).toBeNull();
    expect(on.questions.map((x) => x.id)).toEqual([...THESIS_QUESTIONS]);
    expect(on.questions.map((x) => x.n)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('N-5: readiness is today\'s for every card, switch on or off — and never reads the questions', () => {
  const cards = [
    ['empty', emptyCard()],
    ['names only', cardWith({ names: ['NVDA'] })],
    ['ready, no point against, the claim check open', cardWith({ names: ['NVDA'], why: true, against: null, wrongIf: true, timeFrame: 'positional' })],
    ['ready, everything answered', cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'swing' })],
    ['a stale segment', (() => { const x = cardWith({ segment: true, names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'swing' }); x.segment.findingIds = ['gone']; return x; })()],
  ];
  it.each(cards)('%s', (_, card) => {
    const on = ctxOf();
    const off = ctxOf({ frame: false });
    expect(readinessOf(card, on)).toEqual(readinessOf(card, off));
    expect(thesisViewOf(card, on).ready).toBe(thesisViewOf(card, off).ready);
    expect(thesisViewOf(card, on).blockers).toEqual(thesisViewOf(card, off).blockers);
  });
  it('a ready card with the claim check open and no point against is ready: the readiness check names them, they cost nothing to save', () => {
    const card = cardWith({ names: ['NVDA'], why: true, against: null, wrongIf: true, timeFrame: 'positional' });
    const v = thesisViewOf(card, ctxOf());
    expect(v.ready).toBe(true);
    expect(byId(v.questions).real.state).toBe('open');
    expect(byId(v.questions).breaks).toMatchObject({ state: 'partly', missing: [{ code: 'point_against' }] });
  });
});

// ── the offers (N-6, N-7) ────────────────────────────────────────────────────────────

const goals = (card, ctx) => offeredGoalsOf(card, ctx).map((g) => (g.part ? `${g.goal}:${g.part}` : g.goal));

describe('N-6: own words get a claim check — offered first until one completes, beside the rest, gating nothing', () => {
  it('on: verify_source first, then every goal today offers', () => {
    const card = cardWith({ theme: false });
    expect(goals(card, ctxOf())).toEqual(['verify_source', ...goals(card, ctxOf({ frame: false }))]);
    expect(goals(card, ctxOf())).toContain('map_segments');
    expect(isGoalOffered(card, ctxOf(), { goal: 'map_segments' })).toBe(true);
  });
  it('C7 R-5: it stays on offer while `real` is not answered — a check with no Source-backed finding leaves it; a sourced one takes it off', () => {
    expect(goals(cardWith(), ctxOf({ s: session({ exchanges: [checkEx([])] }) }))[0]).toBe('verify_source');
    expect(goals(cardWith(), ctxOf({ s: session({ exchanges: [checkEx(['u1', 'iN'])] }) }))[0]).toBe('verify_source');
    expect(goals(cardWith(), ctxOf({ s: session({ exchanges: [checkEx(['v1'])] }) }))).not.toContain('verify_source');
    // corrected since: the sourced finding superseded, so `real` is not answered and the check is offered again
    const corrected = [...BASE, F('v9', 'release', 'NVDA', 'verified', { supersedes: 'v1' })];
    expect(goals(cardWith(), ctxOf({ findings: corrected, s: session({ exchanges: [checkEx(['v1'])] }) }))[0]).toBe('verify_source');
  });
  it('C7 R-5: on a story or a drop, unchanged — once one has completed it is never offered again', () => {
    for (const kind of ['item', 'signaldrop']) {
      expect(goals(cardWith(), ctxOf({ s: session({ entry: { kind }, exchanges: [checkEx([])] }) }))).not.toContain('verify_source');
    }
  });
  it('off: never offered on own words', () => {
    expect(goals(cardWith(), ctxOf({ frame: false }))).not.toContain('verify_source');
  });
  it('a story\'s and a drop\'s gate is unchanged, on and off: the only research goal until checked', () => {
    for (const kind of ['item', 'signaldrop']) {
      for (const frame of [true, false]) {
        expect(goals(emptyCard(), ctxOf({ s: session({ entry: { kind } }), frame }))).toEqual(['verify_source', 'direction']);
      }
      const checked = session({ entry: { kind }, exchanges: [checkEx(['v1'])] });
      expect(goals(cardWith({ theme: false }), ctxOf({ s: checked }))).toEqual(goals(cardWith({ theme: false }), ctxOf({ s: checked, frame: false })));
    }
  });
});

describe('N-7: find_against — offered when the names and the why are set and the why has no point against', () => {
  const ready = (against = null) => cardWith({ names: ['NVDA'], why: true, against });
  it('offered after build_why\'s place, before strengthen', () => {
    const g = goals(ready(), ctxOf());
    expect(g).toContain('find_against');
    expect(g.indexOf('find_against')).toBeLessThan(g.indexOf('strengthen:theme'));
  });
  it('not while the why is unset (a proposal waiting included), nor once it has a point against, nor with the switch off', () => {
    const waiting = cardWith({ names: ['NVDA'] });
    waiting.why.proposal = { shared: 's', reasons: [{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }], against: null, forNames: ['NVDA'] };
    expect(goals(waiting, ctxOf())).not.toContain('find_against');
    expect(goals(cardWith({ names: ['NVDA'] }), ctxOf())).not.toContain('find_against');
    expect(goals(ready({ text: 'A few buyers dominate', findingIds: ['c1'] }), ctxOf())).not.toContain('find_against');
    expect(goals(ready(), ctxOf({ frame: false }))).not.toContain('find_against');
  });
  it('offered when the stored point against no longer stands (its finding superseded): the view, the offer and the landing agree (review F2b)', () => {
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    const card = ready({ text: 'A few buyers dominate', findingIds: ['c1'] });
    const ctx = ctxOf({ findings: superseded });
    expect(goals(card, ctx)).toContain('find_against');
    expect(byId(thesisViewOf(card, ctx).questions).breaks.missing).toContainEqual({ code: 'point_against' });
    const next = applyProposals(card, { goal: 'find_against', part: null, themeSuggestion: null, map: null, why: null, wrongIfOptions: null, timeFrame: null, pick: null, against: { text: 'Big buyers design their own chips', findingIds: ['c2'], forNames: ['NVDA'] } }, ctx);
    expect(next.why.against).toEqual({ text: 'Big buyers design their own chips', findingIds: ['c2'] });
    // C7 R-2: the stale one never made the why stale, and the view shows none
    expect(partStatesOf(card, ctx).why).toBe('set');
    expect(thesisViewOf(card, ctx).parts.why.against).toBeNull();
    expect(partStatesOf(next, ctx).why).toBe('set');
    for (const k of ['state', 'by', 'shared', 'reasons']) expect(next.why[k], k).toEqual(card.why[k]);
  });
  it('direction is never asked as own words\' claim check (N-6, review F3): steeringGoalsOf leaves it out', () => {
    const card = cardWith({ theme: false });
    expect(goals(card, ctxOf())[0]).toBe('verify_source');
    expect(steeringGoalsOf(card, ctxOf()).map((g) => g.goal)).toEqual(['map_segments', 'direction']);
    expect(turnShapeOf({ goal: 'direction' }, steeringGoalsOf(card, ctxOf()))).toEqual({ goal: 'map_segments', part: null });
    const story = session({ entry: { kind: 'item' } });
    expect(steeringGoalsOf(emptyCard(), ctxOf({ s: story }))).toEqual(offeredGoalsOf(emptyCard(), ctxOf({ s: story })));
    expect(steeringGoalsOf(card, ctxOf({ frame: false }))).toEqual(offeredGoalsOf(card, ctxOf({ frame: false })));
  });
  it('on a story, under the same condition once verified', () => {
    const s = session({ entry: { kind: 'item' }, exchanges: [checkEx(['v1'])] });
    expect(goals(ready(), ctxOf({ s }))).toContain('find_against');
    expect(goals(ready(), ctxOf({ s: session({ entry: { kind: 'item' } }) }))).toEqual(['verify_source', 'direction']);
  });
  it('never when the investigation is closed or out of steps', () => {
    expect(offeredGoalsOf(ready(), ctxOf({ s: session({ stepsUsed: 10 }) }))).toEqual([]);
    expect(offeredGoalsOf(ready(), ctxOf({ s: session({ status: 'completed' }) }))).toEqual([]);
  });
});

// ── the point against lands (N-8, N-9) ─────────────────────────────────────────────

describe('N-8: find_against lands the point against and sets nothing', () => {
  const against = { text: 'Big buyers design their own chips', findingIds: ['c2'], forNames: ['NVDA'] };
  const p = (over = {}) => ({ goal: 'find_against', part: null, themeSuggestion: null, map: null, why: null, wrongIfOptions: null, timeFrame: null, pick: null, against, ...over });
  it('a sourced one lands on the set why; nothing else on the why moves — state, by, shared, reasons', () => {
    const card = cardWith({ names: ['NVDA'], why: true, against: null });
    const next = applyProposals(card, p(), ctxOf());
    expect(next.why.against).toEqual({ text: against.text, findingIds: ['c2'] });
    const { against: _a, ...rest } = next.why;
    const { against: _b, ...was } = card.why;
    expect(rest).toEqual(was);
    expect(next.why.by).toBe('player_chose');
    for (const part of ['theme', 'segment', 'names', 'wrongIf', 'timeFrame']) expect(next[part]).toEqual(card[part]);
    expect(partStatesOf(next, ctxOf())).toEqual(partStatesOf(card, ctxOf()));
    expect(next.rev).toBe(card.rev + 1);
  });
  it('a why that already has one keeps its own (dropped)', () => {
    const card = cardWith({ names: ['NVDA'], why: true });
    expect(applyProposals(card, p(), ctxOf()).why.against).toEqual(card.why.against);
  });
  it('a names change in flight drops it', () => {
    const card = cardWith({ names: ['AMD'], why: true, against: null });
    expect(applyProposals(card, p(), ctxOf()).why.against).toBeNull();
  });
  it('a why cleared in flight drops it', () => {
    const card = cardWith({ names: ['NVDA'] });
    expect(applyProposals(card, p(), ctxOf()).why.against).toBeNull();
  });
  it('no card op confirms or removes it: confirm and set on the why need a proposal, and clearing the why clears the whole why', () => {
    const card = applyProposals(cardWith({ names: ['NVDA'], why: true, against: null }), p(), ctxOf());
    expect(applyCardOp(card, { op: 'confirm', part: 'why' }, ctxOf())).toEqual({ ok: false, reason: 'no_suggestion' });
    expect(applyCardOp(card, { op: 'set', part: 'why', value: { keep: [0] } }, ctxOf())).toEqual({ ok: false, reason: 'no_suggestion' });
  });
  it('C7 R-2: a point against that no longer stands is absent everywhere — not stale, not blocking the save, not on the saved card (the switch on)', () => {
    const card = cardWith({ names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'positional', against: { text: 'A few buyers dominate', findingIds: ['c1'] } });
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    const on = ctxOf({ findings: superseded });
    const off = ctxOf({ findings: superseded, frame: false });
    expect(readinessOf(card, on)).toEqual({ ready: true, blockers: [] });
    expect(readinessOf(card, off)).toEqual({ ready: false, blockers: [{ part: 'why', state: 'stale' }] }); // off: today's rule
    const v = thesisViewOf(card, on);
    expect(v.parts.why).toMatchObject({ state: 'set', against: null });
    expect(byId(v.questions).breaks.missing).toContainEqual({ code: 'point_against' });
    expect(goals(card, on)).toContain('find_against');
    expect(carriedIdsOf(card, on)).not.toContain('c1');
    const savedOn = savedCardOf(standingCardOf(card, on), { watchlistId: 'w', sessionId: 's', researchWorkId: 'r', statement: 'x', carried: [], savedAt: 't' });
    const savedPlain = savedCardOf(card, { watchlistId: 'w', sessionId: 's', researchWorkId: 'r', statement: 'x', carried: [], savedAt: 't' });
    expect(savedOn.why.against).toBeNull();
    expect(Object.keys(savedOn)).toEqual(Object.keys(savedPlain));
    expect(Object.keys(savedOn.why)).toEqual(Object.keys(savedPlain.why));
    expect(savedOn.schemaVersion).toBe(1);
    // a point against that stands, and the switch off, leave the card itself
    expect(standingCardOf(card, ctxOf())).toBe(card);
    expect(standingCardOf(card, off)).toBe(card);
  });
  it('C7 R-2 (refuter A1): a point against with one of its findings corrected carries none of them — and never pushes the save past the cap', () => {
    const many = Array.from({ length: KEPT_FINDINGS_MAX - 1 }, (_, i) => F(`k${i + 1}`, 'earnings_fact', 'NVDA', 'verified'));
    const findings = [...BASE, ...many, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    const card = cardWith({ names: ['NVDA'], why: true, wrongIf: true, timeFrame: 'positional', against: { text: 'A few buyers dominate', findingIds: ['c1', 'c2'] } });
    card.why.reasons = [{ symbol: 'NVDA', text: 'NVDA sells chips', findingIds: many.map((f) => f.findingId) }];
    const on = ctxOf({ findings });
    const off = ctxOf({ findings, frame: false });
    expect(carriedIdsOf(card, on)).not.toContain('c2');
    expect(carriedIdsOf(card, on)).toHaveLength(KEPT_FINDINGS_MAX);
    expect(carriedIdsOf(card, off)).toContain('c2'); // off: today's carried set
    expect(readinessOf(card, on).ready).toBe(true);
    expect(saveIssueOf(card, on)).toBeNull();
    expect(thesisViewOf(card, on).saveIssue).toBeNull();
    expect(saveIssueOf(card, off)).toMatchObject({ code: 'too_many_evidence_refs' });
  });
  it('C7 R-2 (refuter A2): a waiting why proposal\'s point against that no longer stands is absent from the view too', () => {
    const card = cardWith({ names: ['NVDA'] });
    card.why.proposal = { shared: 'they sell the chips', reasons: [{ symbol: 'NVDA', text: 'chips', findingIds: ['eN'] }], against: { text: 'A few buyers dominate', findingIds: ['c1'] }, forNames: ['NVDA'] };
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    expect(thesisViewOf(card, ctxOf({ findings: superseded })).parts.why.proposal.against).toBeNull();
    expect(thesisViewOf(card, ctxOf()).parts.why.proposal.against).toEqual({ text: 'A few buyers dominate', findingIds: ['c1'] });
    expect(thesisViewOf(card, ctxOf({ findings: superseded, frame: false })).parts.why.proposal.against).toEqual({ text: 'A few buyers dominate', findingIds: ['c1'] });
    expect(Object.keys(thesisViewOf(card, ctxOf({ findings: superseded })).parts.why.proposal)).toEqual(Object.keys(thesisViewOf(card, ctxOf({ findings: superseded, frame: false })).parts.why.proposal));
  });
  it('C7 R-6: a why cleared by itself keeps its current point against; a confirm then puts it back on the why; a names change drops it', () => {
    const card = cardWith({ names: ['NVDA'], why: true, against: { text: 'Big buyers design their own chips', findingIds: ['c2'] } });
    card.why.proposal = { shared: 'they sell the chips', reasons: [{ symbol: 'NVDA', text: 'chips', findingIds: ['eN'] }], against: null, forNames: ['NVDA'] };
    const changed = applyCardOp(card, { op: 'clear', part: 'why' }, ctxOf());
    expect(changed.ok).toBe(true);
    expect(changed.card.why).toMatchObject({ state: 'unset', reasons: [], against: { text: 'Big buyers design their own chips', findingIds: ['c2'] } });
    const again = applyCardOp(changed.card, { op: 'confirm', part: 'why' }, ctxOf());
    expect(again.card.why).toMatchObject({ state: 'set', shared: 'they sell the chips', against: { text: 'Big buyers design their own chips', findingIds: ['c2'] } });
    // a names change clears the why with it
    expect(applyCardOp(changed.card, { op: 'set', part: 'names', value: ['AMD'] }, ctxOf()).card.why.against).toBeNull();
    expect(applyCardOp(card, { op: 'clear', part: 'names' }, ctxOf()).card.why.against).toBeNull();
    // not current: not kept; the switch off: today's rule, the cleared why loses it
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c2' })];
    expect(applyCardOp(card, { op: 'clear', part: 'why' }, ctxOf({ findings: superseded })).card.why.against).toBeNull();
    expect(applyCardOp(card, { op: 'clear', part: 'why' }, ctxOf({ frame: false })).card.why.against).toBeNull();
  });
  it('the save carries its findings', () => {
    const card = applyProposals(cardWith({ names: ['NVDA'], why: true, against: null, wrongIf: true, timeFrame: 'positional' }), p(), ctxOf());
    expect(carriedIdsOf(card, ctxOf())).toContain('c2');
  });
});

// ── a confirm keeps the point against (N-10) ───────────────────────────────────────

describe('N-10: a confirm never loses a point against (the switch on)', () => {
  const setWhyWithAgainst = (againstIds = ['c2']) => {
    const c = cardWith({ names: ['NVDA'], why: true, against: { text: 'Big buyers design their own chips', findingIds: againstIds } });
    return c;
  };
  const revised = (against) => ({ shared: 'they sell the chips data centers buy', reasons: [{ symbol: 'NVDA', text: 'Data centers are most of its sales', findingIds: ['eN'] }], against, forNames: ['NVDA'] });
  it('the proposal has one: the proposal\'s is kept', () => {
    const c = setWhyWithAgainst();
    c.why.proposal = revised({ text: 'Rivals win orders', findingIds: ['c1'] });
    const out = applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf());
    expect(out.card.why.against).toEqual({ text: 'Rivals win orders', findingIds: ['c1'] });
  });
  it('the player\'s `set` (keeping reasons) keeps the card\'s too: the player can neither confirm nor remove it (N-8; review F1)', () => {
    const c = setWhyWithAgainst();
    c.why.proposal = revised(null);
    const out = applyCardOp(c, { op: 'set', part: 'why', value: { keep: [0] } }, ctxOf());
    expect(out.ok).toBe(true);
    expect(out.card.why).toMatchObject({ by: 'player_chose', against: { text: 'Big buyers design their own chips', findingIds: ['c2'] } });
    // off, today's rule: the proposal's (none)
    expect(applyCardOp(c, { op: 'set', part: 'why', value: { keep: [0] } }, ctxOf({ frame: false })).card.why.against).toBeNull();
  });
  it('it has none and the card\'s is current: the card\'s stays', () => {
    const c = setWhyWithAgainst();
    c.why.proposal = revised(null);
    expect(applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf()).card.why.against).toEqual({ text: 'Big buyers design their own chips', findingIds: ['c2'] });
    // off, today's rule: the proposal's (none)
    expect(applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf({ frame: false })).card.why.against).toBeNull();
  });
  it('it has none and the card\'s is stale: none', () => {
    const c = setWhyWithAgainst();
    c.why.proposal = revised(null);
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c2' })];
    expect(applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf({ findings: superseded })).card.why.against).toBeNull();
  });
  it('the proposal\'s is stale and the card\'s current: the card\'s stays', () => {
    const c = setWhyWithAgainst();
    c.why.proposal = revised({ text: 'Rivals win orders', findingIds: ['c1'] });
    const superseded = [...BASE, F('c9', 'coverage', null, 'verified', { supersedes: 'c1' })];
    expect(applyCardOp(c, { op: 'confirm', part: 'why' }, ctxOf({ findings: superseded })).card.why.against).toEqual({ text: 'Big buyers design their own chips', findingIds: ['c2'] });
  });
});

// ── the step's report (N-13) ─────────────────────────────────────────────────────────

describe('N-13: the step report, from the card before and after — built by code', () => {
  const findings = [F('n1', 'relationship', 'NVDA', 'unverified'), F('n2', 'release', 'NVDA', 'verified'), F('n3', 'coverage', null, 'verified')];
  it('added: how many, how many Source-backed, and the first Source-backed one as the lead — never an unverified one', () => {
    const r = stepReportOf({ goal: 'map_segments', findings, before: emptyCard(), after: emptyCard(), ctx: ctxOf() });
    expect(r).toEqual({ question: 'who', added: { findings: 3, sourceBacked: 2, leadFindingId: 'n2' }, landed: [] });
    expect(stepReportOf({ goal: 'map_segments', findings: [findings[0]], before: emptyCard(), after: emptyCard(), ctx: ctxOf() }).added).toEqual({ findings: 1, sourceBacked: 0, leadFindingId: null });
  });
  it('landed, each code: a theme suggestion, a map, a why proposal (complete and incomplete), a point against, options, a time-frame suggestion, a pick and its part', () => {
    const before = cardWith({ names: ['NVDA', 'AMD'], theme: false });
    const after = structuredClone(before);
    after.theme.suggestion = 'AI chips';
    after.segment.map = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    after.why.proposal = { shared: 's', reasons: [{ symbol: 'NVDA', text: 't', findingIds: ['eN'] }], against: null, forNames: ['NVDA', 'AMD'] };
    after.wrongIf.options = [{ text: 'buyers stop', findingIds: [] }];
    after.timeFrame.suggestion = { value: 'positional', reason: 'r' };
    after.pick = { part: 'wrongIf', value: 'buyers stop', reason: 'r', findingIds: [], reasons: [], asked: false };
    expect(landedOf(before, after, ctxOf())).toEqual([
      { code: 'theme_suggestion' }, { code: 'segment_map' }, { code: 'why_proposal_incomplete' }, { code: 'wrong_if_options' }, { code: 'time_frame_suggestion' }, { code: 'pick', part: 'wrongIf' },
    ]);
    const complete = structuredClone(after);
    complete.why.proposal.reasons.push({ symbol: 'AMD', text: 't', findingIds: ['eA'] });
    expect(landedOf(before, complete, ctxOf())[2]).toEqual({ code: 'why_proposal' });
    const w = cardWith({ names: ['NVDA'], why: true, against: null });
    const withAgainst = structuredClone(w);
    withAgainst.why.against = { text: 'x', findingIds: ['c2'] };
    expect(landedOf(w, withAgainst, ctxOf())).toEqual([{ code: 'point_against' }]);
    for (const l of landedOf(before, after, ctxOf())) expect(STEP_LANDED).toContain(l.code);
  });
  it('what did not change is not landed: the same map again, the pick removed', () => {
    const before = cardWith();
    before.segment.map = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    before.pick = { part: 'segment', value: 'A', reason: 'r', findingIds: [], reasons: [], asked: false };
    const after = structuredClone(before);
    after.pick = null;
    expect(landedOf(before, after, ctxOf())).toEqual([]);
  });
  it('an asked time-frame pick reports the pick, not its own copy as a suggestion', () => {
    const before = cardWith({ names: ['NVDA'], why: true });
    const after = structuredClone(before);
    after.pick = { part: 'timeFrame', value: 'swing', reason: 'Short', findingIds: [], reasons: [], asked: true };
    after.timeFrame.suggestion = { value: 'swing', reason: 'Short' };
    expect(landedOf(before, after, ctxOf())).toEqual([{ code: 'pick', part: 'timeFrame' }]);
  });
  it('the question: the goal\'s; a strengthen or pick its part\'s; a direction the shape\'s when something landed, else null', () => {
    const c = cardWith();
    const changed = structuredClone(c);
    changed.segment.map = [{ label: 'A', line: 'a', findingIds: [] }, { label: 'B', line: 'b', findingIds: [] }];
    expect(stepReportOf({ goal: 'strengthen', part: 'why', findings: [], before: c, after: c, ctx: ctxOf() }).question).toBe('why');
    expect(stepReportOf({ goal: 'pick', part: 'timeFrame', findings: [], before: c, after: c, ctx: ctxOf() }).question).toBe('know');
    expect(stepReportOf({ goal: 'find_against', findings: [], before: c, after: c, ctx: ctxOf() }).question).toBe('breaks');
    expect(stepReportOf({ goal: 'verify_source', findings: [], before: c, after: c, ctx: ctxOf() }).question).toBe('real');
    expect(stepReportOf({ goal: 'direction', shape: { goal: 'map_segments', part: null }, findings, before: c, after: changed, ctx: ctxOf() }).question).toBe('who');
    expect(stepReportOf({ goal: 'direction', shape: { goal: 'map_segments', part: null }, findings, before: c, after: c, ctx: ctxOf() }).question).toBeNull();
    expect(stepReportOf({ goal: 'direction', shape: { goal: 'direction', part: null }, findings, before: c, after: changed, ctx: ctxOf() }).question).toBeNull();
  });
});

describe('the claim check context (K-4)', () => {
  it('verifiedOf and the latest check\'s ids come from the partner\'s verify_source exchanges only', () => {
    const s = session({ exchanges: [{ who: 'partner', kind: 'step', goal: 'direction', findingIds: ['v1'] }, checkEx(['v2']), { who: 'player', kind: 'step', goal: 'verify_source', findingIds: ['v3'] }] });
    expect(verifiedOf(s)).toBe(true);
    expect(cardContextOf({ record: recordOf(), session: s }).checkIds).toEqual(['v2']);
    expect(cardContextOf({ record: recordOf(), session: null })).toMatchObject({ verified: false, checkIds: [], frame: false });
    expect(cardContextOf({ record: recordOf(), session: s, frame: 'on' }).frame).toBe(false); // only the boolean true turns it on
  });
});
