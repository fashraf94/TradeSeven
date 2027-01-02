// src/flagship/__fixtures__/route.js
//
// THE PRICE ROUTE, PLAYED: it stands in for the browser's `fetch` in a test and
// answers from a made-up feed (feed.js). It notes when it was asked what, and
// how many were asked at once. Nothing leaves the test.

import { madeUpFeed } from './feed.js';

/** The moment every made-up feed is asked at: Saturday the 2nd of January 2027, 1:00 AM in New York. */
export const NOW = Date.parse('2027-01-02T06:00:00Z');

/**
 * @param {Object} [o]
 * @param {Object} [o.feed]
 * @param {number} [o.takes]   how long an answer takes, in ms
 * @param {(n: number, address: string) => Object|undefined} [o.says]  what the n-th request gets instead, as far as it is not
 *   the usual: { status, body, cache: the cache's word, takes, fails: no answer at all, silent: none ever }
 */
export function playedRoute({ feed = madeUpFeed({ now: NOW }), takes = 200, says = () => undefined } = {}) {
  const sent = [];
  let open = 0, most = 0;
  const fetch = (address, { signal } = {}) => {
    const own = says(sent.length + 1, address) ?? {}, usual = feed.answerTo(address), { status = usual.status, body = usual.body, cache = null } = own;
    sent.push({ address, at: Date.now() });
    open += 1;
    most = Math.max(most, open);
    return new Promise((answer, fail) => {
      const over = (how) => { open -= 1; how(); };
      signal?.addEventListener('abort', () => over(() => fail(new Error('aborted'))));
      if (own.silent) return;
      setTimeout(() => over(() => (own.fails ? fail(new TypeError('Failed to fetch')) : answer({ ok: status < 300, status, headers: new Headers(cache ? { 'x-vercel-cache': cache } : {}), json: async () => (typeof body === 'string' ? JSON.parse(body) : body) }))), own.takes ?? takes);
    });
  };
  return { fetch, feed, sent, addresses: () => sent.map((s) => s.address), atOnce: () => most };
}
