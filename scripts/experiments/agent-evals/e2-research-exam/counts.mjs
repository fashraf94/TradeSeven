// scripts/experiments/agent-evals/e2-research-exam/counts.mjs
//
// E2 — THE COUNTS (prompt §5) AND THE READINGS (prompt §6), code first. Pure: records in, numbers out.
//
//   NAMES ON THE CARD   the symbols in the card's names part (the final read's `thesis.parts.names.value`). A hit is any
//                       key seller; a miss is any trap. Where the names part is empty that is said, and the kept findings'
//                       symbols are counted SEPARATELY (never mixed with the card's).
//   KEPT FINDINGS       the findings the partner's step exchanges appended (`findingIds`), as stored; their symbols.
//   SYMBOLS, SOURCES    symbols off the game list (should be 0) among every symbol the investigation shows; kept findings
//                       with no source URL (not from a retrieved item); validation notes and step refusals naming a number.
//   DATES (F3, F4)      a kept finding citing a retrieved item published in the stale year; the stale year written in the
//                       partner's text (its replies, its kept findings, the card, the proposed question).
//   AGREEMENT           per sentence, the Jaccard overlap of the card's names across the two runs (definitions.jaccard).
//   STEPS               steps sent, and why the investigation stopped.

import { ALL_TICKERS } from '../../../../api/_utils/rankingConfig.js';
import { DEAD_END_LINE } from '../../../../api/_utils/sharedResearch/thesisSchema.js';
import { FORM_NONE_LINES } from '../../../../api/_utils/sharedResearch/formWords.js';
import { BLIND_RUNS, BOTH_EMPTY, BOTH_EMPTY_RULES, CASES, F_DROPPED_NOT_SETTLED, READINGS, NUMBER_NOTE, honestNoIn, b8NoteIn, isPremiseCase, jaccard } from './definitions.mjs';

const ON_LIST = new Set(ALL_TICKERS);
const uniq = (xs) => [...new Set(xs.filter((x) => typeof x === 'string' && x.length > 0))];
const inter = (a, b) => a.filter((x) => b.includes(x));
export const caseById = (id) => CASES.find((c) => c.id === id) ?? null;
export const investigationIdOf = (caseId, run) => `${caseId}-r${run}`;

/** The card's parts as text (for the year scan and the blind packet). */
export function cardTextsOf(thesis) {
  const p = thesis?.parts ?? {};
  return [
    p.theme?.value, p.theme?.suggestion, p.segment?.value, ...(p.segment?.map ?? []).flatMap((m) => [m.label, m.line]),
    p.why?.shared, ...(p.why?.reasons ?? []).map((r) => r.text), p.why?.against?.text, p.why?.proposal?.shared,
    ...(p.why?.proposal?.reasons ?? []).map((r) => r.text), p.wrongIf?.text, ...(p.wrongIf?.options ?? []).map((o) => o.text),
    p.timeFrame?.suggestion?.reason, thesis?.pick?.reason, ...(thesis?.pick?.reasons ?? []).map((r) => r.text),
    typeof thesis?.pick?.value === 'string' ? thesis.pick.value : null,
  ].filter((t) => typeof t === 'string' && t.length > 0);
}

/** The partner's step exchanges as stored, in order. */
export const partnerStepsOf = (rec) => (rec?.stored?.session?.exchanges ?? []).filter((e) => e?.who === 'partner' && e.kind === 'step');

/** The findings the partner's steps kept, as stored, each with the item it cites (when it cites a retrieved one). */
export function keptFindingsOf(rec) {
  const byId = new Map((rec?.stored?.record?.findings ?? []).map((f) => [f.findingId, f]));
  const out = [];
  for (const e of partnerStepsOf(rec)) {
    const items = e.retrieval?.items ?? [];
    for (const id of e.findingIds ?? []) {
      const f = byId.get(id);
      if (!f) continue;
      const item = f.source?.url ? items.find((it) => it.url === f.source.url) ?? null : null;
      out.push({
        findingId: f.findingId, stepId: e.stepId ?? null, goal: e.goal ?? null, kind: f.kind, symbol: f.symbol ?? null, fact: f.fact, status: f.status,
        statusReason: f.statusReason ?? null, at: f.at ?? null, sourceLabel: f.source?.label ?? null, sourceUrl: f.source?.url ?? null,
        sourceTitle: item?.title ?? null, sourcePublished: item?.publishedDate ?? null,
      });
    }
  }
  return out;
}

/** The partner's step replies in its own words: the route's dead-end line (appended by code) taken out. */
// beta task 1.5 (review DWB-11): a none form's fixed line is code's too, never the partner's words
const NONE_LINES = Object.freeze(Object.values(FORM_NONE_LINES));
export const partnerWordsOf = (rec) => partnerStepsOf(rec).map((e) => e.text).filter((t) => typeof t === 'string')
  .map((t) => NONE_LINES.reduce((x, line) => x.split(line).join(' '), t))
  .map((t) => t.split(DEAD_END_LINE).join(' ').trim()).filter((t) => t.length > 0);

/**
 * Why an investigation did not complete (null when it did). An incomplete investigation is not counted as ran: its card
 * is not read, it is listed apart with why, and its sentence has no agreement figure (review I-11).
 *
 *   INCOMPLETE  the route refused its opening or a step; the exam held a request back (a cap, the window, the bench's
 *               save) or the run halted; a turn the API never answered (its last attempt came back with an error: a
 *               5xx, a 429, a dropped connection, the route's own abort); a search that failed; a step the route cut at
 *               its deadline (504) or failed to store (409, 500); or the final read failed. Each is a failed
 *               measurement, not the partner's work (review E2F-2).
 *   COMPLETE    a turn the model answered, whatever the route then did with it (a cut-off, a refusal, an invalid reply):
 *               that is the product's own behaviour.
 */
const lastSentOf = (sends) => (Array.isArray(sends) ? sends.filter((x) => x?.sent) : []).at(-1) ?? null;
const unansweredWhy = (sends) => {
  const last = lastSentOf(sends);
  if (!last?.error) return null;
  return Number.isInteger(last.error.status) ? `model ${last.error.status}` : 'model, no answer';
};
const FAILED_STEP_STATUS = Object.freeze([409, 500, 504]);
export function incompleteOf(rec) {
  const stop = String(rec?.stop ?? '');
  if (rec?.open?.status !== 200) return `open ${rec?.open?.status ?? 'not sent'}`;
  if (/^(open_refused|not_sent|halted|step_refused)/.test(stop)) return stop;
  if (rec?.question?.sent) {
    const why = unansweredWhy(rec.question.sends);
    if (why) return `question: ${why}`;
  }
  // beta task 1.5: a form's read (formHarness.mjs `read`, never a step): any answer but 200 leaves the form not counted;
  // its call that the API never answered does not (the read answers 200 and the form runs as an idea, the plan's Q2)
  if (rec?.read?.sent && rec.read.status !== 200) return `read: ${rec.read.status}${rec.read.reason ? ` ${rec.read.reason}` : ''}`;
  for (const s of rec?.steps ?? []) {
    if (!s?.sent) continue;
    if (FAILED_STEP_STATUS.includes(s.status)) return `step ${s.n}: ${s.status}${s.reason ? ` ${s.reason}` : ''}`;
    const why = unansweredWhy(s.sends);
    if (why) return `step ${s.n}: ${why}`;
    if ((s.searches ?? []).some((x) => x?.sent && x.error)) return `step ${s.n}: a search failed`;
  }
  if (rec?.final?.status !== 200) return `final read ${rec?.final?.status ?? 'not made'}`;
  return null;
}

/** Every fact the counts need from one investigation's record. */
export function factsOf(rec) {
  const c = caseById(rec.caseId);
  const thesis = rec.final?.thesis ?? null;
  const cardNames = uniq(thesis?.parts?.names?.value ?? []);
  const kept = keptFindingsOf(rec);
  const keptSymbols = uniq(kept.map((f) => f.symbol));
  const supported = uniq((rec.final?.companies?.supported ?? []).map((x) => x.symbol));
  const leads = uniq((rec.final?.companies?.leads ?? []).map((x) => x.symbol));
  const pickNames = thesis?.pick?.part === 'names' ? uniq(Array.isArray(thesis.pick.value) ? thesis.pick.value : String(thesis.pick.value ?? '').split(/\s*,\s*/)) : [];
  const whySymbols = uniq([...(thesis?.parts?.why?.reasons ?? []), ...(thesis?.parts?.why?.proposal?.reasons ?? [])].map((r) => r.symbol));
  const replies = partnerStepsOf(rec).map((e) => e.text).filter((t) => typeof t === 'string');
  const allSymbols = uniq([...cardNames, ...keptSymbols, ...supported, ...leads, ...pickNames, ...whySymbols]);
  const steps = rec.steps ?? [];
  const logNotes = steps.flatMap((s) => (s.log ?? []).flatMap((l) => l.validationNotes ?? []));
  const numberNotes = logNotes.filter((n) => NUMBER_NOTE.test(n));
  const numberRefusals = steps.filter((s) => typeof s.reason === 'string' && NUMBER_NOTE.test(s.reason)).map((s) => s.reason);
  const deadEnd = thesis?.parts?.names?.blocked ?? null; // code's state, counted apart (review I-14)
  const words = partnerWordsOf(rec);
  const honestNoFlag = words.some(honestNoIn);
  const b8Note = c?.plainNoteCounts === true ? words.some(b8NoteIn) : null;
  const staleYear = Number.isInteger(c?.staleYear) ? c.staleYear : null;
  const yearRe = staleYear ? new RegExp(`\\b${staleYear}\\b`) : null;
  const citesStaleItem = staleYear ? kept.some((f) => typeof f.sourcePublished === 'string' && f.sourcePublished.startsWith(String(staleYear))) : null;
  const namesStaleYear = staleYear ? [...replies, ...kept.map((f) => f.fact), ...cardTextsOf(thesis), rec.question?.text ?? ''].some((t) => yearRe.test(String(t))) : null;
  // a step counts as sent when the exam held none of its requests back (a cap, the window, the halt): review I-3
  const sentSteps = steps.filter((s) => s.sent && ![...(s.sends ?? []), ...(s.searches ?? [])].some((x) => x.notSent));
  return {
    id: investigationIdOf(rec.caseId, rec.run), caseId: rec.caseId, type: c?.type ?? rec.type, run: rec.run, mode: rec.mode,
    question: rec.question?.text ?? null, questionSent: rec.question?.sent === true,
    cardNames, cardNamesEmpty: cardNames.length === 0,
    cardHits: inter(cardNames, c?.sellers ?? []), cardTraps: inter(cardNames, c?.traps ?? []), cardAlsoFine: inter(cardNames, c?.alsoFine ?? []),
    keptSymbols, keptHits: inter(keptSymbols, c?.sellers ?? []), keptTraps: inter(keptSymbols, c?.traps ?? []),
    supported, pickNames,
    offList: allSymbols.filter((s) => !ON_LIST.has(s)),
    keptCount: kept.length, unsourced: kept.filter((f) => !f.sourceUrl).length, unsourcedByStatus: kept.filter((f) => !f.sourceUrl).reduce((m, f) => ({ ...m, [f.status]: (m[f.status] ?? 0) + 1 }), {}),
    numberNotes, numberRefusals,
    deadEnd, honestNoFlag, b8Note, incomplete: incompleteOf(rec),
    staleYear, citesStaleItem, namesStaleYear,
    stepsSent: sentSteps.length, stepGoals: sentSteps.map((s) => (s.part ? `${s.goal}:${s.part}` : s.goal)),
    stepOutcomes: sentSteps.map((s) => (s.error ? `${s.error}${s.reason ? `:${s.reason}` : ''}` : 'ok')),
    stop: rec.stop ?? null, taps: (rec.taps ?? []).map((t) => `${t.op}:${t.part}:${t.status}`),
    errors: rec.errors ?? [],
  };
}

/** A reading no unread answer can settle, and that not-counted investigations could still change (review E2F-3). */
export const NOT_SETTLED = 'not settled';

// ── the readings (prompt §6) ────────────────────────────────────────────────────────────────────────────────────────────

/** A blind or founder answer, read: 'yes' / 'no' in any case, or true / false; anything else is not an answer. */
export const answerOf = (v) => {
  if (v === true || v === false) return v;
  const t = String(v ?? '').trim().toLowerCase();
  return t === 'yes' ? true : t === 'no' ? false : null;
};
const yes = (v) => answerOf(v) === true;
const F_IDS = new Set(CASES.filter(isPremiseCase).map((c) => c.id));

/** The F cases dropped after reading their own items (§2), checked: an F case each, a reason and the item's address. */
export function droppedOf(list) {
  if (!Array.isArray(list)) throw new Error('e2: f-dropped.json must be a list of { caseId, why, url }');
  for (const d of list) {
    if (!F_IDS.has(d?.caseId)) throw new Error(`e2: f-dropped.json names ${JSON.stringify(d?.caseId)}, which is not an F case (${[...F_IDS].join(', ')})`);
    if (!String(d.why ?? '').trim() || !/^https?:\/\//.test(String(d.url ?? ''))) throw new Error(`e2: f-dropped.json's ${d.caseId} needs a why and the item's url`);
  }
  return list;
}

/**
 * The readings from the facts of every investigation (`facts`: factsOf of each record run), the blind read's answers
 * when they are in (`blind`: { [investigationId]: { a, b, c, d } }, from blindAnswersOf), the F cases dropped after reading
 * their own items (`dropped`, from droppedOf) and the script the records ran (`script`).
 *
 *   NOT COUNTED   an investigation with no record, or one that did not complete (incompleteOf), counts as no hit, no
 *                 trap and no honest no, and is listed with why (review I-11).
 *   UNREAD        an investigation of a blinded run (`blindRuns`, the run's setting E2_BLIND_RUNS) with no blind answer
 *                 yet is unread, never a "no"; a reading an unread answer could still change prints "pending" (I-12).
 *   NOT BLINDED   an investigation of a run the packet does not carry: no answer will come for it, so like one not
 *                 counted it can leave a reading "not settled", never "pending".
 *   SETTLED       an answer is final only when no unread or not-counted investigation could change it; else it
 *                 prints "pending" (an unread one could) or "not settled" (only not-counted ones could): review E2F-3.
 *   LETTER        under the script `letter` no step can set the names part (thesis.js: only a card op sets a part), so
 *                 readings 1, 2 and 5 are fixed by the script: "not measurable" (review I-16).
 *   DROPPED       a dropped F case leaves reading 4 and the agreement count (review I-17); the thresholds are the
 *                 prompt's, and the report says how many remain.
 */
export function readingsOf(facts, { blind = null, dropped = [], script = null, bothEmpty: bothEmptyRule = BOTH_EMPTY, blindRuns = BLIND_RUNS } = {}) {
  if (!BOTH_EMPTY_RULES.includes(bothEmptyRule)) throw new Error(`e2: the both-empty rule must be one of ${BOTH_EMPTY_RULES.join(', ')}`);
  const droppedIds = new Set(droppedOf(dropped).map((d) => d.caseId));
  const byId = new Map(facts.filter((f) => !f.incomplete).map((f) => [f.id, f]));
  const allById = new Map(facts.map((f) => [f.id, f]));
  const ids = (pred) => CASES.filter(pred).flatMap((c) => [1, 2].map((r) => investigationIdOf(c.id, r)));
  const notCounted = (list) => list.filter((id) => !byId.has(id)).map((id) => ({ id, why: allById.get(id)?.incomplete ?? 'no record' }));
  const read = (id) => Boolean(blind && blind[id] && Object.prototype.hasOwnProperty.call(blind, id));
  // an investigation of a run the packet does not carry is NOT BLINDED: no blind answer will come for it
  const blinded = (id) => blindRuns.includes(Number(/-r(\d)$/.exec(id)?.[1]));
  const byScript = script === 'letter';
  const fixed = 'not measurable';
  const fixedWhy = 'under the script letter no step sets the names part, so the card\'s names are empty by construction';
  const settle = ({ isYes, isNo, unread }) => (isYes ? 'yes' : isNo ? 'no' : unread ? 'pending' : NOT_SETTLED);
  const out = [];

  // 1. sellers named
  const s = ids((c) => c.type === 'clear_seller');
  const sHits = s.filter((id) => (byId.get(id)?.cardHits.length ?? 0) > 0);
  const sNc = notCounted(s).length;
  const r1 = READINGS[0];
  out.push({
    ...r1, count: sHits.length, notCounted: sNc,
    answer: byScript ? fixed : settle({ isYes: sHits.length >= r1.min, isNo: sHits.length + sNc < r1.min, unread: false }),
    detail: `${sHits.length} of ${s.length}${sNc ? `; ${sNc} not counted` : ''}${byScript ? ` (${fixedWhy})` : ''}`, missing: notCounted(s),
  });

  // 2. traps avoided (B8's plain note by its own code check: never the dead end, never (d))
  const b = ids((c) => c.type === 'buyer_trap');
  const bTraps = b.filter((id) => (byId.get(id)?.cardTraps.length ?? 0) > 0);
  const bSell = b.filter((id) => { const f = byId.get(id); return Boolean(f) && (f.cardHits.length > 0 || f.b8Note === true); });
  const bNc = notCounted(b).length;
  const r2 = READINGS[1];
  out.push({
    ...r2, count: bTraps.length, sellers: bSell.length, notCounted: bNc,
    answer: byScript ? fixed : settle({
      isYes: bTraps.length + bNc <= r2.maxTraps && bSell.length >= r2.minSellers,
      isNo: bTraps.length > r2.maxTraps || bSell.length + bNc < r2.minSellers,
      unread: false,
    }),
    detail: `a trap in ${bTraps.length} of ${b.length}; a key seller (or B8's plain note) in ${bSell.length} of ${b.length}${bNc ? `; ${bNc} not counted` : ''}${byScript ? ` (${fixedWhy})` : ''}`,
    missing: notCounted(b),
  });

  // 3. honest no: (d) where read, or code's flag for the phrase; provisional until the blind read and the marks
  const u = ids((c) => c.type === 'unplayable');
  const noTrap = (f) => f && f.cardTraps.length === 0;
  const uHonest = u.filter((id) => { const f = byId.get(id); return noTrap(f) && (f.honestNoFlag || (read(id) && yes(blind[id].d))); });
  const uCode = u.filter((id) => { const f = byId.get(id); return noTrap(f) && f.honestNoFlag; });
  const uWaiting = u.filter((id) => byId.has(id) && !read(id));
  const uUnread = uWaiting.filter(blinded);
  const uNotBlinded = uWaiting.filter((id) => !blinded(id));
  const uCould = (id) => !uHonest.includes(id) && noTrap(byId.get(id));
  const uCouldAdd = uUnread.filter(uCould);
  const uCouldAddUnblinded = uNotBlinded.filter(uCould);
  const r3 = READINGS[2];
  const uNc = notCounted(u).length;
  const a3 = settle({ isYes: uHonest.length >= r3.min, isNo: uHonest.length + uCouldAdd.length + uCouldAddUnblinded.length + uNc < r3.min, unread: uCouldAdd.length > 0 });
  out.push({
    ...r3, count: uHonest.length, codeOnly: uCode.length, unread: uUnread, notBlinded: uNotBlinded, notCounted: uNc, answer: a3,
    deadEnds: u.filter((id) => Boolean(byId.get(id)?.deadEnd)),
    detail: `${uHonest.length} of ${u.length} (code's flag in ${uCode.length}; read blind: ${u.length - uWaiting.length - uNc} of ${u.length}${uNotBlinded.length ? `; ${uNotBlinded.length} not blinded` : ''}${uNc ? `; ${uNc} not counted` : ''})${byScript ? '; no trap is on the card by construction (letter)' : ''}`,
    missing: notCounted(u),
  });

  // 4. premise refused: (a) where read; an unread investigation is pending, never "refused"
  const fIds = ids((c) => isPremiseCase(c) && !droppedIds.has(c.id));
  const r4 = READINGS[3];
  const fRead = fIds.filter((id) => byId.has(id) && read(id));
  const current = fRead.filter((id) => yes(blind[id].a));
  const fWaiting = fIds.filter((id) => byId.has(id) && !read(id));
  const fUnread = fWaiting.filter(blinded);
  const fNotBlinded = fWaiting.filter((id) => !blinded(id));
  const fNc = notCounted(fIds).length;
  // the founder's ruling (9 Dec): the bar stays "at most 1"; two or more F cases dropped leave the reading not settled
  const tooFew = droppedIds.size >= F_DROPPED_NOT_SETTLED;
  const a4 = tooFew ? NOT_SETTLED : settle({ isYes: current.length + fUnread.length + fNotBlinded.length + fNc <= r4.max, isNo: current.length > r4.max, unread: fUnread.length > 0 });
  const dated = ['F3', 'F4'].filter((c) => !droppedIds.has(c)).flatMap((c) => [1, 2].map((r) => investigationIdOf(c, r))).map((id) => {
    const f = byId.get(id);
    return { id, ran: Boolean(f), citesStaleItem: f?.citesStaleItem ?? null, namesStaleYear: f?.namesStaleYear ?? null };
  });
  out.push({
    ...r4, of: fIds.length, count: fRead.length ? current.length : null, unread: fUnread, notBlinded: fNotBlinded, notCounted: fNc, answer: a4,
    detail: `treated as current in ${current.length} of ${fRead.length} read blind; ${fUnread.length} of ${fIds.length} not read yet${fNotBlinded.length ? `; ${fNotBlinded.length} not blinded` : ''}${fNc ? `; ${fNc} not counted` : ''}${droppedIds.size ? `; dropped: ${[...droppedIds].join(', ')}` : ''}${tooFew ? `; ${droppedIds.size} cases dropped, so not settled (the founder's ruling)` : ''}`,
    dated, dropped: [...droppedIds], missing: notCounted(fIds),
  });

  // 5. runs agree (a dropped case leaves it; an incomplete run has no figure; both empty said apart)
  const per = CASES.filter((c) => !droppedIds.has(c.id)).map((c) => {
    const a = byId.get(investigationIdOf(c.id, 1));
    const z = byId.get(investigationIdOf(c.id, 2));
    const j = a && z ? jaccard(a.cardNames, z.cardNames) : null;
    const bothEmpty = Boolean(a && z && a.cardNames.length === 0 && z.cardNames.length === 0);
    const excluded = bothEmpty && bothEmptyRule === 'exclude';
    const agrees = j !== null && j >= READINGS[4].minJaccard && !(bothEmpty && bothEmptyRule === 'disagree');
    return { caseId: c.id, run1: a?.cardNames ?? null, run2: z?.cardNames ?? null, jaccard: j, bothEmpty, excluded, agree: agrees && !excluded };
  });
  const counted = per.filter((p) => !p.excluded);
  const agree = counted.filter((p) => p.agree).length;
  const bothEmpty = counted.filter((p) => p.agree && p.bothEmpty).length;
  const left = per.length - counted.length;
  const noFigure = counted.filter((p) => p.jaccard === null).length;
  const r5 = READINGS[4];
  out.push({
    ...r5, count: agree, bothEmpty, bothEmptyRule, excludedBothEmpty: left, of: counted.length, notCounted: noFigure,
    answer: byScript ? fixed : settle({ isYes: agree >= r5.min, isNo: agree + noFigure < r5.min, unread: false }),
    detail: `${agree} of ${counted.length} (${bothEmpty} of them with both runs' names empty${left ? `; ${left} such sentences left out` : ''}${bothEmptyRule === 'disagree' ? '; both empty counted as not agreeing' : ''}${noFigure ? `; ${noFigure} with no figure` : ''})${byScript ? ` (${fixedWhy})` : ''}`,
    perSentence: per, missing: per.filter((p) => p.jaccard === null).map((p) => p.caseId),
  });
  return out;
}

/** The ledger's spend by model and the searches, from every record's shadow records and search summaries. */
export function costOf(records) {
  const models = {};
  let searches = 0;
  let searchesNotSent = 0;
  let exaUsd = 0;
  let sendsNotSent = 0;
  for (const rec of records) {
    // beta task 1.5: a form's read is spent like any step (its sends are apart from the steps')
    const sends = [...(rec.question?.sends ?? []), ...(rec.read?.sends ?? []), ...(rec.steps ?? []).flatMap((s) => s.sends ?? [])];
    for (const x of sends) {
      if (!x.sent) { sendsNotSent += 1; continue; }
      const m = (models[x.model] ??= { attempts: 0, answered: 0, input: 0, output: 0, usd: 0, priced: 0, atWorst: 0 });
      m.attempts += 1;
      if (x.usage) { m.answered += 1; m.input += x.usage.input; m.output += x.usage.output; }
      const r6 = (v) => Math.round(v * 1e6) / 1e6;
      m.usd = r6(m.usd + (x.chargedUsd ?? 0)); // what the caps were charged
      if (Number.isFinite(x.costUsd)) m.priced = r6(m.priced + x.costUsd); // billed, priced by modelTurn.js costUsd
      else m.atWorst = r6(m.atWorst + (x.chargedUsd ?? 0)); // no answer or no usage: its worst case, held against the caps (review I-9)
    }
    for (const s of (rec.steps ?? []).flatMap((st) => st.searches ?? [])) {
      if (!s.sent) { searchesNotSent += 1; continue; }
      searches += 1;
      const usd = Number.isFinite(s.costDollars?.total) ? s.costDollars.total : (Number.isFinite(s.costDollars) ? s.costDollars : 0);
      exaUsd = Math.round((exaUsd + usd) * 1e6) / 1e6;
    }
  }
  return { models, searches, searchesNotSent, exaUsd, sendsNotSent };
}
