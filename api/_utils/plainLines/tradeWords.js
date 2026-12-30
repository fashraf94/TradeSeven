// api/_utils/plainLines/tradeWords.js
//
// Plain plan ideas, Part B: THE CLOSED LIST BEHIND THE REFUSAL `trade_word` (the go of 27 Dec 2026, section 3, answer
// (d)). ONE FILE. A plain line that holds a word or a phrase of this list is refused and today's words are shown; the
// call's prompt prints the same list (prompt.js), so the model is told every word it may not write. The list is
// closed: nothing is matched that is not written out here. tradeWords.test.js holds its size, its seed and its hash, so
// a word comes or goes only on purpose. The exam's owner reads this file at the build's stop.
//
// Four parts:
//   SEED        the exam owner's 31, exactly as the go wrote them;
//   SHAPING     words the shaping side's stored tests and questions lean on, that a person who has never read a
//               company report does not say (counted on the 110 stored lines of form-a4 and form-a4-fresh3; only the
//               words are here, never a line);
//   ACCOUNTING  general accounting and market words;
//   SHORT       sixteen short forms of accounts, added with the call's words version 2 (the build page of 29 Dec 2026,
//               section 3). Until then a word in capitals was refused whatever the stored line said; since then one the
//               stored line writes the same way passes that rule (checks.js), so these stand here.
// And FORMS: the plural, the verb forms or another spelling of a listed word, written out one by one (no rule guesses a
// form). The plurals of the older short forms ("ARPUs") came with the sixteen, for the same reason. Left out on purpose: the VERBS to sell off, to pull back and to break out, in every form but the one a noun
// is also written as ("sells off", "selling off", "sold off"; "pulls back", "pulled back"; "breaks out", "broke out"):
// people say them of a shop, a shopper and a fire. "sell off" itself is refused, because the noun is written that way
// too ("a sell-off"). tradeWords.test.js holds a row for each form that passes.
//
// HOW A LINE IS READ. Whole words only, in any case. A phrase's words stand in their order with a space or a hyphen
// between them, so "year over year" is also "year-over-year" and "same store" is also "same-store". The company's own
// name is taken out of the line before it is read (checks.js), so a name that holds a listed word passes.
// Pure: reads its argument.

/** The exam owner's seed, as written in the go. */
export const TRADE_WORD_SEED = Object.freeze([
  'guidance', 'consensus', 'basis points', 'margin', 'valuation', 'multiple', 'yield', 'upside', 'downside', 'bullish', 'bearish',
  'rally', 'selloff', 'pullback', 'breakout', 'outperform', 'underperform', 'upgrade', 'downgrade', 'headwind', 'tailwind', 'catalyst',
  'comps', 'top line', 'bottom line', 'year over year', 'sequential', 'volatility', 'momentum', 'earnings per share', 'free cash flow',
]);

/** From the shaping side's counts. */
export const TRADE_WORD_SHAPING = Object.freeze([
  'revenue', 'quarter', 'quarterly', 'fiscal', 'earnings', 'adjusted', 'outlook', 'guided', 'backlog', 'ebitda', 'eps',
  'comparable sales', 'comparable store sales', 'comparable restaurant sales', 'same store', 'net income', 'operating income',
  'gross bookings', 'utilization', 'mid cycle', 'repricing', 'consolidated',
]);

/** General accounting and market words. */
export const TRADE_WORD_ACCOUNTING = Object.freeze([
  'amortization', 'depreciation', 'accrual', 'impairment', 'goodwill', 'writedown', 'write down', 'writeoff', 'write off',
  'cash flow', 'balance sheet', 'income statement', 'gross profit', 'operating profit', 'operating expenses', 'net profit',
  'pretax', 'pre tax', 'ebit', 'capex', 'capital expenditure', 'opex', 'receivables', 'payables', 'working capital', 'net debt',
  'buyback', 'share repurchase', 'dilution', 'accretive', 'payout ratio', 'market cap', 'market capitalization', 'price target',
  'target price', 'short interest', 'short squeeze', 'leverage', 'deleveraging', 'liquidity', 'solvency', 'run rate', 'churn',
  'fundamentals', 'overweight', 'underweight', 'oversold', 'overbought', 'book value', 'gaap', 'cagr', 'yoy', 'qoq', 'ttm', 'bps',
  'arr', 'arpu', 'roi', 'roe', 'cogs', 'like for like', 'constant currency', 'organic growth', 'unit economics', 'take rate',
  'bull market', 'bear market', 'drawdown', 'tranche', 'covenant', 'securitization', 'annualized', 'normalized', 'pro forma',
  'non recurring', 'sell through', 'book to bill', 'cost of goods sold', 'shareholder equity', 'quarter over quarter',
]);

/** Short forms of accounts, added with words version 2: a stored line that holds one would let it through the capitals' rule. */
export const TRADE_WORD_SHORT = Object.freeze([
  'rpo', 'crpo', 'nii', 'nim', 'aum', 'fcf', 'gmv', 'asp', 'nrr', 'acv', 'tcv', 'sg&a', 'roic', 'ffo', 'affo', 'sku',
]);

/** The forms of a listed word that count with it, each written out. */
export const TRADE_WORD_FORMS = Object.freeze({
  'basis points': ['basis point'],
  margin: ['margins'],
  valuation: ['valuations'],
  multiple: ['multiples'],
  yield: ['yields'],
  upside: ['upsides'],
  downside: ['downsides'],
  rally: ['rallies', 'rallied', 'rallying'],
  selloff: ['selloffs', 'sell off', 'sell offs'],
  pullback: ['pullbacks'],
  breakout: ['breakouts'],
  outperform: ['outperforms', 'outperformed', 'outperforming', 'outperformance', 'outperformer', 'outperformers'],
  underperform: ['underperforms', 'underperformed', 'underperforming', 'underperformance', 'underperformer', 'underperformers'],
  upgrade: ['upgrades', 'upgraded', 'upgrading'],
  downgrade: ['downgrades', 'downgraded', 'downgrading'],
  headwind: ['headwinds'],
  tailwind: ['tailwinds'],
  catalyst: ['catalysts'],
  comps: ['comp'],
  'top line': ['topline'],
  'bottom line': ['bottomline'],
  'year over year': ['year on year'],
  sequential: ['sequentially'],
  volatility: ['volatile'],
  revenue: ['revenues'],
  quarter: ['quarters'],
  outlook: ['outlooks'],
  backlog: ['backlogs'],
  accrual: ['accruals', 'accrued'],
  impairment: ['impairments'],
  writedown: ['writedowns'],
  'write down': ['write downs', 'writes down', 'written down', 'wrote down'],
  writeoff: ['writeoffs'],
  'write off': ['write offs', 'writes off', 'written off', 'wrote off'],
  'cash flow': ['cash flows'],
  'capital expenditure': ['capital expenditures'],
  buyback: ['buybacks'],
  'share repurchase': ['share repurchases'],
  dilution: ['dilutive'],
  'price target': ['price targets'],
  leverage: ['leveraged'],
  covenant: ['covenants'],
  tranche: ['tranches'],
  // the older short forms, in the plural
  ebitda: ['ebitdas'],
  ebit: ['ebits'],
  cagr: ['cagrs'],
  arr: ['arrs'],
  arpu: ['arpus'],
  roi: ['rois'],
  roe: ['roes'],
  // the sixteen, in the plural, and the other ways one of them is written
  rpo: ['rpos'],
  crpo: ['crpos'],
  nii: ['niis'],
  nim: ['nims'],
  aum: ['aums'],
  fcf: ['fcfs'],
  gmv: ['gmvs'],
  asp: ['asps'],
  nrr: ['nrrs'],
  acv: ['acvs'],
  tcv: ['tcvs'],
  'sg&a': ['sg & a', 'sg and a', 'sga'],
  roic: ['roics'],
  ffo: ['ffos'],
  affo: ['affos'],
  sku: ['skus'],
});

/** The list the prompt prints and the checks read: every listed word and phrase, without its forms. */
export const TRADE_WORDS = Object.freeze([...TRADE_WORD_SEED, ...TRADE_WORD_SHAPING, ...TRADE_WORD_ACCOUNTING, ...TRADE_WORD_SHORT]);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One pattern for a word or a phrase: whole words, any case, a space or a hyphen between a phrase's words. */
const patternOf = (entry) => new RegExp(`(?<![\\p{L}\\p{N}])${entry.split(' ').map(escapeRe).join('[\\s\\u2010\\u2011-]+')}(?![\\p{L}\\p{N}])`, 'iu');

/** Every reading, longest first, so a phrase is named before a word inside it: [what is listed, the pattern]. */
const READINGS = Object.freeze(
  TRADE_WORDS.flatMap((listed) => [listed, ...(TRADE_WORD_FORMS[listed] ?? [])].map((form) => ({ listed, form, pattern: patternOf(form) })))
    .sort((a, b) => b.form.length - a.form.length || (a.form < b.form ? -1 : 1)),
);

/**
 * The first listed word or phrase a line holds, as the list writes it (a form answers the word it is a form of), or
 * null. The longest reading wins, so "earnings per share" is named, not "earnings".
 */
export function tradeWordIn(text) {
  const s = typeof text === 'string' ? text : '';
  if (!s) return null;
  for (const { listed, pattern } of READINGS) if (pattern.test(s)) return listed;
  return null;
}
