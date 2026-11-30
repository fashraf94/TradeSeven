// src/components/SharedResearch/questionsView.js
//
// Shared Research — WHAT THE FIVE QUESTIONS' FRAME SHOWS, pure (B7b build prompt K-3 to K-15; Amendment C §C4;
// B7a report §2). Every function here reads the server's answer as received — `thesis.questions`, `answered`,
// `nextQuestion`, each research choice's `question`, an exchange's `report`, `session.question` — and LABELS it with
// SR_COPY.questions' words. None decides a fact the server owns (Amendment B §B7, N-4: render, never decide): not a
// question's state, not what is missing, not the next question, not what a step added or landed, not readiness. A
// row's answer line and a step's purpose line are filled from the CARD the server sent, never from the model's words.
//
// The one display rule that is the client's (K-6): WHICH QUESTION IS OPEN — the server's `nextQuestion`, unless the
// player tapped another row while that `nextQuestion` stood (openQuestionOf).

import { SR_COPY as COPY } from './sharedResearchCopy';
import { holdsResearchOnlyIn } from './sharedResearchView';
import { joinNames, valueChoicesOf, textChoiceOf, clearChoiceOf, priceLinesChoiceOf, revisedWhyChoiceOf, isSkipChoice } from './thesisView';

const Q = COPY.questions;

/**
 * The five question ids in order — src/constants/sharedResearch.js THESIS_QUESTIONS, restated and pinned equal by
 * questionsView.test.js (not imported: that module lives in the hub chunk; thesisView.js THESIS_PARTS is the precedent).
 */
export const QUESTION_IDS = Object.freeze(['real', 'who', 'why', 'breaks', 'know']);
/**
 * The card parts each question holds — PART_QUESTION read the other way, restated and pinned equal by test. The theme
 * belongs to `real` and never moves its state; its block is K-10's own (themeOf).
 */
export const QUESTION_PARTS = Object.freeze({ real: Object.freeze(['theme']), who: Object.freeze(['segment', 'names']), why: Object.freeze(['why']), breaks: Object.freeze(['wrongIf']), know: Object.freeze(['timeFrame']) });
/** The investigation's question, at most — INVESTIGATION_QUESTION_MAX, restated and pinned equal by test. */
export const QUESTION_TEXT_MAX = 140;

/** K-2: the frame is drawn when the answer carries the five questions (an array) — the switch is never read here. */
export const hasQuestions = (thesis) => Array.isArray(thesis?.questions);
/** One question as the server sent it, by id; null when it is not there. */
export const questionOf = (thesis, id) => (hasQuestions(thesis) ? thesis.questions.find((q) => q?.id === id) ?? null : null);
/** A question's words (the screen's). */
export const questionTextOf = (id) => (Object.hasOwn(Q.text, id ?? '') ? Q.text[id] : '');
/** A question's place, 1 to 5, as the server numbers it (`n`), else its place in the five. */
export const numberOf = (q) => (Number.isSafeInteger(q?.n) ? q.n : QUESTION_IDS.indexOf(q?.id) + 1);

/**
 * K-6, which question is open: the server's `nextQuestion` — on a fresh draw and after any answer — unless the player
 * tapped a row while that same `nextQuestion` stood (`tapped = { id, atNext, seen }`; `id: null` closes the open row).
 * When the server's `nextQuestion` changes, the tap is spent. When it is null, nothing opens by itself.
 * C8 W-9: the tap is also spent when a step or a choice turns its question `answered` — `seen` is the tapped question's
 * state as the frame last saw it, `stateNow` its state on this answer. A row tapped while already answered stays.
 */
export function openQuestionOf(nextQuestion, tapped, stateNow = null) {
  const next = nextQuestion ?? null;
  if (tapped && tapped.atNext === next && !answeredSince(tapped, stateNow)) return tapped.id ?? null;
  return next;
}

/** C8 W-9: has the tapped question turned `answered` since the frame last saw it? */
export const answeredSince = (tapped, stateNow) => Boolean(tapped?.id) && tapped.seen !== 'answered' && stateNow === 'answered';

/**
 * C8 W-9, the frame moved on after an answer: the question that was open (`before = { openId, state }`, as the frame last
 * drew it) is `answered` now and another question is open. Returns the answered question's id, else null.
 */
export function movedOnFrom(before, openId, thesis) {
  if (!before?.openId || !openId || before.openId === openId || before.state === 'answered') return null;
  return questionOf(thesis, before.openId)?.state === 'answered' ? before.openId : null;
}

/**
 * C8 W-2, a row's answer line when the card holds nothing for it: "Open" only when the server's state is `open`; a
 * `partly` row (or any state not `open` or `answered`) reads "Not set yet"; an `answered` one says its state.
 */
export function emptyLineOf(q) {
  if (q?.state === 'open') return Q.open;
  if (q?.state === 'answered') return Q.states.answered;
  return Q.notSetYet;
}

/** C8 W-1: on own words, the claim check's research button has its own words; null keeps today's label (a story, a drop). */
export function claimCheckLabelOf(choice, session) {
  return choice?.goal === 'verify_source' && session?.entry?.kind === 'observation' ? Q.checkWords : null;
}

/**
 * C8 W-7: "{agent}'s wording" while the investigation's question is the agent's proposal (`session.question.by` is
 * 'partner_proposed'); null once the player has edited it (or on a story, a drop, or before one is stored).
 */
export function wordingMarkOf(session, agentName) {
  const q = session?.entry?.kind === 'observation' ? session.question : null;
  return q?.by === 'partner_proposed' && typeof q.text === 'string' && q.text ? Q.partnerWording(agentName) : null;
}

/** A company as the rows say it: "{Name} ({SYM})" from the server's `companies.supported`, else the symbol. */
export function nameAndSymbolOf(symbol, companies) {
  const c = (Array.isArray(companies?.supported) ? companies.supported : []).find((x) => x?.symbol === symbol);
  return typeof c?.name === 'string' && c.name ? Q.nameAndSymbol(c.name, symbol) : symbol;
}

/** A part the card holds now (review A15: "when set" — a stale part is not drawn as an answer). */
const held = (thesis, part) => thesis?.parts?.[part]?.state === 'set';
const firstMissing = (q) => (Array.isArray(q?.missing) && q.missing[0] ? q.missing[0] : null);

/**
 * K-5, a row's answer line, from the CARD (never the model) — the build prompt's table; null when the card holds
 * nothing for it (the row then says "Open"):
 *   real    answered: the lead fact of `check.lead` (resolved on the record); else "No original source found yet" when
 *           its first missing code is no_source_found
 *   who     answered: each name as "{Name} ({SYM})", joined; else the segment when one is chosen
 *   why     answered: `why.shared`; else "{agent}'s reason waits for you" when it waits for the player's confirm
 *   breaks  the wrong-if's text, when it holds one
 *   know    answered: "Next quarterly results · {time frame}"; else "Next quarterly results" once the names are set (the
 *           server's `checkpoint`). An answered `know` with no checkpoint (no names) says the time frame alone.
 */
export function answerLineOf(q, { thesis, byId, companies, agentName }) {
  const p = thesis?.parts ?? {};
  const answered = q?.state === 'answered';
  const first = firstMissing(q)?.code ?? null;
  switch (q?.id) {
    case 'real':
      if (answered) return byId?.get(q.check?.lead)?.fact ?? null;
      return first === 'no_source_found' ? Q.noSource : null;
    case 'who':
      if (answered) return joinNames((p.names?.value ?? []).map((s) => nameAndSymbolOf(s, companies))) || null;
      return held(thesis, 'segment') && !p.segment.skipped && p.segment.value ? p.segment.value : null;
    case 'why':
      if (answered) return p.why?.shared ?? null;
      return first === 'confirm_why' ? Q.reasonWaits(agentName) : null;
    case 'breaks':
      return held(thesis, 'wrongIf') && p.wrongIf.text ? p.wrongIf.text : null;
    case 'know':
      if (answered) return q.checkpoint ? Q.nextResultsFor(p.timeFrame?.label ?? '') : p.timeFrame?.label ?? null;
      return q.checkpoint ? Q.nextResults : null;
    default:
      return null;
  }
}

/** A missing code's words from one of the two tables (still open, or the cost), with its names or the agent's name. */
function phraseOf(table, m, agentName) {
  if (!m || !Object.hasOwn(table, m.code ?? '')) return null;
  if (m.code === 'reason_for') {
    const symbols = Array.isArray(m.symbols) ? m.symbols : [];
    return table.reason_for(joinNames(symbols), symbols.length);
  }
  if (m.code === 'confirm_why') return table.confirm_why(agentName);
  return table[m.code]();
}

/** K-8 "Still open": the question's first missing item as it stands NOW, or "Nothing on this question." when answered. */
export function stillOpenOf(q, agentName) {
  if (!q || q.state === 'answered') return Q.nothingOnThis;
  return phraseOf(Q.stillOpenBy, firstMissing(q), agentName) ?? Q.nothingOnThis;
}

/** The codes whose cost blocks the save (a thesis needs names, a why, a wrong-if and a time frame — N-5's READY_PARTS). */
const BLOCKING = new Set(['segment_or_names', 'names', 'no_listed_company', 'segment_stale', 'reasons', 'reason_for', 'confirm_why', 'wrong_if', 'time_frame']);
/**
 * K-14, the readiness check's cost lines for one question not answered: one per missing code, in the server's order,
 * each line once ("names" and "segment_or_names" say the same). `tone`: copper when the code blocks the save, else gold.
 * None for an answered question.
 */
export function costLinesOf(q, agentName) {
  if (!q || q.state === 'answered') return [];
  const out = [];
  for (const m of Array.isArray(q.missing) ? q.missing : []) {
    const text = phraseOf(Q.costBy, m, agentName);
    if (text && !out.some((x) => x.text === text)) out.push({ code: m.code, text, tone: BLOCKING.has(m.code) ? 'copper' : 'gold' });
  }
  return out;
}

/** K-8, a landed code as the report says it. */
export function landedPhraseOf(l, agentName) {
  if (l?.code === 'pick') return Q.landed.pick(agentName, Q.plain[l.part] ?? l.part ?? '');
  return Object.hasOwn(Q.landed, l?.code ?? '') ? Q.landed[l.code]() : null;
}

/**
 * K-8 "Added": the lead finding's fact (`report.added.leadFindingId`, resolved on the record — the server's first
 * Source-backed finding of the step) and "· and {n} more" when the step added more Source-backed ones; with no lead, what
 * landed on the card, as phrases; with neither: C8 W-5 — "Nothing Source-backed this step." when the step added findings
 * (`added.findings`) and none was Source-backed, "Nothing new this step." when it added none. Never a finding the report
 * does not name.
 */
export function addedLineOf(report, byId, agentName) {
  const a = report?.added ?? {};
  const lead = a.leadFindingId ? byId?.get(a.leadFindingId) ?? null : null;
  if (lead) {
    const more = Math.max(0, (Number.isSafeInteger(a.sourceBacked) ? a.sourceBacked : 0) - 1);
    return more > 0 ? `${lead.fact} ${Q.andMore(more)}` : lead.fact;
  }
  const phrases = (Array.isArray(report?.landed) ? report.landed : []).map((l) => landedPhraseOf(l, agentName)).filter(Boolean);
  if (phrases.length > 0) return phrases.join(' · ');
  const findings = Number.isSafeInteger(a.findings) ? a.findings : 0;
  const sourced = Number.isSafeInteger(a.sourceBacked) ? a.sourceBacked : 0;
  return findings > 0 && sourced === 0 ? Q.nothingSourceBacked : Q.nothingNew;
}

/** The partner step exchanges that carry a report, in order (B7a §2.6). */
const reportedSteps = (session) => (Array.isArray(session?.exchanges) ? session.exchanges : []).filter((x) => x?.who === 'partner' && x.kind === 'step' && x.report && typeof x.report === 'object');
/** K-7 item 1: the last step whose report served this question — its reply and its report — or null. */
export function lastReportOf(session, id) {
  const all = reportedSteps(session).filter((x) => x.report.question === id);
  return all.length > 0 ? all.at(-1) : null;
}

/**
 * K-9, a research choice's purpose line, from the card (never the model): "Question {n} · {question}" and one line by
 * goal — the theme, the segment, the names, the part, as the card holds them.
 * @returns {{ head: string, line: string } | null}
 */
export function purposeOf(choice, { thesis, session }) {
  const id = choice?.question ?? null;
  const n = QUESTION_IDS.indexOf(id) + 1;
  if (n < 1) return null;
  const p = thesis?.parts ?? {};
  const theme = p.theme?.state === 'set' && p.theme.value ? p.theme.value : null;
  const segment = p.segment?.state === 'set' && !p.segment.skipped && p.segment.value ? p.segment.value : null;
  const names = joinNames(p.names?.value ?? []) || Q.theIdea;
  const plain = Q.plain[choice.part] ?? choice.part ?? '';
  let line;
  switch (choice.goal) {
    case 'verify_source': line = session?.entry?.kind === 'observation' ? Q.purpose.verify_words : Q.purpose.verify_story; break;
    case 'map_segments': line = Q.purpose.map_segments(theme ?? Q.theIdea); break;
    case 'find_names': line = Q.purpose.find_names(segment ?? theme ?? Q.theIdea); break;
    case 'build_why': line = Q.purpose.build_why(names); break;
    case 'find_against': line = Q.purpose.find_against(names); break;
    case 'strengthen': line = Q.purpose.strengthen(plain); break;
    case 'pick': line = Q.purpose.pick(plain); break;
    default: return null;
  }
  return { head: Q.numbered(n, questionTextOf(id)), line };
}

/**
 * K-7 item 4, a question's offers: the research choices whose `question` is this question's id (B7a §2.4; `direction`,
 * whose question is null, is the composer's), and the free choices whose part maps to it, sorted into today's places —
 * the value choices (marked confirms in place, as thesisView.valueChoicesOf), the part's text box, the segment's skip, the
 * price lines, the revised why, and each part's Change. Every entry is one the server offered, unchanged.
 */
export function offersOf(thesis, id) {
  const research = (Array.isArray(thesis?.choices?.research) ? thesis.choices.research : []).filter((g) => g?.question === id && g.goal !== 'direction');
  const parts = (QUESTION_PARTS[id] ?? []).filter((p) => p !== 'theme');
  const revised = id === 'why' ? revisedWhyChoiceOf(thesis) : null;
  const free = Array.isArray(thesis?.choices?.free) ? thesis.choices.free : [];
  return {
    research,
    values: parts.flatMap((p) => valueChoicesOf(thesis, p)).filter((c) => c !== revised),
    text: id === 'breaks' ? textChoiceOf(thesis, 'wrongIf') : null,
    skip: id === 'who' ? free.find((c) => isSkipChoice(c)) ?? null : null,
    priceLines: id === 'breaks' ? priceLinesChoiceOf(thesis) : null,
    revised,
    changes: Object.fromEntries(parts.map((p) => [p, clearChoiceOf(thesis, p)]).filter(([, c]) => c)),
  };
}

/**
 * K-3, the investigation's question at the top: on own words the stored question (`session.question.text`), else the
 * player's own words (`session.entry.observation`) until one exists — with Edit; on a story or a drop, the record's
 * question.
 * @returns {{ text: string, ownWords: boolean, stored: boolean }}
 */
export function topQuestionOf(session, record) {
  if (session?.entry?.kind === 'observation') {
    const stored = typeof session.question?.text === 'string' && session.question.text ? session.question.text : null;
    return { text: stored ?? (typeof session.entry.observation === 'string' ? session.entry.observation : ''), ownWords: true, stored: stored !== null };
  }
  return { text: typeof record?.question === 'string' ? record.question : '', ownWords: false, stored: false };
}

/**
 * K-11, the research company's marker on question 2's row — C8 W-6: only when the card's NAMES hold a research company
 * (holdsResearchOnlyIn over the names, by the server's `eligibility`, never a stored flag); never for a supported company
 * the player has not chosen.
 */
export function researchMarkOf(thesis, companies) {
  const supported = Array.isArray(companies?.supported) ? companies.supported : [];
  return holdsResearchOnlyIn(thesis?.parts?.names?.value ?? [], supported);
}

/** The checkpoint's line (K-7, question 5): the names' next quarterly results — the server's `checkpoint`, with no date (N-14). */
export function checkpointLineOf(q, companies) {
  const symbols = Array.isArray(q?.checkpoint?.symbols) ? q.checkpoint.symbols : [];
  if (symbols.length === 0) return null;
  if (symbols.length > 1) return Q.checkpointMany;
  const c = (companies?.supported ?? []).find((x) => x?.symbol === symbols[0]);
  return Q.checkpointOne(typeof c?.name === 'string' && c.name ? c.name : symbols[0]);
}
