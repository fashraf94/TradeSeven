// scripts/connections/fakes.mjs
//
// Connections, first build: THE DRY RUN'S MADE-UP WORLD. A search, a model and a price vendor that answer from this file
// alone, so a dry run goes through every pair and every place with no request sent and no key in the process. Every
// text here says it is made up, and no company, source or figure in it is real ("Made Up Co", "Sample Corp",
// "made-up-times.example"), but for the names of four real sites of the kinds that are never a source, which the checks
// must be seen to drop.
//
// The answers are not all good ones, on purpose: a dry run must walk the paths a real run will. By its place in the
// run's order, a pair's made-up answer is the model's own no, a good answer, or one that a check refuses, WITH A SECOND
// TRY PLANTED BEHIND IT: a quote with one letter changed and a fact with "will" are mended on the second try; a fact
// that names a company the page does not hold is given again unchanged, and is refused twice; a fact that is too long
// is followed by the model's own no. One good answer takes a name from the page's second extract. Each search brings
// back two pages that may be shown and six that must be dropped. A few companies come back from the made-up vendor with
// no description or no market value, the made-up model says of a few that they do not belong, and a few smaller
// companies are given a market value above the big ones'.

import { createHash } from 'node:crypto';
import { monthsBefore } from './checks.mjs';
import { lookUpsOf, pairsOf, readList, runOrderOf } from './list.mjs';
import { SECOND_TRY_MARK } from './prompts.mjs';

const hashOf = (text) => parseInt(createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 8), 16);
const tagOf = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 8);

export const MADE_UP_EXTRACT = 'In this made-up extract, Made Up Co buys sample parts from Sample Corp under a 12 year deal signed for the dry run.';
export const MADE_UP_SECOND_EXTRACT = 'A second made-up extract says that the sample parts are shipped from a made-up plant.';
export const MADE_UP_QUOTE = 'Made Up Co buys sample parts from Sample Corp under a 12 year deal';
export const MADE_UP_FACT = 'Made Up Co buys sample parts from Sample Corp for 12 years.';
/** A fact whose last name stands in the page's second extract alone, and neither in the quote nor in the title. */
export const MADE_UP_OTHER_FACT = 'Made Up Co buys sample parts shipped from a Plant.';
/** A fact with more words than a fact may have. */
export const MADE_UP_LONG_FACT = 'Made Up Co buys sample parts from Sample Corp under a 12 year deal signed for the dry run.';
/** A fact that names a company the page does not hold. */
export const MADE_UP_NOWHERE_FACT = 'Made Up Co buys sample parts from Nowhere Corp.';
export const MADE_UP_SOURCE = 'Made Up Times';

/**
 * What a made-up answer is, by the pair's place in the run's order (its last digit), and what the second try brings
 * where a check refused the first: `quote_changed` and `fact_will` are mended, `name_nowhere` is given again unchanged,
 * `fact_long` is followed by the model's own no.
 */
export const DRY_KINDS = Object.freeze(['no', 'quote_changed', 'fact_will', 'name_nowhere', 'fact_long', 'good', 'good', 'good', 'good', 'good_other_extract']);
export const dryKindOf = (position) => DRY_KINDS[position % DRY_KINDS.length];
/** The kinds whose first answer a check refuses, and how each ends after its second try. */
export const DRY_SECOND_TRIES = Object.freeze({ quote_changed: 'row', fact_will: 'row', name_nowhere: 'refused', fact_long: 'not_shown' });

/** The made-up search: eight pages for any question, two that may be shown and six that must be dropped. */
export function madeUpSearch({ today }) {
  const recent = `${monthsBefore(today, 8)}T00:00:00.000Z`;
  const old = `${monthsBefore(today, 48)}T00:00:00.000Z`;
  return async (body) => {
    const tag = tagOf(body?.query);
    const other = ['A made-up extract of a page that must be dropped.'];
    return {
      costDollars: { total: 0 },
      results: [
        { title: `A made-up deal ${tag} | Made Up Times`, url: `https://made-up-times.example/deals/${tag}`, publishedDate: recent, highlights: [MADE_UP_EXTRACT, MADE_UP_SECOND_EXTRACT] },
        { title: 'A made-up page with no day', url: `https://no-day.example/${tag}`, highlights: other },
        { title: 'A made-up page from four years back', url: `https://old-page.example/${tag}`, publishedDate: old, highlights: other },
        { title: 'A made-up forum thread', url: `https://www.reddit.com/r/made-up/${tag}`, publishedDate: recent, highlights: other },
        { title: 'A made-up video', url: `https://www.youtube.com/watch?v=${tag}`, publishedDate: recent, highlights: other },
        { title: 'A made-up tip page', url: `https://www.fool.com/made-up/${tag}`, publishedDate: recent, highlights: other },
        { title: `A second made-up page ${tag} | Sample Daily`, url: `https://sample-daily.example/pages/${tag}`, publishedDate: recent, highlights: ['This made-up extract is about something else and shows no link between the two areas.'] },
        { title: 'A made-up post', url: `https://x.com/made-up/status/${tag}`, publishedDate: recent, highlights: other },
      ],
    };
  };
}

const answerOf = (json) => ({ content: [{ type: 'text', text: JSON.stringify(json) }], usage: { input_tokens: 0, output_tokens: 0 }, stop_reason: 'end_turn' });
const NO = Object.freeze({ shown: false, item: null, quote: null, fact: null, source: null });
const GOOD = Object.freeze({ shown: true, item: 1, quote: MADE_UP_QUOTE, fact: MADE_UP_FACT, source: MADE_UP_SOURCE });

/**
 * A pair's made-up answer, by its place in the run's order. `second`: the answer to the second try, where the first was
 * refused (DRY_SECOND_TRIES).
 */
export function madeUpAnswerOf(position, { second = false } = {}) {
  const kind = dryKindOf(position);
  if (kind === 'no') return NO;
  if (kind === 'quote_changed') return second ? GOOD : { ...GOOD, quote: MADE_UP_QUOTE.replace('deal', 'seal') };
  if (kind === 'fact_will') return second ? GOOD : { ...GOOD, fact: 'Made Up Co will buy sample parts from Sample Corp.' };
  if (kind === 'name_nowhere') return { ...GOOD, fact: MADE_UP_NOWHERE_FACT };
  if (kind === 'fact_long') return second ? NO : { ...GOOD, fact: MADE_UP_LONG_FACT };
  if (kind === 'good_other_extract') return { ...GOOD, fact: MADE_UP_OTHER_FACT };
  return GOOD;
}

/** A company's made-up answer: by its ticker, a few do not belong, and a few copy words the description does not hold. */
export function madeUpCompanyAnswerOf(symbol) {
  const h = hashOf(`company ${symbol}`) % 9;
  if (h === 0) return { symbol, belongs: false, words: null };
  if (h === 1) return { symbol, belongs: true, words: 'makes sample parts for another run' };
  return { symbol, belongs: true, words: 'makes sample parts for the dry run' };
}

/**
 * The made-up model. It reads which turn it is from the answer's fixed form, the pair from the two areas' names in the
 * message, whether it is a second try from the block under the message, and each company from its line of data: it is
 * given nothing a real model is not. A pair's place is its place among the pairs a whole run looks up.
 */
export function madeUpModel({ places }) {
  const placeOf = (id) => places.find((p) => p.id === id);
  const order = runOrderOf(lookUpsOf(pairsOf(places)));
  const byNames = new Map(order.map((pair, position) => [`${placeOf(pair.first).name} | ${placeOf(pair.second).name}`, position]));
  return async (body) => {
    const user = String(body?.messages?.[0]?.content ?? '');
    if (body?.output_config?.format?.schema?.properties?.companies) {
      const companies = user.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line).symbol);
      return answerOf({ companies: companies.map(madeUpCompanyAnswerOf) });
    }
    const first = /^First area: .* \(called "(.+)"\)$/m.exec(user)?.[1];
    const second = /^Second area: .* \(called "(.+)"\)$/m.exec(user)?.[1];
    const position = byNames.get(`${first} | ${second}`);
    if (position === undefined) throw new Error('connections dry run: the made-up model was asked about a pair the list does not look up');
    return answerOf(madeUpAnswerOf(position, { second: user.split('\n').includes(SECOND_TRY_MARK) }));
  };
}

/**
 * The made-up price vendor: a description and a market value for any ticker; a few have no description, a few no market
 * value. A company the list has on the big side of a place is given a big value, any other a small one, and a few of
 * the others a value above every big one, so that the dry run walks "too big for the smaller side" too.
 */
export function madeUpVendor({ places = readList().places } = {}) {
  const big = new Set(places.flatMap((p) => p.big));
  return async (symbol) => {
    const h = hashOf(`vendor ${symbol}`);
    const value = big.has(symbol) ? 50_000_000_000 + (h % 900) * 1_000_000_000 : h % 13 === 0 ? 2_000_000_000_000 : 100_000_000 + (h % 90) * 100_000_000;
    return {
      General: { Code: symbol, Description: h % 23 === 0 ? null : `${symbol} is a made-up company for the dry run. It makes sample parts for the dry run and sells them to made-up buyers.` },
      Highlights: { MarketCapitalization: h % 29 === 0 ? null : value },
    };
  };
}
