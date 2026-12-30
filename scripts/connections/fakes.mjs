// scripts/connections/fakes.mjs
//
// Connections, first build: THE DRY RUN'S MADE-UP WORLD. A search, a model and a price vendor that answer from this file
// alone, so a dry run goes through every pair and every place with no request sent and no key in the process. Every
// text here says it is made up, and no company, source or figure in it is real ("Made Up Co", "Sample Corp",
// "made-up-times.example"), but for two things the checks must be seen to refuse: one real company's name in a made-up
// sentence, and the names of four real sites of the kinds that are never a source.
//
// The answers are not all good ones, on purpose: a dry run must walk the paths a real run will. By its place in the
// run's order, a pair's made-up answer is the model's own no, a quote with one letter changed, a fact with "will", a
// sentence that names a company, a buyer no listed group may fit, or a good answer. Each search brings back two pages
// that may be shown and six that must be dropped. A few companies come back from the made-up vendor with no description
// or no market value, and the made-up model says of a few that they do not belong.

import { createHash } from 'node:crypto';
import { monthsBefore } from './checks.mjs';
import { pairsOf, runOrderOf } from './list.mjs';

const hashOf = (text) => parseInt(createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 8), 16);
const tagOf = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 8);

export const MADE_UP_EXTRACT = 'In this made-up extract, Made Up Co buys sample parts from Sample Corp under a 12 year deal signed for the dry run.';
export const MADE_UP_SECOND_EXTRACT = 'A second made-up extract says that the sample parts are shipped from a made-up plant.';
export const MADE_UP_QUOTE = 'Made Up Co buys sample parts from Sample Corp under a 12 year deal';
export const MADE_UP_FACT = 'Made Up Co buys sample parts from Sample Corp for 12 years.';
export const MADE_UP_SOURCE = 'Made Up Times';
/** A pair's made-up sentence: both places' names, and the words "made-up". */
export const madeUpSayOf = (first, second) => `${first.name} use ${second.name.toLowerCase()} in this made-up line.`;

/** What a made-up answer is, by the pair's place in the run's order (its last digit). */
export const DRY_KINDS = Object.freeze(['no', 'quote_changed', 'fact_will', 'say_company', 'no_buyer', 'good', 'good', 'good', 'good', 'good']);
export const dryKindOf = (position) => DRY_KINDS[position % DRY_KINDS.length];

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
const NO = Object.freeze({ shown: false, item: null, quote: null, buys: null, fact: null, say: null, source: null });

/** The buyer that fits a pair's first listed row. */
function fittingBuysOf(pair) {
  const row = pair.rows[0];
  if (row.group === 'goesWith') return 'together';
  return (row.group === 'needs') === (row.place === pair.first) ? 'first' : 'second';
}
/** A buyer that fits none of a pair's rows, unless one of them is "goes with". */
const unfittingBuysOf = (pair) => (pair.rows.some((r) => r.group === 'goesWith') ? 'together' : fittingBuysOf(pair) === 'first' ? 'second' : 'first');

/** A pair's made-up answer, by its place in the run's order. */
export function madeUpAnswerOf(pair, position, placeOf) {
  const kind = dryKindOf(position);
  if (kind === 'no') return NO;
  const good = { shown: true, item: 1, quote: MADE_UP_QUOTE, buys: fittingBuysOf(pair), fact: MADE_UP_FACT, say: madeUpSayOf(placeOf(pair.first), placeOf(pair.second)), source: MADE_UP_SOURCE };
  if (kind === 'quote_changed') return { ...good, quote: MADE_UP_QUOTE.replace('deal', 'seal') };
  if (kind === 'fact_will') return { ...good, fact: 'Made Up Co will buy sample parts from Sample Corp.' };
  if (kind === 'say_company') return { ...good, say: 'Nvidia chips are in this made-up line.' };
  if (kind === 'no_buyer') return { ...good, buys: unfittingBuysOf(pair) };
  return good;
}

/** A company's made-up answer: by its ticker, a few do not belong, and a few copy words the description does not hold. */
export function madeUpCompanyAnswerOf(symbol) {
  const h = hashOf(`company ${symbol}`) % 9;
  if (h === 0) return { symbol, belongs: false, does: null, words: null };
  if (h === 1) return { symbol, belongs: true, does: 'Sample parts for the dry run', words: 'makes sample parts for another run' };
  return { symbol, belongs: true, does: 'Sample parts for the dry run', words: 'makes sample parts for the dry run' };
}

/**
 * The made-up model. It reads which turn it is from the answer's fixed form, the pair from the two areas' names in the
 * message, and each company from its line of data: it is given nothing a real model is not.
 */
export function madeUpModel({ places }) {
  const placeOf = (id) => places.find((p) => p.id === id);
  const order = runOrderOf(pairsOf(places));
  const byNames = new Map(order.map((pair, position) => [`${placeOf(pair.first).name} | ${placeOf(pair.second).name}`, { pair, position }]));
  return async (body) => {
    const user = String(body?.messages?.[0]?.content ?? '');
    if (body?.output_config?.format?.schema?.properties?.companies) {
      const companies = user.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line).symbol);
      return answerOf({ companies: companies.map(madeUpCompanyAnswerOf) });
    }
    const first = /^First area: .* \(called "(.+)"\)$/m.exec(user)?.[1];
    const second = /^Second area: .* \(called "(.+)"\)$/m.exec(user)?.[1];
    const found = byNames.get(`${first} | ${second}`);
    if (!found) throw new Error('connections dry run: the made-up model was asked about a pair the list does not hold');
    return answerOf(madeUpAnswerOf(found.pair, found.position, placeOf));
  };
}

/** The made-up price vendor: a description and a market value for any ticker; a few have no description, a few no market value. */
export function madeUpVendor() {
  return async (symbol) => {
    const h = hashOf(`vendor ${symbol}`);
    return {
      General: { Code: symbol, Description: h % 23 === 0 ? null : `${symbol} is a made-up company for the dry run. It makes sample parts for the dry run and sells them to made-up buyers.` },
      Highlights: { MarketCapitalization: h % 29 === 0 ? null : 100_000_000 + (h % 9000) * 100_000_000 },
    };
  };
}
