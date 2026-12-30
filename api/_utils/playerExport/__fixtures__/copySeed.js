// api/_utils/playerExport/__fixtures__/copySeed.js
//
// Test data for the copy of one player's work (api/_utils/playerExport/): one invited player's pilot data across every
// store of the removal's list, each document in the shape its writer stores, and the removal's own database double to
// hold it. Every sentence, company, link and number is made up.
//
// MARKERS. Each text a player's copy must hold is `kept-<tag>-<n>`; each text it must never hold is `held-<tag>-<n>`
// (an id, a model's name, a cost note, a line our checks took out). `tag` keeps two players apart, so a row can say:
// player a's file holds every `kept-a-…`, no `held-…` at all, and nothing of player b's.

import { IDEA_EVENTS_COLLECTION } from '../../ideaEvents/model.js';
import { makeRemovalDb } from '../../playerRemoval/__fixtures__/removalDoubles.js';

/** The removal's database double: the surface the copy reads by, every call recorded, and no write but a batch's delete. */
export { makeRemovalDb as makeCopyDb };

/**
 * A database whose every write throws, with each attempt recorded in `db.writeAttempts`: a batch, a transaction, a
 * bulk writer, a recursive delete; and, on any document or collection reference it hands out, set, update, create,
 * delete and add (the double's references throw on the first three already; this adds the rest and the record).
 */
export function readOnly(db) {
  const attempts = [];
  const refuse = (name) => () => { attempts.push(name); throw new Error(`test: the copy tried to write (${name})`); };
  const guardRef = (ref) => new Proxy(ref, {
    get(target, key) {
      if (['set', 'update', 'create', 'delete', 'add'].includes(key)) return refuse(String(key));
      const v = target[key];
      if (key === 'collection') return (...a) => guardRef(v.apply(target, a));
      if (key === 'doc') return (...a) => guardRef(v.apply(target, a));
      return v;
    },
  });
  return new Proxy(db, {
    get(target, key) {
      if (key === 'writeAttempts') return attempts;
      if (['batch', 'runTransaction', 'bulkWriter', 'recursiveDelete'].includes(key)) return refuse(String(key));
      const v = target[key];
      if (key === 'collection' || key === 'doc') return (...a) => guardRef(v.apply(target, a));
      return v;
    },
  });
}

/**
 * One invited player's pilot data: `{ docs, kept, held }`. `docs` maps each document's path to the document; `kept`
 * and `held` are the marker texts planted in them. `day` dates everything.
 */
export function copySeed(uid, tag, { day = '2026-12-19' } = {}) {
  const kept = [];
  const held = [];
  const k = (n) => { const s = `kept-${tag}-${n}`; kept.push(s); return s; };
  const h = (n) => { const s = `held-${tag}-${n}`; held.push(s); return s; };
  const at = (hhmm) => `${day}T${hhmm}:00.000Z`;
  const sid = `s_${tag}_1`;
  const sid2 = `s_${tag}_2`;
  const rw = `rw_${tag}_1`;
  const rw2 = `rw_${tag}_2`;

  const formOf = (n, { chosen }) => ({
    input: { text: k(`typed-${n}`), read: 'sentence', symbol: null },
    list: 'research',
    premise: { claim: k(`premise-${n}`), state: 'confirmed', date: day, ageDays: 2, lastConfirmed: day, reason: null, line: k(`premise-line-${n}`), findingId: h(`premise-finding-${n}`) },
    flow: { payers: [{ name: 'Made Up Buyers', symbol: null }], bought: k(`bought-${n}`), paid: [{ name: 'Made Up Chips', symbol: 'MUCH' }] },
    candidates: [{ symbol: 'MUCH', name: 'Made Up Chips', role: 'seller', sells: k(`sells-${n}`), ifRight: 'gains', findingIds: [h(`candidate-finding-${n}`)] }],
    pending: [],
    context: [{ name: 'Made Up Rival', symbol: 'MURV', role: 'rival', why: k(`context-${n}`), ifRight: 'loses' }],
    blocked: null,
    choice: chosen ? { symbol: 'MUCH', name: 'Made Up Chips', by: 'player', fromContext: false } : null,
    fields: {
      question: { state: 'verified', reason: null, text: k(`question-${n}`) },
      fact: { state: 'verified', reason: null, text: k(`fact-${n}`), url: 'https://example.test/report', publishedDate: day, findingId: h(`fact-finding-${n}`) },
      wrongIf: { state: 'verified', reason: null, text: k(`wrong-if-${n}`), check: 'price', awaitingClose: false, value: { percent: 12, direction: 'down', close: 101.5, closeDate: day, level: 89.32, figure: null, date: null } },
      peers: {
        state: 'verified', reason: null, confirmed: true,
        items: [{ symbol: 'MURV', name: 'Made Up Rival', relation: 'rival', why: k(`peer-${n}`), from: 'research', link: null, quote: k(`peer-quote-${n}`), url: 'https://example.test/peer', publishedDate: day, namedAs: 'Made Up Rival', expiresOn: null, dueForRecheck: false, findingId: h(`peer-finding-${n}`) }],
        dropped: [],
      },
      nextCheck: { state: 'verified', reason: null, date: '2026-12-29', rule: 'next_report', what: k(`next-check-${n}`), earningsSymbol: 'MUCH' },
    },
    match: { ok: true, symbol: 'MUCH', failedField: null, reason: null },
    state: 'complete',
    pass: 2,
    next: 'done',
    steps: [{ stepId: `step_${tag}_${n}`, pass: 1, kind: 'find', at: at('09:35'), costUsd: 0.0123, model: h(`step-model-${n}`), searches: 2 }],
    failedSteps: [],
    stepsUsed: 1,
    notes: [{ field: 'fact', reason: k(`note-${n}`), code: h(`note-code-${n}`) }],
    // the model's own line on the route block is stored and never sent (form.js formViewOf)
    route: { state: 'read', kind: 'idea', company: null, area: null, noneKind: null, shown: true, stepId: `read_${tag}_${n}`, at: at('09:31'), line: h(`route-line-${n}`), said: h(`route-said-${n}`) },
    cost: { usd: 0.0456, note: h(`form-cost-${n}`) },
    createdAt: at('09:30'),
    updatedAt: at('09:40'),
  });

  const sessionOf = (id, record, n, { chosen }) => ({
    sessionId: id, userId: uid, shape: 'form', status: 'ended', universe: 'research',
    requestId: h(`request-key-${n}`), itemKey: h(`item-key-${n}`),
    entry: { kind: 'observation', observation: `the opening words of ${id}` },
    // where the direction started (directionPlans/startedFrom.js), on the first form alone; its last field is none the app has
    ...(n === 1 ? { startedFrom: { place: 'x', thought: k(`started-from-${n}`), post: h(`started-from-post-${n}`) } } : {}),
    // the offered direction the plan came from, kept beside `run` (directionPlans/store.js runStartOf), and the board's row with
    // the two facts it keeps for the plan's opening sentence (row.js); on the first form alone. The id goes in no copy, at the
    // top or on the row; the row's kind and its "sells" line go in; the rest of the row (here its `idea`) does not.
    ...(n === 1 ? {
      offerId: h(`offer-id-${n}`),
      planRow: {
        cameFrom: { kind: 'offered', offerId: h(`row-offer-id-${n}`) }, sells: k(`row-sells-${n}`), idea: h(`row-idea-${n}`),
        // more of what a stored row holds, none of it for the file: a copy that took another field of the row would be seen
        direction: h(`row-direction-${n}`), name: h(`row-name-${n}`), question: h(`row-question-${n}`), test: { line: h(`row-test-${n}`) },
      },
      // the run's own block (directionPlans/run.js), with the companies a direction that came to no plan found (named.js). A copy holds
      // none of it: the direction, its form and what was found are in it by their own names
      run: {
        schema: 1, id: h(`run-id-${n}`), forms: [], open: false, ended: at('09:41'), stop: null, wait: null,
        named: [{ symbol: h(`run-named-symbol-${n}`), name: h(`run-named-${n}`) }],
      },
    } : {}),
    lastError: null,
    exchanges: [
      { exchangeId: h(`exchange-${n}-1`), who: 'player', kind: 'step', text: k(`player-said-${n}`), at: at('09:33'), stepId: `step_${tag}_${n}` },
      { exchangeId: h(`exchange-${n}-2`), who: 'partner', kind: 'reply', text: k(`partner-said-${n}`), at: at('09:35'), stepId: `step_${tag}_${n}`, lines: { support: h(`line-ref-${n}`), complication: null, missing: null } },
    ],
    stepsUsed: 1, stepBudget: 6,
    lastStep: { stepId: `step_${tag}_${n}`, status: 'done', error: null, requestKey: h(`step-request-key-${n}`) },
    researchWorkId: record,
    adoption: null,
    retrieval: { searches: 2, costUsd: 0.02, note: h(`retrieval-${n}`) },
    provenance: { model: h(`session-model-${n}`) },
    question: { text: k(`session-question-${n}`), by: 'player', at: at('09:30'), proposedAt: at('09:29') },
    form: formOf(n, { chosen }),
    createdAt: at(n === 1 ? '09:30' : '14:00'),
    updatedAt: at(n === 1 ? '09:40' : '14:10'),
  });

  const findingOf = (id, n, extra = {}) => ({
    findingId: id, kind: 'fact', symbol: 'MUCH', fact: k(`finding-${n}`),
    source: { recordKind: 'web', recordId: h(`finding-record-${n}`), label: k(`finding-source-${n}`), url: 'https://example.test/source' },
    at: at('09:35'), asOf: day, status: 'verified', statusReason: h(`finding-reason-${n}`), supersedes: null, ...extra,
  });

  const recordOf = (id, sessionId, n) => ({
    researchWorkId: id, userId: uid, origin: 'shared_research', sessionId,
    question: k(`record-question-${n}`), state: 'closed', terminalReason: 'answered', endedAt: at('09:40'), createdAt: at(n === 1 ? '09:30' : '14:00'),
    findings: [
      // replaced by the next one: no longer current, so it is not in the copy
      {
        findingId: `f_${tag}_${n}_0`, kind: 'fact', symbol: 'MUCH', fact: h(`finding-replaced-${n}`),
        source: { recordKind: 'web', recordId: null, label: h(`finding-replaced-source-${n}`) }, at: at('09:34'), asOf: day, status: 'verified', statusReason: null, supersedes: null,
      },
      findingOf(`f_${tag}_${n}_1`, `${n}-1`, { supersedes: `f_${tag}_${n}_0` }),
    ],
    summary: { rev: 1, text: k(`summary-${n}`), at: at('09:39'), basedOn: [`f_${tag}_${n}_1`] },
    summaryRevisions: [{ rev: 1, text: `the summary of ${id}`, at: at('09:39') }],
    telemetry: { lastTurnAt: at('09:39'), costUsd: 0.05, model: h(`record-model-${n}`) },
  });

  const plan = {
    schema: 'fantasytrades.plan/1', planId: sid, userId: uid, rev: 3, createdAt: at('10:00'), updatedAt: at('11:00'),
    source: { sessionId: sid, researchWorkId: h('plan-source-record') },
    status: 'following', ended: null,
    choice: { symbol: 'MUCH', name: 'Made Up Chips', by: 'player', fromContext: false, option: 'follow', at: at('10:00') },
    archetype: h('plan-archetype'),
    research: formOf('plan', { chosen: true }),
    known: [{ kind: 'fact', symbol: 'MUCH', relation: null, text: k('known'), quote: k('known-quote'), source: { from: 'research', url: 'https://example.test/known', publishedDate: day, findingId: h('known-finding') }, addedAt: at('10:00') }],
    nextCheck: { date: '2026-12-29', rule: 'next_report', what: k('plan-next-check'), earningsSymbol: 'MUCH', setOn: day },
    health: { state: 'holding', at: at('21:00'), reason: null, strainedChecks: 0, calmChecks: 1 },
    lastCheck: { night: day, checkId: h('plan-last-check'), at: at('11:00'), result: 'read_through' },
    story: [{ at: at('10:00'), day, code: 'started', text: k('story') }],
    wordsVersion: h('plan-words-version'),
    reviewDate: null, marketFacts: null, marketFactsAt: null, storyType: null, horizon: null, marks: null, setup: null, sizing: null, bookIdeaId: null,
  };

  const update = {
    schema: 'fantasytrades.update/1', updateId: h('update-id'), checkId: h('update-check-id'), planId: sid, userId: uid, symbol: 'MUCH', night: day, at: at('11:00'),
    result: 'read_through', health: { before: 'holding', after: 'holding' }, wokenBy: [h('update-woken-by')],
    line: { text: k('update-line'), by: k('update-line-by'), code: h('update-line-code') },
    items: [
      { kind: 'headline', id: h('update-item-id'), title: k('update-item-title'), url: 'https://example.test/news', source: 'example.test', publication: 'Example Wire', publishedDate: day, quote: k('update-item-quote') },
      { kind: 'report', id: h('update-report-id'), symbol: 'MUCH', date: day, period: '2026-09-30', epsActual: 1.21, epsEstimate: 1.1, figures: h('update-report-figures') },
      { kind: 'move', id: h('update-move-id'), symbol: 'MUCH', day, move: 0.051, fundSymbol: 'SMH', fundMove: 0.011, marketSymbol: 'SPY', marketMove: 0.002 },
    ],
    moves: {
      from: '2026-12-17', to: day,
      stock: { symbol: 'MUCH', fromClose: 100, toClose: 105.1, move: 0.051, fromCloseRestated: 100 },
      fund: { symbol: 'SMH', fromClose: 200, toClose: 202.2, move: 0.011 },
      market: { symbol: 'SPY', fromSymbol: 'SPX', fromClose: null, toClose: 600, move: null, reason: h('update-move-reason') },
    },
    figures: h('update-figures'), priceTest: { running: false, why: h('update-price-test'), since: day },
    knownAdded: true, planEnded: false, nextCheckDate: '2026-12-29', wordsVersion: h('update-words-version'),
    read: { headlines: 41, headlinesCut: false, priceNights: 63, reportCalendar: true },
    wokenMoves: [{ kind: 'move', id: h('update-woken-move'), symbol: 'MUCH', day, move: 0.051, fundSymbol: 'SMH', fundMove: 0.011, marketSymbol: 'SPY', marketMove: 0.002 }],
  };

  const eventOf = (n, seq, body) => ({
    schema: 'fantasytrades.event/1', entryId: `ev_${tag}_${n}`, userId: uid, at: at(`10:0${n}`), seq, sessionId: sid, researchWorkId: rw, stepId: null,
    run: null, removed: null, work: null, ...body,
  });

  const docs = {
    [`playerNotices/${uid}`]: { userId: uid, version: 2, acceptedAt: at('09:00') },
    [`playerSpendRefusals/2026-12_${uid}`]: { v: 1, uid, month: '2026-12', counts: { month_limit: 1 }, note: h('refusals'), updatedAt: at('12:00') },
    [`playerSpend/${uid}`]: { v: 1, uid, month: '2026-12', spentMicros: 1200, note: h('ledger'), updatedAt: at('12:00') },
    [`playerSpend/${uid}/ops/op_${tag}_1`]: { uid, kind: 'step', state: 'settled', costMicros: 400, model: h('op-model') },
    [`sharedResearchQuota/${uid}`]: { etDate: day, investigationsOpened: 2, framingsRun: 1, stepCalls: 5, updatedAt: at('12:00') },
    [`ideaWakes/wake_${tag}_1`]: { userId: uid, planId: sid, reason: 'check_date', state: 'open', ruleVersion: 'plan-wake/2', note: h('wake') },
    [`ideaCheckRequests/${sid}`]: {
      schema: 'fantasytrades.checkRequest/1', planId: sid, userId: uid,
      open: { requestId: h('request-open-id'), at: at('15:00'), session: day },
      recent: [{ requestId: h('request-recent-id'), at: '2026-12-10T15:00:00.000Z', session: '2026-12-10', outcome: 'woken', wakeId: h('request-wake-id'), night: '2026-12-10', ruleVersion: h('request-rule-version') }],
      updatedAt: at('15:00'),
    },
    [`ideaChecks/check_${tag}_1`]: { schema: 'fantasytrades.checkRun/1', checkId: `check_${tag}_1`, userId: uid, planId: sid, night: day, state: 'done', record: { paid: [{ model: h('check-model'), costUsd: 0.01 }], line: { text: h('check-line') } }, costUsd: 0.01 },
    [`ideaUpdates/update_${tag}_1`]: update,
    [`ideaPlans/${sid}`]: plan,
    [`ideaPlanIndex/${uid}`]: { userId: uid, following: [sid], note: h('plan-index'), updatedAt: at('10:00') },
    [`researchWork/${rw}`]: recordOf(rw, sid, 1),
    [`researchWork/${rw2}`]: recordOf(rw2, sid2, 2),
    // the dated history stays out of the copy whole, so every text in it is a `held` one; a check's entry holds the
    // check's id and what woke it (ideaEvents/model.js EVENT_DETAIL_SHAPES check_ran)
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_4`]: eventOf(4, Date.parse(at('10:04')) * 10, { kind: 'check_ran', by: 'monitor', summary: h('event-check-summary'), detail: { woke: h('event-check-woke'), outcome: 'quiet', checkId: h('event-check-id') } }),
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_3`]: eventOf(3, Date.parse(at('10:03')) * 10, { kind: 'later_stage_kind', by: 'code', summary: h('event-unknown-summary'), detail: { secret: h('event-unknown-detail') } }),
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_2`]: eventOf(2, Date.parse(at('10:02')) * 10, { kind: 'plan_followed', by: 'player', summary: h('event-followed-summary'), detail: { planId: sid, extra: h('event-extra-detail') } }),
    [`${IDEA_EVENTS_COLLECTION}/ev_${tag}_1`]: eventOf(1, Date.parse(at('10:01')) * 10, {
      kind: 'step_ran', by: 'research', stepId: `step_${tag}_1`, summary: h('event-step-summary'),
      detail: { kind: 'find', searched: true, failed: null, blocked: null },
      run: { model: h('event-run-model'), costUsd: 0.01, tokens: { input: 10, output: 5 } },
      removed: [{ kind: 'sentence', field: 'plain', code: 'forbidden', text: h('event-removed-text'), length: 20, hash: h('event-removed-hash') }],
      work: { query: h('event-work-query'), links: [{ url: h('event-work-link'), passed: false }] },
    }),
    [`sharedResearchSessions/${sid}`]: sessionOf(sid, rw, 1, { chosen: true }),
    [`sharedResearchSessions/${sid2}`]: sessionOf(sid2, rw2, 2, { chosen: false }),
  };
  return { docs, kept, held };
}
