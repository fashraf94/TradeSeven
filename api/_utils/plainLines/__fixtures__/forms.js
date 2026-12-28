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
