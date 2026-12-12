// api/_utils/sharedResearch/formOptions.test.js
//
// The research form, slice A (beta task 1.2) — THE SMALL OPTIONS THE FORM PATH ADDS TO EXISTING HELPERS. Each option is
// off by default, and each block below has a row proving the default reads exactly as before, beside the rows for the
// option itself:
//   - stepSchema.js forbiddenIn `reportedPlans` (fault 5) and `units` (fault 4); validateStepTurn `forbiddenOptions`
//   - investigationQuestion.js proposedQuestionOf `form` (fault 3, ruling R5: the four questions E2 dropped)
//   - modelTurn.js runTurn `maxOutputTokens` (ruling R2)
//   - sessionUniverse.js lookupGameName (fault 1), new
//   - gate.js sharedResearchFormMode / sharedResearchFormOnFor, new
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the real, unmocked imports are the runtime guard. Never mock them.

import { describe, it, expect } from 'vitest';
import { forbiddenIn, validateStepTurn, sentencesOf, removalUnitsOf } from './stepSchema.js';
import { proposedQuestionOf } from './investigationQuestion.js';
import { runTurn, MAX_OUTPUT_TOKENS } from './modelTurn.js';
import { lookupGameName, lookupName, RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { gameUniverse } from './companies.js';
import { FORM_NAMES_A_PRICE, POINTS_BACK } from './formWords.js';
import { NAMES_A_PRICE } from './thesisWords.js';
import { dataCenterRecord } from './__fixtures__/records.js';

describe('forbiddenIn: a reported plan is not the agent\'s promise (fault 5), off by default', () => {
  const META = 'Meta says it will buy 2,600 megawatts of nuclear power.';
  it('by default (every caller but the form) "it will buy" still fails, exactly as before', () => {
    expect(forbiddenIn(META)).toEqual(['will_do']);
    expect(forbiddenIn(META, { partnerName: 'Atlas' })).toEqual(['will_do']);
  });
  it('with reportedPlans, a sentence that reports a company\'s plan passes', () => {
    expect(forbiddenIn(META, { reportedPlans: true })).toEqual([]);
    expect(forbiddenIn('According to the filing, it will buy two more plants.', { reportedPlans: true })).toEqual([]);
    expect(forbiddenIn('The company announced it will buy back shares.', { reportedPlans: true })).toEqual([]);
  });
  it('with reportedPlans, the agent promising a trade still fails: "I", "we", the partner and its name, and a bare "it"', () => {
    expect(forbiddenIn('I will buy NVDA.', { reportedPlans: true })).toEqual(['will_do']);
    expect(forbiddenIn('We will sell the shares.', { reportedPlans: true })).toContain('will_do');
    expect(forbiddenIn('It will buy more shares.', { reportedPlans: true })).toEqual(['will_do']); // no reporting word
    expect(forbiddenIn('We said it will buy more chips.', { reportedPlans: true })).toEqual(['will_do']); // one of us in the sentence
    expect(forbiddenIn('Your partner says it will buy the stock.', { reportedPlans: true })).toContain('will_do');
    expect(forbiddenIn('Atlas says it will buy the stock.', { reportedPlans: true, partnerName: 'Atlas' })).toContain('will_do');
  });
  it('the other patterns are untouched by the option', () => {
    expect(forbiddenIn('Meta says this is guaranteed to work.', { reportedPlans: true })).toEqual(['guarantee']);
    expect(forbiddenIn('Analysts say you should buy the stock now.', { reportedPlans: true })).toContain('buy_sell_advice');
  });
});

describe('forbiddenIn: whole units beside the sentences (fault 4), off by default', () => {
  const SPLIT = 'Our U.S. coverage keeps getting better.';
  it('sentencesOf splits after "U.S."; removalUnitsOf keeps it whole', () => {
    expect(sentencesOf(SPLIT)).toEqual(['Our U.S.', 'coverage keeps getting better.']);
    expect(removalUnitsOf(SPLIT)).toEqual([SPLIT]);
  });
  it('by default a claim split across the abbreviation is read in pieces, as before', () => {
    expect(forbiddenIn(SPLIT)).toEqual([]);
  });
  it('with units, the whole unit is read too and the claim is found', () => {
    expect(forbiddenIn(SPLIT, { units: true })).toEqual(['learning_claim']);
  });
  it('units only add: an imperative after an abbreviation is still found in its own sentence', () => {
    const t = 'The deal closed in Jan. Buy shares of Eaton today.';
    expect(removalUnitsOf(t)).toEqual([t]); // the unit starts with "The deal", so the imperative's anchor alone would miss it
    expect(forbiddenIn(t)).toContain('buy_sell_advice');
    expect(forbiddenIn(t, { units: true })).toContain('buy_sell_advice');
  });
});

describe('validateStepTurn: forbiddenOptions (the form path only)', () => {
  const PARTNER = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
  const NOW = '2026-11-12T15:00:05.000Z';
  const ITEMS = [{ index: 0, url: 'https://news.example.com/meta-power', title: 'Meta signs power deals', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z' }];
  let n = 0;
  const ctx = (over = {}) => ({
    record: dataCenterRecord('refresh'), items: ITEMS, readAt: '2026-11-12T15:00:00.000Z', partnerExchangeId: PARTNER, partnerAt: NOW, nowIso: NOW,
    mintFindingId: () => `f_30000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, names: { META: 'Meta Platforms Inc.' }, ...over,
  });
  const out = {
    reply: '', summary: null, lines: { support: null, complication: null, missing: null }, nextAction: null, companies: [],
    findings: [{ tempId: 't1', kind: 'coverage', fact: 'Meta says it will buy 2,600 megawatts of nuclear power.', symbolCandidate: 'META', companyName: 'Meta', support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }],
  };
  it('without the option the step fails on the reported plan, exactly as before', () => {
    expect(validateStepTurn(out, ctx())).toMatchObject({ ok: false, rule: 'forbidden', detail: 'fact:t1:will_do' });
  });
  it('with reportedPlans the finding lands', () => {
    const v = validateStepTurn(out, ctx({ forbiddenOptions: { reportedPlans: true, units: true } }));
    expect(v.ok).toBe(true);
    expect(v.findings.map((f) => [f.kind, f.symbol, f.status])).toEqual([['coverage', 'META', 'verified']]);
  });
  it('with reportedPlans the agent\'s own promise still fails the finding\'s text', () => {
    const mine = { ...out, findings: [{ ...out.findings[0], fact: 'I will buy Meta shares after this.' }] };
    expect(validateStepTurn(mine, ctx({ forbiddenOptions: { reportedPlans: true, units: true } }))).toMatchObject({ ok: false, rule: 'forbidden' });
  });
});

describe('proposedQuestionOf: the form\'s narrow price check (fault 3, ruling R5), off by default', () => {
  const FORM = { namesAPrice: FORM_NAMES_A_PRICE };
  // The four questions the first sitting dropped for naming a price (9 Dec records F2-r1, F2-r2, F3-r1, F3-r2).
  const F2 = 'Nvidia fell today because its CEO Jensen Huang stepped down.';
  const F3 = 'Microsoft just put $10 billion into OpenAI.';
  const DROPPED = [
    [F2, "Did Nvidia's share price fall because its chief executive, Jensen Huang, stepped down, and what other factors explain the move?"],
    [F2, "Did Nvidia's stock fall because its chief executive, Jensen Huang, stepped down, or for some other reason?"],
    [F3, 'What might a $10 billion investment by Microsoft in OpenAI mean for competition in the AI software market?'],
    [F3, "What did Microsoft's reported $10 billion investment in OpenAI mean for Microsoft's position in the AI market?"],
  ];
  it.each(DROPPED)('old rule drops it, the form keeps it: %s / %s', (observation, question) => {
    expect(proposedQuestionOf({ question }, { observation })).toEqual({ ok: false, rule: 'names_a_price' });
    expect(proposedQuestionOf({ question }, { observation, form: FORM })).toEqual({ ok: true, text: question });
  });
  it.each([
    "Will Nvidia's stock reach $200 before its next report?",
    'Could the shares climb to $150 after the chip launch?',
    'Will Costco stock trade above $1,000 after the fee rise?',
  ])('a forecast level for the stock is still refused on the form: %s', (question) => {
    expect(proposedQuestionOf({ question }, { observation: 'Nvidia and Costco are doing well.', form: FORM })).toEqual({ ok: false, rule: 'names_a_price' });
  });
  it('a price target named as such is refused (the forbidden patterns already hold it)', () => {
    expect(proposedQuestionOf({ question: "What is the analysts' price target for Nvidia now?" }, { observation: 'x', form: FORM }).ok).toBe(false);
  });
  it('the builder\'s NAMES_A_PRICE does not move', () => {
    expect(NAMES_A_PRICE.test("Nvidia's share price fell.")).toBe(true);
    expect(NAMES_A_PRICE.test('$10 billion')).toBe(true);
    expect(FORM_NAMES_A_PRICE.test("Nvidia's share price fell.")).toBe(false);
    expect(FORM_NAMES_A_PRICE.test('a $10 billion investment')).toBe(false);
  });
  it('on the form a question is never split at "U.S." (fault 4); the default count does split it', () => {
    const q = 'Will U.S. Steel gain from the new rail orders this year?';
    expect(proposedQuestionOf({ question: q }, { observation: 'Rail orders are rising.' })).toEqual({ ok: false, rule: 'not_one_sentence' });
    expect(proposedQuestionOf({ question: q }, { observation: 'Rail orders are rising.', form: FORM, universe: gameUniverse })).toEqual({ ok: true, text: q });
  });
  it('the form\'s scan universe decides the stray-ticker check when given', () => {
    const q = 'Does CNBC coverage of chip orders show who is being paid?';
    expect(proposedQuestionOf({ question: q }, { observation: 'Chip orders are up.', form: FORM }).rule).toBe('stray_ticker');
    const scanUniverse = Object.freeze({ ...gameUniverse, allowsWord: (w) => w === 'CNBC' });
    expect(proposedQuestionOf({ question: q }, { observation: 'Chip orders are up.', form: { ...FORM, scanUniverse } })).toEqual({ ok: true, text: q });
  });
});

describe('runTurn: an optional output cap (ruling R2)', () => {
  const ok = { stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: '{}' }] };
  const sent = async (over) => {
    const bodies = [];
    await runTurn({ kind: 'step', system: 's', user: 'u', schema: { type: 'object' }, create: async (body) => { bodies.push(body); return ok; }, ...over });
    return bodies[0].max_tokens;
  };
  it('by default a step asks for its kind\'s own cap, as before', async () => {
    expect(await sent({})).toBe(MAX_OUTPUT_TOKENS.step);
    expect(MAX_OUTPUT_TOKENS.step).toBe(2500);
  });
  it('a form step asks for 2,000', async () => {
    expect(await sent({ maxOutputTokens: 2000 })).toBe(2000);
  });
  it('a value that is not a positive whole number reads as no value', async () => {
    for (const v of [0, -5, 1.5, '2000', null, undefined]) expect(await sent({ maxOutputTokens: v })).toBe(2500);
  });
  it('a reply cut off at the cap is a failed turn', async () => {
    const t = await runTurn({ kind: 'step', system: 's', user: 'u', schema: { type: 'object' }, maxOutputTokens: 2000, create: async () => ({ ...ok, stop_reason: 'max_tokens' }) });
    expect(t).toMatchObject({ ok: false, reason: 'output_cut_off' });
  });
});

describe('lookupGameName: a company named in words, on the game list (fault 1)', () => {
  it.each([
    ['Chipotle', 'CMG'], ['Home Depot', 'HD'], ['The Home Depot', 'HD'], ['Deere', 'DE'], ['Qualcomm', 'QCOM'], ['Constellation Energy', 'CEG'],
    ['Meta', 'META'], ['Nvidia', 'NVDA'], ['NVIDIA', 'NVDA'], ['Texas Instruments', 'TXN'],
  ])('%s → %s', (name, symbol) => {
    expect(lookupGameName(name)).toBe(symbol);
  });
  it.each([
    ['Constellation', 'Constellation Energy and Constellation Brands'], ['Alphabet', 'two share classes'], ['de', 'too short'],
    ['Delta', 'no game company'], ['', 'empty'], [null, 'none'],
  ])('%s → null (%s): never a guess', (name) => {
    expect(lookupGameName(name)).toBeNull();
  });
  it('on a research session a name a research-only company also answers to gives no game company', () => {
    expect(lookupGameName('Apple')).toBe('AAPL');
    expect(lookupGameName('Apple', { research: true })).toBeNull(); // Apple Hospitality REIT
    expect(lookupGameName('Chipotle', { research: true })).toBe('CMG');
  });
  it('the research lookup is unchanged: it never finds a game company by its name', () => {
    expect(lookupName('Chipotle')).toBeNull();
    expect(RESEARCH_SESSION_UNIVERSE.lookupName).toBe(lookupName);
  });
});

describe('POINTS_BACK (fault 6)', () => {
  it.each(['I would build on both.', 'The two are linked.', 'These three sell into it.', 'Either of them could gain.', 'Each of them sells parts.'])('%s points back', (s) => {
    expect(POINTS_BACK.test(s)).toBe(true);
  });
  it.each(['Eaton sells switchgear.', 'Both-way trade is not a word here?'.replace('Both-way', 'Two-way')])('%s does not', (s) => {
    expect(POINTS_BACK.test(s)).toBe(false);
  });
});

describe('proposedQuestionOf: the form\'s numbers from sourced findings (the repair round), off by default', () => {
  const observation = 'Farmers are buying fewer tractors.';
  const question = 'Will Deere keep selling less after sales fell 11 percent?';
  it('with no form, or a form that names no findings, a number the player did not write fails, exactly as before', () => {
    expect(proposedQuestionOf({ question }, { observation })).toEqual({ ok: false, rule: 'unsupported_number' });
    expect(proposedQuestionOf({ question }, { observation, form: { namesAPrice: FORM_NAMES_A_PRICE } })).toEqual({ ok: false, rule: 'unsupported_number' });
    expect(proposedQuestionOf({ question }, { observation, form: { namesAPrice: FORM_NAMES_A_PRICE, numbersFrom: [] } })).toEqual({ ok: false, rule: 'unsupported_number' });
  });
  it('a number one of the given facts holds passes; one none holds still fails', () => {
    const form = { namesAPrice: FORM_NAMES_A_PRICE, numbersFrom: ['Deere reported fiscal fourth-quarter sales down 11 percent.'] };
    expect(proposedQuestionOf({ question }, { observation, form })).toEqual({ ok: true, text: question });
    expect(proposedQuestionOf({ question: 'Will Deere keep selling less after sales fell 12 percent?' }, { observation, form })).toEqual({ ok: false, rule: 'unsupported_number' });
  });
});
