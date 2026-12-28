// scripts/experiments/directions-exam-run/fakes.mjs
//
// The directions-3 exam's run — THE DRY RUN'S MADE-UP MODEL, SEARCH AND MARKET. A dry run proves the harness end to end
// with no request leaving the process. Nothing about any sentence is learned from it.
//
// THEY ANSWER FROM THE REQUEST ALONE: the step by the fields its answer must hold, the case by the player's words the
// request carries, the company by the one the request names. They never see a case's id or its part, and they have no
// answer key: a request they were not written for is refused as the vendor refuses one (a status), which halts the run.
//
// The companies are listed ones, because the app's own checks need names it knows. What is said of them is made up.

import { getPreviousSessionDate } from '../../../src/utils/marketCalendar.js';
import { GAME_COMPANY_NAMES } from '../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { MARKET_SCHEMA, MARKET_WINDOW_DAYS } from './market.mjs';
import { kindOfBody } from './seams.mjs';
import { isWordingCall, madeUpWordingOf } from './wording.mjs';

const C = Object.freeze({ DE: 'Deere', CAT: 'Caterpillar', AGCO: 'AGCO', ETN: 'Eaton' });
const direction = (area) => ({ reading: 'direction', area });
const idea = { reading: 'idea' };
/**
 * What the made-up model does with each sentence of the made-up pack:
 *   read     its reading; `cut`: 'once' (every other read of it runs out of time) or 'always'
 *   found    the companies its first step puts forward; `noLink`: named with no link, so they wait for the link step
 *   linked   of those that waited, the ones the link step finds a link for
 *   fills    by company, what each of its fills in turn is: 'ok', 'price', 'figure' or 'news' (whole, with that kind of
 *            test), 'bad_question', 'advice' (a line the app's checks take out), 'bad_peer' (a related company whose name
 *            they take out; after another with a "+"), 'unreadable' (the step fails)
 *   noSearch by company: its first search of each form fails
 */
export const SCRIPTS = Object.freeze({
  'I like companies that make farm machines. How can we play them?': { read: direction('farm machines'), found: ['DE', 'CAT', 'AGCO'] },
  'Farmers are buying more tractors this year.': { read: idea, found: ['DE'], noLink: ['DE'], linked: ['DE'] },
  // words that are one company's name and nothing else: the app makes no read of them
  'Deere & Company': {}, 'Caterpillar shares': {}, Caterpillar: { fills: { CAT: ['news'] } }, 'Deere stock': { fills: { DE: ['bad_peer'] } },
  'What about Deere?': { read: { reading: 'one_company', company: { name: 'Deere', symbol: null } } },
  'Tell me something good.': { read: { reading: 'none', noneKind: 'too_loose' } },
  'Something good happened just now.': { read: { reading: 'none', noneKind: 'too_loose' }, found: [] },
  'I like companies that build ladders to the moon.': { read: direction('ladders to the moon'), found: [] },
  'I like companies that make garden tools.': { read: direction('garden tools'), found: ['DE', 'CAT'], noLink: ['CAT'], linked: [] },
  'I like companies that lay railway track.': { read: direction('railway track'), cut: 'once' },
  'I like companies that make paint.': { read: direction('paint'), cut: 'always' },
  'Is the whole market going up?': { read: { reading: 'none', noneKind: 'market_view' } },
  'I like companies that make heavy machines. What should we look at?': {
    read: direction('heavy machines'), found: ['DE', 'CAT', 'AGCO'], fills: { DE: ['bad_question', 'price'], CAT: ['unreadable', 'figure+bad_peer'], AGCO: ['price', 'news'] }, noSearch: ['CAT'],
  },
  'Builders are renting more diggers this year.': { read: idea, found: ['CAT'], fills: { CAT: ['advice'] } },
  'I like companies that sell hay.': { read: direction('hay'), cut: 'always', found: ['DE'] },
  'What about Caterpillar?': { read: { reading: 'one_company', company: { name: 'Caterpillar', symbol: null } }, fills: { CAT: ['news'] } },
  'Hello there, how are you?': { read: { reading: 'none', noneKind: 'not_research' } },
  'I like companies that make balers.': { read: direction('balers'), found: ['DE'], cut: 'once' },
  'I like companies that make cranes.': { read: direction('cranes'), found: ['CAT', 'DE'], fills: { CAT: ['price'] } },
  'Cities are ordering more snow ploughs this year.': { read: idea, found: ['DE'], fills: { DE: ['news'] } },
  'Tell me about Deere.': { read: { reading: 'one_company', company: { name: 'Deere', symbol: null } }, fills: { DE: ['price'] } },
  'I like companies that dig on the moon.': { read: direction('digging on the moon'), found: [] },
});

const squeeze = (s) => String(s).replace(/\s+/g, ' ').trim();
/** A vendor's refusal of a request: it has a status, so the run halts on it. */
const refusal = (why) => Object.assign(new Error(`the made-up model: ${why}`), { status: 400 });
/** What the SDK throws when a call is cut at the app's own deadline. */
const cutOff = () => Object.assign(new Error('Request was aborted.'), { name: 'AbortError' });

const answerOf = (body, output) => {
  const text = typeof output === 'string' ? output : JSON.stringify(output);
  return {
    id: 'made-up', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text }],
    usage: { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: Math.ceil(text.length / 4) },
  };
};

const named = (s) => ({ name: C[s], symbol: s });
const linkFact = (s, i, tempId) => ({ tempId, kind: 'relationship', fact: `${C[s]} sells made-up machines to made-up buyers.`, symbol: s, company: C[s], item: i, date: null });
const sellsLine = (s) => `${C[s]} sells made-up machines that made-up buyers pay for.`;
function firstStepOf(script, kind) {
  const found = script.found ?? [];
  const linked = found.filter((s) => !(script.noLink ?? []).includes(s));
  const parts = {
    findings: linked.map((s, i) => linkFact(s, i, `t${i + 1}`)),
    candidates: found.map((s) => ({ ...named(s), role: 'Product owner', sells: sellsLine(s), ifRight: 'gains', link: linked.includes(s) ? `t${linked.indexOf(s) + 1}` : null })),
    context: [], plain: found.length ? 'These made-up lines name who sells the machines.' : 'No company was found.',
  };
  return kind === 'area' ? { ...parts, sellers: found.map(named) }
    : { ...parts, flow: { payers: [], bought: 'made-up machines', paid: found.map(named) }, premise: { claim: 'none', state: 'not_applicable', ref: null, line: 'This is a general trend.' } };
}

function fillOf(s, asked, withFindings) {
  const [what, more = what] = asked.split('+');
  const [a, b] = Object.keys(C).filter((x) => x !== s);
  const name = C[s];
  const tests = {
    price: { text: `${name}'s shares fall more than 15% from today's close`, check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] },
    figure: { text: `${name}'s made-up sales stay under 40 million dollars`, check: 'figure', direction: null, percent: null, date: null, figure: '40 million', refs: ['t1'] },
    news: { text: `${name} says its made-up orders are falling`, check: 'news', direction: null, percent: null, date: null, figure: null, refs: ['t1'] },
  };
  return {
    ...(withFindings ? { findings: [
      { tempId: 't1', kind: 'earnings_fact', fact: `${name} reported made-up sales of 40 million dollars.`, symbol: s, company: name, item: 0, date: null },
      { tempId: 't2', kind: 'relationship', fact: `${C[a]} sells machines that compete with ${name}.`, symbol: a, company: C[a], item: 1, date: null },
      { tempId: 't3', kind: 'relationship', fact: `${C[b]} supplies made-up parts to ${name}.`, symbol: b, company: C[b], item: 2, date: null },
    ] } : {}),
    question: what === 'bad_question' ? `Should you buy ${name} shares now?` : `Will ${name}'s made-up sales keep growing through next year?`,
    fact: 't1', wrongIf: tests[what] ?? tests.news,
    peers: [
      { ...named(a), relation: 'competitor', why: `${C[a]} competes with ${name} for the same buyers.`, ref: 't2' },
      { ...named(b), relation: 'supplier', why: `${C[b]} supplies parts that go into what ${name} sells.`, ref: 't3' },
      ...(more === 'bad_peer' ? [{ name: 'You Should Buy Machines', symbol: null, relation: 'supplier', why: `It supplies parts to ${name}.`, ref: 't3' }] : []),
    ],
    whatToCheck: `Whether ${name}'s made-up orders keep growing.`,
    plain: what === 'advice' ? `You should buy ${name} now. ${name} reported made-up sales.` : `${name} reported made-up sales.`,
  };
}

/** The made-up model: `(body, options) => answer`, in the model API's own shape. */
export function madeUpModel({ scripts = SCRIPTS } = {}) {
  const asked = new Map();
  /** Which time this same thing is asked, from 0. */
  const nth = (...key) => { const k = key.join('\n'); const n = asked.get(k) ?? 0; asked.set(k, n + 1); return n; };
  return async (body) => {
    if (isWordingCall(body)) return answerOf(body, madeUpWordingOf(body));
    const kind = kindOfBody(body);
    if (kind === 'other') throw refusal('a request it was not written for');
    const user = String(body.messages?.[0]?.content ?? '');
    const words = squeeze(/^The player's words(?: \(their observation, not a fact\))?: (.*)$/m.exec(user)?.[1] ?? '');
    const script = Object.hasOwn(scripts, words) ? scripts[words] : null;
    if (!script) throw refusal('words it was not written for');
    if (kind === 'read') {
      const n = nth(words, 'read');
      if (script.cut === 'always' || (script.cut === 'once' && n % 2 === 0)) throw cutOff();
      return answerOf(body, { area: null, company: null, noneKind: null, plain: `A made-up reading: ${words}`, ...script.read });
    }
    if (kind === 'area' || kind === 'find') return answerOf(body, firstStepOf(script, kind));
    if (kind === 'link') {
      const waiting = Object.keys(C).filter((s) => new RegExp(`^Candidates with no sourced link yet: .*\\(${s}\\)`, 'm').test(user) && (script.linked ?? []).includes(s));
      return answerOf(body, { findings: waiting.map((s, i) => linkFact(s, i, `k${i + 1}`)), links: waiting.map((s, i) => ({ ...named(s), sells: sellsLine(s), ifRight: 'gains', link: `k${i + 1}` })), plain: 'The made-up search was read once more.' });
    }
    const symbol = /^The chosen stock: .*\(([A-Z.-]+)\)\.$/m.exec(user)?.[1];
    if (!symbol || !Object.hasOwn(C, symbol)) throw refusal('a company it was not written for');
    const turns = script.fills?.[symbol] ?? ['ok'];
    const what = turns[nth(words, 'fill', symbol) % turns.length];
    return answerOf(body, what === 'unreadable' ? 'this is no answer' : fillOf(symbol, what, kind === 'fill'));
  };
}

/** The made-up search: three items, dated lately, and a small charge. */
export function madeUpSearch({ scripts = SCRIPTS, nowMs = Date.now } = {}) {
  const asked = new Map();
  return async (body) => {
    const query = squeeze(body?.query ?? '');
    for (const [words, script] of Object.entries(scripts)) {
      for (const s of script.noSearch ?? []) {
        if (!query.includes(words) || !new RegExp(`^${C[s]}\\S* .*latest results`).test(query)) continue;
        const k = `${words}\n${s}`;
        const n = asked.get(k) ?? 0;
        asked.set(k, n + 1);
        if (n % 2 === 0) throw new Error('Exa API error 500: a made-up refusal');
      }
    }
    return {
      costDollars: { total: 0.007 },
      results: [4, 25, 70].map((days, i) => ({
        title: `Made-up story ${i + 1}`, url: `https://made-up-${i + 1}.example.com/story`, publishedDate: new Date(nowMs() - days * 86_400_000).toISOString(), highlights: [`A made-up line ${i + 1}: sales of 40 million dollars.`],
      })),
    };
  };
}

/** A made-up market snapshot of `day`, in the real one's shape. It holds the game's companies only, so AGCO, a company of the wider list, is "not in the snapshot" and that answer is driven too. */
export function madeUpSnapshot(day, symbols = Object.keys(GAME_COMPANY_NAMES)) {
  const after = (n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  return {
    schema: MARKET_SCHEMA, day, fetchedAt: `${day}T12:00:00.000Z`, closeDate: getPreviousSessionDate(day),
    closes: Object.fromEntries(symbols.map((s, i) => [s, 50 + (i % 200)])), earnings: { from: day, to: after(MARKET_WINDOW_DAYS), dates: { DE: [after(4)], CAT: [after(29)] } },
  };
}
