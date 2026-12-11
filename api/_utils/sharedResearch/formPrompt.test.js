// api/_utils/sharedResearch/formPrompt.test.js
//
// The research form, slice A (beta task 1.2): the form steps' prompts (formPrompt.js) and the answers they ask for
// (formSchema.js). Fault 1 (names beside symbols), small thing 1 (one word list for showing and for checking), the
// honesty lines, and each schema's size under the structured-outputs grammar limit.

import { describe, it, expect } from 'vitest';
import { forbiddenIn } from './stepSchema.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { RESEARCH_NAMES_RULE } from './stepPrompt.js';
import { PROMPT_CONTRIBUTING_MODULES, FORBIDDEN_SIGNALS } from '../__fixtures__/promptHonestyRegistry.js';
import {
  FORM_PRICE_MOVE_PERCENTS, RELATIONSHIP_ROLES, FORM_STEP_FINDINGS_MAX, FORM_FINDING_FACT_CHARS, FORM_MODEL_CONTEXT_MAX, FORM_STEP_OUTPUT_TOKENS,
} from '../../../src/constants/sharedResearch.js';
import {
  buildFormSystemPrompt, renderFormUser, formFocusOf, FORM_HONESTY_LINES, nameWithSymbol, WRONG_IF_EVIDENCE_FIRST, WRONG_IF_PRICE_AT_RETRY, FORM_NAME_RULE,
} from './formPrompt.js';
import { FORM_SCHEMAS, FORM_STEP_KINDS, SEARCHING_KINDS, FORM_FINDING_KINDS, PREMISE_STATES, FORM_PREMISE_STATES, FORM_IF_RIGHT } from './formSchema.js';
import { FORM_PREMISE_CLAIMS } from '../../../src/constants/sharedResearch.js';
import { openingFormOf } from './form.js';

const KINDS = ['find', 'link', 'fill', 'retry'];

describe('the system prompts', () => {
  it.each(KINDS)('%s: no forbidden pattern, no forbidden signal, the honesty lines, never a check date of its own', (kind) => {
    const text = buildFormSystemPrompt({ kind, partnerName: 'Rook', universe: gameUniverse });
    expect(forbiddenIn(text)).toEqual([]);
    for (const [label, re] of FORBIDDEN_SIGNALS) expect(re.test(text), label).toBe(false);
    for (const l of FORM_HONESTY_LINES) expect(text).toContain(l);
    expect(text).toContain('Never write the date of the next check: the server sets it from the market calendar.');
    expect(text).toMatch(/^You are Rook, the player's research partner on FantasyTrades\./);
  });
  it('fault 1: the stock list shows every game symbol with its company\'s name', () => {
    const text = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(text).toContain('NVDA NVIDIA Corporation');
    expect(text).toContain('CMG Chipotle Mexican Grill Inc');
    expect(text).toContain('CEG Constellation Energy Corp');
    expect(text).not.toContain(RESEARCH_NAMES_RULE);
  });
  it('a research session adds the step\'s own research rule', () => {
    expect(buildFormSystemPrompt({ kind: 'find', universe: RESEARCH_SESSION_UNIVERSE })).toContain(RESEARCH_NAMES_RULE);
  });
  it('the find step asks for the money flow before any candidate, one hop, and a payer never a candidate', () => {
    const text = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(text.indexOf('1. flow:')).toBeLessThan(text.indexOf('4. candidates:'));
    expect(text).toMatch(/One hop only/);
    expect(text).toMatch(/A company that pays is never a candidate/);
  });
  it('the fill asks a price wrong-if as a percent from the list, never a dollar level', () => {
    const text = buildFormSystemPrompt({ kind: 'fill', universe: gameUniverse });
    expect(text).toContain(`percent one of ${FORM_PRICE_MOVE_PERCENTS.join(', ')}; never a dollar level`);
  });
  it('the module is registered as a prompt-contributing module', () => {
    expect(PROMPT_CONTRIBUTING_MODULES).toContain('sharedResearch/formPrompt.js');
  });
});

describe('the user message', () => {
  const form = () => ({
    ...openingFormOf({ text: 'Data centers are short of power.', input: { read: 'sentence' }, universe: gameUniverse, nowIso: '2026-12-10T15:00:00.000Z' }),
    flow: { payers: [{ name: 'Microsoft Corporation', symbol: 'MSFT' }], bought: 'power gear', paid: [{ name: 'Eaton Corporation PLC', symbol: 'ETN' }] },
    candidates: [{ name: 'Eaton Corporation PLC', symbol: 'ETN', role: 'Supplier' }],
  });
  it('small thing 2: every company is shown with its name and its symbol', () => {
    const user = renderFormUser({ kind: 'find', observation: 'x', form: form(), universe: gameUniverse });
    expect(user).toContain('paying Microsoft Corporation (MSFT)');
    expect(user).toContain('Candidates: Eaton Corporation PLC (ETN), Supplier.');
    expect(nameWithSymbol({ name: 'SpaceX', symbol: null })).toBe('SpaceX');
  });
  it('small thing 1: the record\'s facts are masked with the checker\'s own list (an excused word is shown as written)', () => {
    const user = renderFormUser({
      kind: 'find', observation: 'CNBC says TSM is short of power.', form: form(), universe: gameUniverse,
      findings: [{ findingId: 'f_1', kind: 'coverage', symbol: null, status: 'verified', asOf: '2026-12-01T00:00:00.000Z', fact: 'CNBC reported that TSM raised prices.' }],
    });
    expect(user).toContain('CNBC reported that (symbol not in the app\'s records) raised prices.');
    expect(user).toContain("The player's words (their observation, not a fact): CNBC says (symbol not in the app's records) is short of power.");
  });
  it('fault 2: a question that ran too long is asked once, shorter', () => {
    const user = renderFormUser({ kind: 'retry', observation: 'x', form: { ...form(), choice: { name: 'Deere & Company', symbol: 'DE' } }, universe: gameUniverse, open: ['question'], questionTooLong: true });
    expect(user).toContain('Your last question ran past 140 characters: write one sentence under 140 characters.');
    expect(user).toContain('No search ran this step.');
    expect(user).toContain('Open parts to fill: question.');
  });
  it('the link step\'s search names the candidates that wait for a link', () => {
    expect(formFocusOf({ kind: 'link', observation: 'Power is short.', form: form(), pending: [{ name: 'Eaton Corporation PLC' }] })).toMatch(/^Eaton Corporation PLC: /);
    expect(formFocusOf({ kind: 'find', observation: 'Power is short.', form: form() })).toMatch(/^who gets paid if this is right/);
  });
});

describe('the answers asked for (formSchema.js)', () => {
  /** objects, arrays and unions in one schema: the structured-outputs grammar limit (memory: per-goal schemas compile). */
  const sizeOf = (n, acc = { objects: 0, arrays: 0, unions: 0 }) => {
    if (!n || typeof n !== 'object') return acc;
    if (Array.isArray(n)) { n.forEach((x) => sizeOf(x, acc)); return acc; }
    if (n.type === 'object') acc.objects += 1;
    if (n.type === 'array') acc.arrays += 1;
    if (n.anyOf) acc.unions += 1;
    for (const k of Object.keys(n)) sizeOf(n[k], acc);
    return acc;
  };
  it('one schema per step kind, each within 9 objects, 7 arrays and 15 unions (sizes pinned)', () => {
    expect(FORM_STEP_KINDS).toEqual(KINDS);
    const sizes = Object.fromEntries(KINDS.map((k) => [k, sizeOf(FORM_SCHEMAS[k])]));
    expect(sizes).toEqual({
      find: { objects: 8, arrays: 5, unions: 10 },
      link: { objects: 3, arrays: 2, unions: 5 },
      fill: { objects: 4, arrays: 3, unions: 13 },
      retry: { objects: 3, arrays: 2, unions: 9 },
    });
    for (const s of Object.values(sizes)) expect(s.objects <= 9 && s.arrays <= 7 && s.unions <= 15).toBe(true);
  });
  it('every object is closed and asks for all its keys (structured outputs)', () => {
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.type === 'object') {
        expect(n.additionalProperties).toBe(false);
        expect(n.required).toEqual(Object.keys(n.properties));
      }
      for (const k of Object.keys(n)) walk(n[k]);
    };
    for (const k of KINDS) walk(FORM_SCHEMAS[k]);
  });
  it('the model is never asked for a check date; the retry writes no finding and never searches', () => {
    for (const k of ['fill', 'retry']) {
      expect(Object.keys(FORM_SCHEMAS[k].properties)).not.toContain('nextCheck');
      expect(FORM_SCHEMAS[k].properties.whatToCheck).toBeDefined();
    }
    expect(Object.keys(FORM_SCHEMAS.retry.properties)).not.toContain('findings');
    expect(SEARCHING_KINDS).toEqual(['find', 'link', 'fill']);
  });
  it('what a step asks for fits the 2,000-token cap (ruling R2): the asks come from the settings, and an estimate of the largest find answer stays under the cap', () => {
    expect([FORM_STEP_FINDINGS_MAX, FORM_FINDING_FACT_CHARS, FORM_MODEL_CONTEXT_MAX, FORM_STEP_OUTPUT_TOKENS]).toEqual([6, 250, 5, 2000]);
    expect(FORM_SCHEMAS.find.properties.findings.description).toBe(`At most ${FORM_STEP_FINDINGS_MAX} new findings, each one fact from this step's search items.`);
    expect(FORM_SCHEMAS.find.properties.findings.items.properties.fact.description).toContain(`at most ${FORM_FINDING_FACT_CHARS} characters`);
    expect(FORM_SCHEMAS.find.properties.context.description).toMatch(new RegExp(`^At most ${FORM_MODEL_CONTEXT_MAX} companies`));
    const prompt = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(prompt).toContain(`3. findings: at most ${FORM_STEP_FINDINGS_MAX}, each one fact a search item states in at most ${FORM_FINDING_FACT_CHARS} characters`);
    // An estimate, in characters at 3.5 a token: each finding its fact plus about 160 of keys and values; three
    // candidates of about 420; each context name about 260; the flow 600, the premise 300, the plain line 300. At the
    // old asks (10 findings of 400 characters) the same sum is about 2,670 tokens, over the cap.
    const chars = FORM_STEP_FINDINGS_MAX * (FORM_FINDING_FACT_CHARS + 160) + 3 * 420 + FORM_MODEL_CONTEXT_MAX * 260 + 600 + 300 + 300;
    expect(Math.ceil(chars / 3.5)).toBeLessThan(FORM_STEP_OUTPUT_TOKENS);
    expect(Math.ceil((10 * (400 + 160) + 3 * 420 + FORM_MODEL_CONTEXT_MAX * 260 + 1200) / 3.5)).toBeGreaterThan(FORM_STEP_OUTPUT_TOKENS);
  });
  it('the repair round: the find answer\'s premise gives its claim (event or condition); a candidate\'s link may be null, a link step\'s may not', () => {
    const premise = FORM_SCHEMAS.find.properties.premise;
    expect(premise.required).toEqual(['claim', 'state', 'ref', 'line']);
    expect(premise.properties.claim.enum).toEqual([...FORM_PREMISE_CLAIMS]);
    expect(premise.properties.state.enum).toEqual([...PREMISE_STATES]); // the model never writes unconfirmed: code sets it
    expect(FORM_PREMISE_STATES).toEqual([...PREMISE_STATES, 'unconfirmed']);
    const link = FORM_SCHEMAS.find.properties.candidates.items.properties.link;
    expect(link.anyOf.map((t) => t.type)).toEqual(['string', 'null']);
    expect(FORM_SCHEMAS.find.properties.candidates.items.required).toContain('link');
    expect(FORM_SCHEMAS.link.properties.links.items.properties.link.type).toBe('string');
  });
  it('the repair round: the find step asks for the claim, the condition\'s own stale rule and the sellers no item named yet', () => {
    const find = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(find).toContain('premise: first its claim. event: the sentence tells of one thing that happened at a point in time');
    expect(find).toContain('an old source alone never makes a condition stale');
    expect(find).toContain('When an event is not shown, or either is stale, offer no candidates.');
    expect(find).toContain('give such a candidate link null, and the next step searches for each missing link');
    expect(find).toContain('When paid holds companies on the list, take the candidates from those first.');
  });
  it('the repair round: the fill asks first for a wrong-if from the idea\'s own evidence; the retry asks for the price kind; the question\'s numbers', () => {
    const fill = buildFormSystemPrompt({ kind: 'fill', universe: gameUniverse });
    const retry = buildFormSystemPrompt({ kind: 'retry', universe: gameUniverse });
    expect(fill).toContain(WRONG_IF_EVIDENCE_FIRST);
    expect(fill).not.toContain(WRONG_IF_PRICE_AT_RETRY);
    expect(retry).toContain(WRONG_IF_PRICE_AT_RETRY);
    expect(retry).not.toContain(WRONG_IF_EVIDENCE_FIRST);
    for (const t of [fill, retry]) expect(t).toContain('A number in it comes from the player\'s words or from a sourced finding about the chosen stock on the record.');
    // the retry still asks every part the fill asks, in the fill's own words but for the wrong-if's last sentence
    expect(retry.split('\n').filter((l) => l.startsWith('- ')).length).toBe(fill.split('\n').filter((l) => l.startsWith('- ')).length);
  });
  it('the lists the schemas offer are the settings\' own', () => {
    expect(FORM_SCHEMAS.fill.properties.wrongIf.anyOf[0].properties.percent.anyOf[0].enum).toEqual([...FORM_PRICE_MOVE_PERCENTS]);
    expect(FORM_SCHEMAS.find.properties.candidates.items.properties.role.enum).toEqual([...RELATIONSHIP_ROLES]);
    expect(FORM_FINDING_KINDS).not.toContain('inference');
  });
});

describe('the second repair round: the words (version 3)', () => {
  it.each(KINDS)('A, %s: the name rule is one of the rules, word for word, with no list of names', (kind) => {
    const text = buildFormSystemPrompt({ kind, universe: gameUniverse });
    expect(FORM_NAME_RULE).toBe('When a company\'s unit or brand is meant (a cloud arm, a car unit, an engine maker), write the listed parent\'s own name and symbol, as the stock list gives them, and name the unit in the sells line or the why line. No words in brackets inside a name.');
    expect(text.split('\n').filter((l) => l.endsWith(FORM_NAME_RULE))).toHaveLength(1);
  });
  it('B: a candidate and a link entry each give ifRight, gains or loses, required and never null; the fill and the retry ask none', () => {
    expect(FORM_IF_RIGHT).toEqual(['gains', 'loses']);
    for (const items of [FORM_SCHEMAS.find.properties.candidates.items, FORM_SCHEMAS.link.properties.links.items]) {
      expect(items.properties.ifRight).toMatchObject({ type: 'string', enum: ['gains', 'loses'] });
      expect(items.properties.ifRight.anyOf).toBeUndefined();
      expect(items.required).toContain('ifRight');
    }
    expect(JSON.stringify(FORM_SCHEMAS.fill)).not.toContain('ifRight');
    expect(JSON.stringify(FORM_SCHEMAS.retry)).not.toContain('ifRight');
    // the find answer's context names carry no mark: a company that loses is placed there by the model, or by code
    expect(FORM_SCHEMAS.find.properties.context.items.properties.ifRight).toBeUndefined();
  });
  it('B: the find step says only a company that gains is a candidate, and a company the sentence says is losing belongs in context, not in paid', () => {
    const find = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(find).toContain('A company the sentence says is losing customers, share or sales is never paid: it belongs in context.');
    expect(find).toContain('Only a company that gains is a candidate: a company the sentence says is losing belongs in context, not in paid.');
    expect(find).toContain('ifRight: gains when the player\'s idea being right brings that company more sales; loses when the sentence describes it losing customers, share or sales.');
    const link = buildFormSystemPrompt({ kind: 'link', universe: gameUniverse });
    expect(link).toContain('each with ifRight: gains when the player\'s idea being right brings it more sales, loses when the sentence describes it losing customers, share or sales. Only a company that gains stays a candidate.');
  });
  it('C: the premise line says a condition is stale only when a source from the last year shows it has ended or reversed', () => {
    const find = buildFormSystemPrompt({ kind: 'find', universe: gameUniverse });
    expect(find).toContain('A condition is stale only when a source from the last year shows it has ended or reversed: an old source alone never makes a condition stale.');
    expect(find).toContain('An event is stale when the only source is old.');
  });
});
