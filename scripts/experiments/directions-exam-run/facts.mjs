// scripts/experiments/directions-exam-run/facts.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — WHAT ONE SITTING SHOWS, worked out from its record. Pure functions: a record in, facts out.
// The two pages are written from these facts alone (print.mjs): the exam owner's print, which holds sentences, companies
// and the model's own lines and stays outside the repository, and the counts page, which holds ids and counts only.
//
// THE FIRST LOOK IS COUNTED ONCE. The forms of a run opened from a direction each start with a copy of the first look's
// facts and of its cost. So the first look's facts are listed once for the case, a form lists the ids it still holds and
// its OWN new facts, and a form's calls and cost are the ones made for that form alone (seams.mjs marks each call with
// the form it was made for and the part of the work it was made in).

import { takenFromTheWords } from './drive.mjs';
import { plainLinesOf } from './wording.mjs';

const usdOf = (micros) => micros / 1_000_000;
const microsOf = (usd) => Math.round((Number.isFinite(usd) ? usd : 0) * 1_000_000);
const chargedOf = (call) => microsOf(call.response?.chargedUsd ?? call.error?.chargedUsd ?? call.chargedUsd ?? 0);
const jsonOf = (text) => { try { return JSON.parse(text); } catch { return null; } };
const str = (v) => (typeof v === 'string' && v.trim() !== '' ? v : null);

/** The calls of some sends and searches, counted. */
const spendOf = (sends, searches) => ({
  calls: sends.filter((s) => s.sent).length, searches: searches.filter((s) => s.sent).length, usd: usdOf([...sends, ...searches].reduce((n, c) => n + chargedOf(c), 0)),
});

// ── the read ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The route the read gave. `said`: the model's own reading, null when none came back; `readFailed`: why no reading came
 * back, or null. A failed read is routed as an idea by the app's own rule: it is marked as failed, and is never the
 * model saying idea. `asideFrom`: what a direction leaves out, whole, as the route holds it (the companies with how each
 * was read, their other share classes, the words without the phrase); null where the route has none.
 */
export function routeOf(route, tools) {
  if (!route || route.state !== 'read') return null;
  return {
    kind: route.kind, said: route.said ?? null, readFailed: route.failed ?? null, overrode: route.failed ? null : route.overrode ?? null, noneKind: route.noneKind ?? null,
    named: (route.named ?? []).map((n) => ({ symbol: n.symbol, name: n.name, by: n.by })), eventWord: route.eventWord ?? null, figure: route.figure ?? null,
    area: route.area ?? null, company: route.company ? { ...route.company, list: tools.listOf(route.company.symbol) } : null, line: route.line ?? null, wordsVersion: route.wordsVersion ?? null,
    asideFrom: route.asideFrom ?? null,
  };
}

// ── the companies the first look proposed ───────────────────────────────────────────────────────────────────────────────

const sameCompany = (a, b) => (a?.symbol && b?.symbol ? a.symbol === b.symbol : Boolean(a?.name) && a?.name === b?.name);
const codeOf = (c) => (c?.detail ? `${c.reason}:${c.detail}` : (c?.reason ?? null));

/**
 * Every company the first look put forward or kept as context, with what it became by the first look's end:
 *   code     why it stood where it did after the first step
 *   became   candidate, context, still_waiting or left_out; `becameCode`: the reason, after the link step where it waited
 * And every name the app took out of the model's answer (`removed`), as the model wrote it.
 */
export function proposedOf(tried, tools) {
  const first = tried.afterFirstStep;
  if (!first) return [];
  const row = (c, at, code, became, becameCode) => ({ name: c.name ?? null, symbol: c.symbol ?? null, list: tools.listOf(c.symbol), role: c.role ?? null, at, code, became, becameCode });
  const last = tried.firstLook ?? first;
  const out = [
    ...first.candidates.map((c) => row(c, 'candidate', c.linkFound ?? 'kept', 'candidate', c.linkFound ?? 'kept')),
    ...first.pending.map((c) => {
      const b = tried.became.find((x) => sameCompany(x, c));
      return row(c, 'waiting_for_a_link', c.reason ?? 'waiting', b?.became ?? 'still_waiting', b?.code ?? null);
    }),
    ...first.context.map((c) => row(c, 'context', codeOf(c), 'context', codeOf(c))),
  ];
  // a company the link step itself added to the context
  for (const c of last.context) if (!out.some((r) => sameCompany(r, c))) out.push(row(c, 'added_after', codeOf(c), 'context', codeOf(c)));
  return out;
}

/** A company's name taken out of a first look's answer is the first look's; one taken out of the related companies is that form's. */
const ofTheForm = (r) => r.kind === 'name' && r.field === 'peers';
const eventsOf = (form, kind) => (form?.events ?? []).filter((e) => e.kind === kind);
/** What the app's checks took out of a form's answers, in order, with the step each came from. */
const removedOf = (form) => eventsOf(form, 'step_ran').flatMap((e) => (e.removed ?? []).map((r) => ({ step: e.detail?.kind ?? null, ...r })));

// ── one fact ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A finding as the print shows it. `date` and where it came from: the source's own publication date, else the day the
 * finding states (marked as worked out, since no source gave it), else undated. `company`: the one it is stored under;
 * with none, whether the app's strict name test finds the form's own company in its text, and which others.
 */
export function factOf(f, { urls, own = null, tools }) {
  const url = f.source?.recordKind === 'retrieval' ? f.source.url ?? null : null;
  const published = url ? urls.get(url) ?? null : null;
  const day = tools.publishedDayOf(f, urls);
  const stored = str(f.symbol) ? { symbol: f.symbol, name: tools.nameOf(f.symbol) } : null;
  const named = stored ? null : tools.companiesNamedIn(f.fact);
  return {
    findingId: f.findingId, kind: f.kind ?? null, status: f.status ?? null, text: f.fact ?? null, url, date: day, dateFrom: day === null ? 'undated' : published ? 'the source' : 'worked_out', company: stored,
    namesOwn: stored || !own ? null : tools.namesStockOf(f.fact, own), namesOthers: named ? named.filter((n) => n.symbol !== own?.symbol) : [],
  };
}

// ── one filled form ─────────────────────────────────────────────────────────────────────────────────────────────────────

const FIELDS = Object.freeze(['question', 'fact', 'wrongIf', 'peers', 'nextCheck']);

/** Everything the exam's owner asked for of one filled form (5.2 of the build prompt of 27 Dec 2026, F1 and F2 of its go). */
export function filledFormOf(tried, form, n, tools) {
  const { session, findings } = form;
  const f = session.form;
  const own = { symbol: f.choice.symbol, name: f.choice.name ?? tools.nameOf(f.choice.symbol) };
  const urls = tools.searchedUrlsOf(session, []);
  const firstLook = tried.firstLook?.findings ?? [];
  const isFirstLook = (x) => firstLook.some((y) => y.findingId === x.findingId && y.fact === x.fact);
  const w = f.fields.wrongIf ?? {};
  const nc = f.fields.nextCheck ?? {};
  const fact = f.fields.fact ?? {};
  const q = f.fields.question ?? {};
  const cited = findings.find((x) => x.findingId === fact.findingId) ?? null;
  const removed = removedOf(form);
  const view = (tried.view?.forms ?? []).find((x) => x.sessionId === form.sessionId) ?? null;
  const mine = (c) => c.sessionId === form.sessionId && c.phase === 'form';
  const reads = tried.market.filter((m) => m.sessionId === form.sessionId);
  const evidence = tools.evidenceOf({ form: f, findings, urls, finishedDay: tools.dayOf(f.updatedAt) });
  return {
    n, sessionId: form.sessionId, symbol: own.symbol, name: own.name, list: tools.listOf(own.symbol), chosenBy: f.choice.by ?? null,
    state: f.state, playerLine: view?.line ?? null, blocked: f.blocked ?? null, notes: (f.notes ?? []).map((x) => ({ code: x.code, field: x.field, reason: x.reason ?? null })),
    failedSteps: (f.failedSteps ?? []).map((s) => ({ kind: s.kind, failed: s.failed })), searchFailed: (f.steps ?? []).filter((s) => s.searchFailed).length, steps: (f.steps ?? []).map((s) => s.kind),
    openFields: FIELDS.filter((k) => f.fields[k]?.state !== 'filled').map((k) => ({ field: k, state: f.fields[k]?.state ?? null, reason: f.fields[k]?.reason ?? null })),
    holds: findings.filter(isFirstLook).map((x) => x.findingId), own: findings.filter((x) => !isFirstLook(x)).map((x) => factOf(x, { urls, own, tools })),
    theFact: fact.state === 'filled' || fact.text ? { state: fact.state, text: fact.text ?? null, findingId: fact.findingId ?? null, url: fact.url ?? null, date: fact.publishedDate ?? null, dateFrom: cited ? factOf(cited, { urls, own, tools }).dateFrom : null, fromLink: fact.fromLink === true } : null,
    wrongIf: { state: w.state ?? null, text: w.text ?? null, check: w.check ?? null, value: w.value ?? null, reason: w.reason ?? null },
    question: { state: q.state ?? null, text: q.text ?? null, reason: q.reason ?? null },
    refusedQuestions: removed.filter((r) => r.kind === 'question').map((r) => ({ step: r.step, code: r.code, text: r.text })),
    refusedLines: removed.filter((r) => r.kind === 'sentence').map((r) => ({ step: r.step, field: r.field, code: r.code, text: r.text })),
    removedNames: removed.filter(ofTheForm).map((r) => ({ step: r.step, name: r.name, symbol: r.symbol, code: r.code })),
    wording: plainLinesOf(session, tools.wording),
    nextCheck: { state: nc.state ?? null, date: nc.date ?? null, what: nc.what ?? null, rule: nc.rule ?? null, symbol: nc.earningsSymbol ?? null, dateFrom: nc.rule === 'earnings' ? 'a report date' : nc.date ? 'worked_out' : null, datesRead: nc.earningsRead ?? null, datesMissing: [...new Set(reads.filter((m) => m.what === 'report_dates').flatMap((m) => m.missing))], reason: nc.reason ?? null },
    peers: (f.fields.peers?.items ?? []).map((p) => ({ symbol: p.symbol ?? null, name: p.name ?? null, relation: p.relation ?? null })),
    evidence, notInSnapshot: reads.some((m) => m.missing.includes(own.symbol)), marketReads: reads.map((m) => ({ what: m.what, answer: m.answer, missing: m.missing })),
    // this form's own calls: the first look's are the case's
    ...spendOf(tried.sends.filter(mine), tried.searches.filter(mine)),
  };
}

// ── one sitting ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Every call that did not come back whole: which step, why, and whether the app tried again is the next line's to say. */
const failedTriesOf = (tried) => [
  ...tried.sends.filter((s) => s.error).map((s) => ({ what: s.kind, sessionId: s.sessionId, why: s.error.status !== null ? `status_${s.error.status}` : 'no_answer', name: s.error.name })),
  ...tried.sends.filter((s) => s.response && jsonOf(s.response.text) === null).map((s) => ({ what: s.kind, sessionId: s.sessionId, why: s.response.stopReason === 'max_tokens' ? 'answer_cut_short' : s.response.stopReason === 'refusal' ? 'refused_by_the_model' : 'answer_unreadable', name: null })),
  ...tried.searches.filter((s) => s.error).map((s) => ({ what: 'search', sessionId: s.sessionId, why: s.error.message.startsWith('Exa API error') ? `status_${s.error.message.slice(14, 17)}` : 'no_answer', name: null })),
];

function triedFactsOf(tried, part, tools) {
  const first = tried.forms[0]?.session?.form ?? null;
  const filled = part === 'whole_run' || part === 'filled_form' ? tried.forms.filter((x) => x.session.form.choice) : [];
  const route = routeOf(tried.route, tools);
  // the whole of the words was one listed company: the app's code took it, and no read was made
  const fromWords = takenFromTheWords(first) && first.choice ? { symbol: first.choice.symbol, name: first.choice.name ?? tools.nameOf(first.choice.symbol), list: tools.listOf(first.choice.symbol) } : null;
  // a read that was sent and left no route on the form (its save was lost) failed too
  const readFailed = route?.readFailed ?? (!route && tried.sends.some((s) => s.kind === 'read' && s.sent) ? 'not_stored' : null);
  const kept = fromWords || first?.route?.kind === 'one_company'
    ? [{ symbol: first.choice?.symbol ?? null, name: first.choice?.name ?? null }].filter((c) => c.symbol)
    : (tried.firstLook?.candidates ?? []).map((c) => ({ symbol: c.symbol, name: c.name, role: c.role ?? null, sells: c.sells ?? null, linkFindingId: c.linkFindingId ?? null }));
  const firstUrls = tried.forms[0] ? tools.searchedUrlsOf(tried.forms[0].session, []) : new Map();
  const looked = (c) => c.phase === 'first_look';
  return {
    attempt: tried.attempt, stop: tried.stop, waits: tried.waits, asTyped: tried.asTyped, onTheWiderList: tried.onTheWiderList, moves: tried.requests.length - 1, elapsedMs: tried.elapsedMs, route, fromWords, readFailed,
    proposed: proposedOf(tried, tools), removedNames: tried.forms[0] ? removedOf(tried.forms[0]).filter((r) => r.kind === 'name' && !ofTheForm(r)).map((r) => ({ name: r.name, symbol: r.symbol, code: r.code })) : [],
    waited: tried.afterFirstStep?.pending.length ?? 0, kept: kept.map((c) => ({ ...c, list: tools.listOf(c.symbol) })),
    firstLookSteps: tried.firstLook?.steps ?? [], firstLookFailedSteps: (tried.forms[0]?.session.form.failedSteps ?? []).filter((s) => ['find', 'area', 'link'].includes(s.kind)).map((s) => ({ kind: s.kind, failed: s.failed })),
    areaWordsVersion: first?.areaWordsVersion ?? null, blocked: first?.blocked ?? null,
    firstLookFacts: (tried.firstLook?.findings ?? []).map((x) => factOf(x, { urls: firstUrls, tools })),
    forms: filled.map((x, i) => filledFormOf(tried, x, i + 1, tools)),
    leftOut: tried.view?.leftOut ?? [], runLine: tried.view?.message ?? null, ending: tried.view?.ending ?? null,
    failedTries: failedTriesOf(tried), notSent: [...tried.sends, ...tried.searches].filter((s) => s.notSent).length,
    firstLookSpend: spendOf(tried.sends.filter(looked), tried.searches.filter(looked)),
    ...spendOf(tried.sends, tried.searches),
    refusedRequests: tried.requests.filter((r) => r.status !== 200).map((r) => ({ op: r.op, status: r.status, error: r.error, reason: r.reason })),
  };
}

/**
 * The facts of one sitting's record (drive.mjs sitCase). The counted try's, with the first try beside it when the read's
 * cut-off gave the case one more; the case's calls, searches and cost are both tries' (`callsBoth` and so on).
 * @param {object} tools  the app's own functions: listOf, nameOf, companiesNamedIn, namesStockOf, searchedUrlsOf,
 *   publishedDayOf, evidenceOf, dayOf; and `wording` (wording.mjs wordingStateOf's answer)
 */
export function factsOf(record, tools) {
  const counted = triedFactsOf(record.counted, record.part, tools);
  const firstTry = record.firstTry ? triedFactsOf(record.firstTry, record.part, tools) : null;
  const both = (k) => counted[k] + (firstTry?.[k] ?? 0);
  return { id: record.id, part: record.part, run: record.run, ...counted, firstTry, callsBoth: both('calls'), searchesBoth: both('searches'), usdBoth: both('usd') };
}

/**
 * The totals by part, from the ledger's own lines: every call the cap counted, whichever try it was made in. A line that
 * names no form is counted apart (`notTied`): no call of this run should be one.
 */
export function totalsOf(lines) {
  const by = {};
  const add = (key, l) => {
    const t = (by[key] ??= { calls: 0, searches: 0, micros: 0, notTied: 0 });
    if (l.what === 'model') t.calls += 1; else t.searches += 1;
    t.micros += l.micros;
    if (!l.sessionId) t.notTied += 1;
  };
  for (const l of lines) { add(l.part ?? 'no_part', l); add('all', l); }
  return Object.fromEntries(Object.entries(by).map(([k, t]) => [k, { calls: t.calls, searches: t.searches, usd: usdOf(t.micros), notTied: t.notTied }]));
}
