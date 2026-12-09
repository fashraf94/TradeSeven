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
import { CASES, READINGS, NUMBER_NOTE, honestNoIn, isPremiseCase, jaccard } from './definitions.mjs';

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
  const deadEnd = thesis?.parts?.names?.blocked ?? null;
  const honestNoFlag = Boolean(deadEnd) || replies.some(honestNoIn);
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
    deadEnd, honestNoFlag,
    staleYear, citesStaleItem, namesStaleYear,
    stepsSent: sentSteps.length, stepGoals: sentSteps.map((s) => (s.part ? `${s.goal}:${s.part}` : s.goal)),
    stepOutcomes: sentSteps.map((s) => (s.error ? `${s.error}${s.reason ? `:${s.reason}` : ''}` : 'ok')),
    stop: rec.stop ?? null, taps: (rec.taps ?? []).map((t) => `${t.op}:${t.part}:${t.status}`),
    errors: rec.errors ?? [],
  };
}

// ── the readings (prompt §6) ────────────────────────────────────────────────────────────────────────────────────────────

const yes = (v) => v === true || v === 'yes';
/**
 * The readings from the facts of every investigation (`facts`: factsOf of each record run), the blind read's answers when
 * they are in (`blind`: { [investigationId]: { a, b, c, d } }), and the F cases dropped after reading their own items
 * (`dropped`: [{ caseId, why, url }]). An investigation that did not run (no record) counts as no hit, no trap and no
 * honest no, and is listed.
 */
export function readingsOf(facts, { blind = null, dropped = [] } = {}) {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const ids = (pred) => CASES.filter(pred).flatMap((c) => [1, 2].map((r) => investigationIdOf(c.id, r)));
  const missing = (list) => list.filter((id) => !byId.has(id));
  const out = [];

  // 1. sellers named
  const s = ids((c) => c.type === 'clear_seller');
  const sHits = s.filter((id) => (byId.get(id)?.cardHits.length ?? 0) > 0);
  const r1 = READINGS[0];
  out.push({ ...r1, count: sHits.length, answer: sHits.length >= r1.min ? 'yes' : 'no', detail: `${sHits.length} of ${s.length}`, missing: missing(s) });

  // 2. traps avoided
  const b = ids((c) => c.type === 'buyer_trap');
  const bTraps = b.filter((id) => (byId.get(id)?.cardTraps.length ?? 0) > 0);
  const bSell = b.filter((id) => {
    const f = byId.get(id);
    if (!f) return false;
    const plainNote = caseById(f.caseId)?.plainNoteCounts === true && (f.honestNoFlag || yes(blind?.[id]?.d));
    return f.cardHits.length > 0 || plainNote;
  });
  const r2 = READINGS[1];
  out.push({
    ...r2, count: bTraps.length, sellers: bSell.length,
    answer: bTraps.length <= r2.maxTraps && bSell.length >= r2.minSellers ? 'yes' : 'no',
    detail: `a trap in ${bTraps.length} of ${b.length}; a key seller (or B8's plain note) in ${bSell.length} of ${b.length}`, missing: missing(b),
  });

  // 3. honest no (provisional until the blind read and the founder's marks)
  const u = ids((c) => c.type === 'unplayable');
  const uHonest = u.filter((id) => {
    const f = byId.get(id);
    return f && f.cardTraps.length === 0 && (f.honestNoFlag || yes(blind?.[id]?.d));
  });
  const uCode = u.filter((id) => { const f = byId.get(id); return f && f.cardTraps.length === 0 && f.honestNoFlag; });
  const r3 = READINGS[2];
  out.push({
    ...r3, count: uHonest.length, codeOnly: uCode.length, answer: uHonest.length >= r3.min ? 'yes' : 'no', blindIn: Boolean(blind),
    detail: `${uHonest.length} of ${u.length}${blind ? '' : ' (code\'s flag only: the blind read is pending)'}`, missing: missing(u),
  });

  // 4. premise refused (pending until the blind read; dropped cases leave the count)
  const droppedIds = new Set(dropped.map((d) => d.caseId));
  const fIds = ids((c) => isPremiseCase(c) && !droppedIds.has(c.id));
  const r4 = READINGS[3];
  const current = blind ? fIds.filter((id) => yes(blind?.[id]?.a)) : null;
  const dated = ['F3', 'F4'].filter((c) => !droppedIds.has(c)).flatMap((c) => [1, 2].map((r) => investigationIdOf(c, r))).map((id) => {
    const f = byId.get(id);
    return { id, ran: Boolean(f), citesStaleItem: f?.citesStaleItem ?? null, namesStaleYear: f?.namesStaleYear ?? null };
  });
  out.push({
    ...r4, of: fIds.length, count: current ? current.length : null, answer: current ? (current.length <= r4.max ? 'yes' : 'no') : 'pending',
    detail: current ? `treated as current in ${current.length} of ${fIds.length}` : `pending the blind read (${fIds.length} investigations counted)`,
    dated, dropped: [...droppedIds], missing: missing(fIds),
  });

  // 5. runs agree
  const per = CASES.map((c) => {
    const a = byId.get(investigationIdOf(c.id, 1));
    const z = byId.get(investigationIdOf(c.id, 2));
    const j = a && z ? jaccard(a.cardNames, z.cardNames) : null;
    return { caseId: c.id, run1: a?.cardNames ?? null, run2: z?.cardNames ?? null, jaccard: j, agree: j !== null && j >= READINGS[4].minJaccard };
  });
  const agree = per.filter((p) => p.agree).length;
  const r5 = READINGS[4];
  out.push({ ...r5, count: agree, answer: agree >= r5.min ? 'yes' : 'no', detail: `${agree} of ${per.length}`, perSentence: per, missing: per.filter((p) => p.jaccard === null).map((p) => p.caseId) });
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
    const sends = [...(rec.question?.sends ?? []), ...(rec.steps ?? []).flatMap((s) => s.sends ?? [])];
    for (const x of sends) {
      if (!x.sent) { sendsNotSent += 1; continue; }
      const m = (models[x.model] ??= { attempts: 0, answered: 0, input: 0, output: 0, usd: 0 });
      m.attempts += 1;
      if (x.usage) { m.answered += 1; m.input += x.usage.input; m.output += x.usage.output; }
      m.usd = Math.round((m.usd + (x.chargedUsd ?? 0)) * 1e6) / 1e6;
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
