// api/_utils/plainLines/__fixtures__/forms.js
//
// Plain plan ideas, Part B: MADE-UP FORMS for the plain lines' tests. The company, the test, the question and every
// other word here are invented: none is a stored form's, a player's or a model's (the build prompt's rule 9: "Tests use
// made-up forms").

/** A made-up company that neither list holds. */
export const ZENTROBE = Object.freeze({ symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.' });

/** The four made-up stored tests, one of each kind, as the fill step stores a test. */
export const STORED_TESTS = Object.freeze({
  figure: Object.freeze({ state: 'filled', check: 'figure', text: 'Zentrobe Sheds reports fewer than the 1,121 sheds it sold in the half year to June 2026.', value: Object.freeze({ figure: '1,121 sheds' }) }),
  date: Object.freeze({ state: 'filled', check: 'date', text: 'Zentrobe Sheds has not opened its second yard by 2027-06-30.', value: Object.freeze({ date: '2027-06-30' }) }),
  news: Object.freeze({ state: 'filled', check: 'news', text: 'Zentrobe Sheds stops selling sheds to builders.', value: null }),
  price: Object.freeze({
    state: 'filled', check: 'price', text: 'Zentrobe Sheds shares fall 20% from their latest close.',
    value: Object.freeze({ percent: 20, direction: 'falls', close: 41.5, closeDate: '2026-12-21', level: 33.2 }),
  }),
});

export const STORED_QUESTION = Object.freeze({ state: 'filled', text: 'Does Zentrobe Sheds still sell more sheds in Harrowgate than it did in 2024?' });

/** What the player typed in the made-up form: it must never reach the second call. */
export const TYPED_WORDS = 'garden sheds are selling out everywhere this spring XYZZY-TYPED';

/**
 * A made-up complete form AS THE FORM STEP STORED ONE ON 11 DEC 2026 (commit 9b6974cb7: sharedResearch/form.js
 * openingFormOf, checkFormTurn and settleFormStep). The older sittings hold forms of that age, and the held-out pass
 * reads them. Its shape is taken from that day's CODE in the repository's history, never from a record on a disk:
 * every key stands where that code puts it. It holds NO `route`: a sentence was not yet read as an idea, an area or a
 * company, so such a form goes out with the route word `area` (directionPlans/row.js cameFromOf).
 * @param {object} [o]
 * @param {'figure'|'date'|'news'|'price'} [o.kind]  the stored test's kind
 * @param {'sentence'|'ticker'} [o.read]  what was typed
 */
export function formOfDecember11({ kind = 'figure', read = 'sentence', over = {} } = {}) {
  const typed = read === 'ticker' ? ZENTROBE.symbol : TYPED_WORDS;
  const finding = (n) => `f_00000000-0000-4000-8000-00000000000${n}`;
  const step = (n, pass, name) => ({ stepId: `00000000-0000-4000-8000-00000000001${n}`, pass, kind: name, searched: true, calls: 1, costUsd: 0.03, elapsedMs: 9000, at: '2026-12-11T15:00:05.000Z' });
  const { state, check, text, value } = STORED_TESTS[kind];
  return {
    schema: 'research-form/v1',
    wordsVersion: 3,
    input: { text: typed, read, symbol: read === 'ticker' ? ZENTROBE.symbol : null },
    list: 'research',
    premise: read === 'ticker' ? null : { claim: 'event', claimSaid: null, stateSaid: 'not_applicable', forcedBy: null, lastConfirmed: null, state: 'not_applicable', findingId: null, date: null, ageDays: null, reason: null, line: 'This is a general trend, not one event XYZZY-PREMISE.' },
    flow: read === 'ticker' ? null : { payers: [], bought: 'sheds', paid: [{ name: ZENTROBE.name, symbol: ZENTROBE.symbol }] },
    candidates: read === 'ticker' ? [] : [{
      symbol: ZENTROBE.symbol, name: ZENTROBE.name, role: 'Supplier', sells: 'a made-up line on what it sells XYZZY-SELLS', ifRight: 'gains', sellsReplaced: false, sellsRemoved: null,
      findingId: finding(1), linkFindingId: finding(2), support: 'this_step', linkFound: 'find_step', nullLink: false, marks: { namedByPlayer: false, findingNamesPlayerCompany: false },
    }],
    pending: [],
    context: [],
    blocked: null,
    choice: { symbol: ZENTROBE.symbol, name: ZENTROBE.name, by: read === 'ticker' ? 'ticker' : 'agent', fromContext: false },
    fields: {
      question: { ...STORED_QUESTION, reason: null, findingIds: [], askedShorter: false },
      fact: { state: 'filled', reason: null, text: 'a made-up finding XYZZY-FACT', findingId: finding(3), url: 'https://example.test/XYZZY-SOURCE', publishedDate: '2026-12-01' },
      wrongIf: { state, reason: null, text, check, value: structuredClone(value), findingIds: [finding(3)], awaitingClose: false },
      peers: {
        state: 'filled', reason: null, dropped: [],
        items: [{ symbol: 'QQZA', name: 'Quillfeather Lanterns', relation: 'competitor', why: 'a made-up line XYZZY-PEER', findingId: finding(4) }, { symbol: 'QQZB', name: 'Dunmarrow Gates', relation: 'supplier', why: 'another made-up line XYZZY-PEER', findingId: finding(5) }],
      },
      nextCheck: { state: 'filled', reason: null, date: '2026-12-18', rule: 'first_check', what: 'a made-up next check XYZZY-NEXT', firstCheckSessions: 5, reviewSessions: 10, earningsWithin15: [], earningsRead: 'ok', earningsSymbol: null },
    },
    match: { ok: true, symbol: ZENTROBE.symbol, findingCompany: ZENTROBE.symbol, sellerRole: read === 'ticker' ? null : 'Supplier', failedField: null, reason: null },
    state: 'complete',
    pass: 2,
    next: 'done',
    steps: read === 'ticker' ? [step(1, 2, 'fill')] : [step(1, 1, 'find'), step(2, 2, 'fill')],
    failedSteps: [],
    stepsUsed: read === 'ticker' ? 1 : 2,
    searches: read === 'ticker' ? 1 : 2,
    costUsd: read === 'ticker' ? 0.03 : 0.06,
    notes: [],
    createdAt: '2026-12-11T15:00:00.000Z',
    updatedAt: '2026-12-11T15:00:05.000Z',
    ...over,
  };
}

/**
 * A made-up complete form.
 * @param {object} [o]
 * @param {'figure'|'date'|'news'|'price'} [o.kind]  the stored test's kind
 * @param {'idea'|'direction'|'one_company'} [o.route]  how the read step routed the typed words
 * @param {'sentence'|'ticker'} [o.read]  what was typed
 * @param {boolean} [o.putForward]  is the chosen company one of the form's candidates?
 */
export function formOf({ kind = 'figure', route = 'idea', read = 'sentence', putForward = true, over = {} } = {}) {
  return {
    state: 'complete',
    pass: 3,
    next: 'done',
    input: { read, symbol: read === 'ticker' ? ZENTROBE.symbol : null, text: read === 'sentence' ? TYPED_WORDS : null },
    // every field a stored route block holds: the ones sharedResearch/formRoute.js builds and the five the route adds
    // when it stores the block (forge/shared-research.js). plainLines.guards.test.js reads both lists from the code,
    // so a field added there fails here. The fields built from the typed words are each marked: none of the block may
    // reach the second call but which of the three routes it was
    route: {
      state: 'read', kind: route, said: route, failed: null, overrode: null, noneKind: null, stepId: '00000000-0000-4000-8000-000000000001',
      calls: 1, costUsd: 0.001, elapsedMs: 400, at: '2026-12-17T15:00:00.000Z',
      named: [{ symbol: 'QQZA', name: 'Quillfeather Lanterns XYZZY-NAMED', by: 'whole' }],
      eventWord: 'XYZZY-EVENT', figure: 'XYZZY-FIGURE',
      area: route === 'direction' ? 'garden sheds XYZZY-AREA' : null,
      company: route === 'one_company' ? `${ZENTROBE.symbol} XYZZY-ROUTED` : null,
      line: 'the model\'s own line on the route XYZZY-ROUTE', shown: 'the line shown for the route XYZZY-SHOWN', wordsVersion: 1,
    },
    choice: { symbol: ZENTROBE.symbol, name: ZENTROBE.name, by: 'player', fromContext: false },
    candidates: putForward
      ? [{ symbol: ZENTROBE.symbol, name: ZENTROBE.name, reason: 'a made-up reason XYZZY-REASON' }, { symbol: 'QQZA', name: 'Quillfeather Lanterns', reason: 'another made-up reason' }]
      : [{ symbol: 'QQZA', name: 'Quillfeather Lanterns', reason: 'another made-up reason' }],
    flow: { payers: ['made-up payers XYZZY-PAYERS'], bought: 'sheds', paid: [ZENTROBE.symbol] },
    fields: {
      question: { ...STORED_QUESTION },
      fact: { state: 'filled', text: 'a made-up finding XYZZY-FACT', source: 'https://example.test/XYZZY-SOURCE' },
      wrongIf: structuredClone(STORED_TESTS[kind]),
      peers: { state: 'filled', items: [{ symbol: 'QQZA', name: 'Quillfeather Lanterns XYZZY-PEER' }] },
      nextCheck: { state: 'filled', text: 'a made-up next check XYZZY-NEXT', date: '2027-02-10' },
    },
    costUsd: 0.0421,
    updatedAt: '2026-12-27T20:00:00.000Z',
    ...over,
  };
}
