// api/_utils/sharedResearch/formPrompt.area.test.js
//
// The area step's words, version 2 (the plan's ruling, 24 Dec 2026, after the offered directions' first run). The step
// used to ask who sells INTO the area. Where the area names a kind of business, that asked for the businesses'
// suppliers, and the businesses themselves were filed as buyers. The step now asks for THE AREA'S COMPANIES: the ones
// whose own business the area names.
//
// Held here:
//   - the search text, the step's lines and the answer's five moved field descriptions, AS TEXT (a changed word fails a
//     row that shows the sentence, where the pin file's hash only says that something moved);
//   - none of them holds "sell into", "sells into" or "selling into";
//   - only words moved: the answer's fields, types and roles are main's, and so are its other sixteen descriptions;
//   - every other kind's words are main's, byte for byte: the hashes below were taken from MAIN'S OWN CODE
//     (main @ 3efc710d3, 24 Dec 2026), never computed on this branch;
//   - the area words version is 2, and no other words version moved.
// The areas and the player's words in this file are made up. No paid call: nothing here calls a model or a search.

import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { buildFormSystemPrompt, buildFormReadSystemPrompt, renderFormReadUser, renderFormUser, formFocusOf } from './formPrompt.js';
import { FORM_AREA_SCHEMA, FORM_SCHEMAS, FORM_READ_SCHEMA } from './formSchema.js';
import {
  FORM_AREA_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_WORDS_VERSION, RELATIONSHIP_ROLES,
} from '../../../src/constants/sharedResearch.js';

const sha = (s) => createHash('sha256').update(String(s), 'utf8').digest('hex');
const LISTS = [['game', gameUniverse], ['research', RESEARCH_SESSION_UNIVERSE]];
const STEP = 'This step:\n';
/** A step's own lines: what the system prompt holds after "This step:". */
const stepLinesOf = (kind, opts = {}) => {
  const text = buildFormSystemPrompt({ kind, ...opts });
  return text.slice(text.indexOf(STEP) + STEP.length);
};
/** Every description in a schema, by its place. */
const descriptionsOf = (v, at = '$', out = {}) => {
  if (Array.isArray(v)) v.forEach((x, i) => descriptionsOf(x, `${at}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'description') out[at] = x; else descriptionsOf(x, `${at}.${k}`, out); }
  return out;
};
/** A schema with every description taken out: its fields, types, enums and required lists. */
const shapeOf = (v) => (Array.isArray(v) ? v.map(shapeOf) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'description').map(([k, x]) => [k, shapeOf(x)])) : v);

const SAID = 'I keep reading about hot air balloons.';
const AREA = 'hot air balloons';
const areaForm = (area = AREA) => ({ route: { area } });
const focusOf = (area = AREA, said = SAID) => formFocusOf({ kind: 'area', observation: said, form: areaForm(area) });

/** The area step's six lines, as the model receives them. */
const AREA_LINES = [
  "This step looks in the area the player named. The player stated no idea to test, so there is no money flow and no premise: find the area's companies. The area's companies are the ones whose own business the area names. When the area names a product or a service, they are the companies that make or provide it. When the area names a kind of business, they are the companies that run that business, and their customers are whoever pays them. A company that sells goods, equipment, software or services to the area's businesses is not one of the area's companies: it goes to context, with one line on why. The one exception is an area whose own words name supplying (equipment or parts for something): there the suppliers are the area's companies. Work in this order:",
  '1. findings: at most 6, each one fact a search item states in at most 250 characters, citing its item number. A fact no item states is not written.',
  "2. sellers: every one of the area's companies the search shows, by name, with its symbol only from the list. A company that runs the business the area names belongs here: never file it as a buyer of the area.",
  "3. candidates: at most 3 of the area's companies on the list, each with role Product owner or Supplier, a sells line (what it sells and who pays it) and one link: a finding about that one company, from this step or on the record. Name the area's listed companies even when no item in this step names them: give such a candidate link null, and the next step searches for each missing link. A company the player names is never a candidate here. ifRight: gains when growth in the area brings that company more sales; loses when it is losing customers, share or sales in it. Only a company that gains is a candidate.",
  "4. context: the other companies named or found (a company that sells to the area's businesses, unless the area's own words name supplying; a customer; a partner; a company off the list), at most 5, each with one line on why. A company in the business the area names is one of the area's companies: never write it here as a buyer of the area.",
  "5. plain: one or two plain sentences on what the search shows. When none of the area's companies is on the list, say so plainly.",
];

/** The five field descriptions of the area answer that moved, by their place in the schema. */
const AREA_DESCRIPTIONS = {
  '$.properties.sellers': "Every one of the area's companies the search shows, the companies whose own business the area names: by name, with its symbol only from the list. A company that runs the business the area names belongs here, never among the area's buyers.",
  '$.properties.candidates': "At most 3 of the area's companies on the list: each one gains as the area grows. Never a company that sells goods, equipment, software or services to the area's businesses, unless the area's own words name supplying.",
  '$.properties.candidates.items.properties.sells': 'What it sells and who pays it, one sentence, at most 200 characters.',
  '$.properties.context': "At most 5 companies named or found that are not candidates (companies that sell to the area's businesses, unless the area's own words name supplying; customers; partners; companies off the list). Never a company in the business the area names as a buyer of the area.",
  '$.properties.plain': "One or two plain sentences on what this search shows. If none of the area's companies is on the list, say so plainly.",
};

/** "sell into", "sells into", "selling into", in any case and across any white space. */
const SELLS_INTO = /\bsell(?:s|ing)?\s+into\b/i;

describe('the area step asks for the area\'s companies (words version 2)', () => {
  it.each(LISTS)('the step\'s lines, as text, on the %s list, with a partner\'s name and without one', (_list, universe) => {
    for (const partnerName of [null, 'Atlas']) expect(stepLinesOf('area', { universe, partnerName }).split('\n')).toEqual(AREA_LINES);
  });

  it('the search text, as text: the companies in the area, what they sell and who pays them, then the player\'s words', () => {
    expect(focusOf()).toBe('the main listed companies in hot air balloons, what they sell and who pays them: I keep reading about hot air balloons.');
    // white space in the area and in the words is closed up; an area that is missing leaves its place empty
    expect(focusOf('  hot   air\nballoons ', ' Balloons   again. ')).toBe('the main listed companies in hot air balloons, what they sell and who pays them: Balloons again.');
    expect(formFocusOf({ kind: 'area', observation: SAID, form: null })).toBe(`the main listed companies in , what they sell and who pays them: ${SAID}`);
    // it no longer asks who buys from them
    expect(focusOf()).not.toMatch(/who buys/i);
  });

  it('the answer\'s five moved field descriptions, as text', () => {
    const now = descriptionsOf(FORM_AREA_SCHEMA);
    for (const [at, text] of Object.entries(AREA_DESCRIPTIONS)) expect(now[at], at).toBe(text);
  });

  it('the search text, the lines and every field description: none says "sell into", "sells into" or "selling into"', () => {
    const texts = [
      focusOf(), focusOf('bakeries'), focusOf('equipment for bakeries'),
      ...LISTS.flatMap(([, universe]) => stepLinesOf('area', { universe }).split('\n')),
      ...Object.values(descriptionsOf(FORM_AREA_SCHEMA)),
    ];
    expect(texts.length).toBeGreaterThan(30);
    for (const text of texts) expect(SELLS_INTO.test(text), text).toBe(false);
    // the check reads each of the three, in any case and across a line break (a control: it is not a test that cannot fail)
    for (const said of ['who sell into it', 'It sells into the area', 'Selling  into this area', 'selling\ninto it']) expect(SELLS_INTO.test(said), said).toBe(true);
    // and it reads main's old search text
    expect(SELLS_INTO.test(`which companies sell into ${AREA}, and who buys from them: ${SAID}`)).toBe(true);
  });

  it('a company in the named business is never filed as a buyer of the area: said in the lines and in the descriptions', () => {
    const lines = stepLinesOf('area');
    expect(lines).toContain("The area's companies are the ones whose own business the area names.");
    expect(lines).toContain('When the area names a kind of business, they are the companies that run that business, and their customers are whoever pays them.');
    expect(lines).toContain("A company that sells goods, equipment, software or services to the area's businesses is not one of the area's companies: it goes to context, with one line on why.");
    expect(lines).toContain("The one exception is an area whose own words name supplying (equipment or parts for something): there the suppliers are the area's companies.");
    expect(lines).toContain('never file it as a buyer of the area');
    expect(lines).toContain('never write it here as a buyer of the area');
    const now = descriptionsOf(FORM_AREA_SCHEMA);
    expect(now['$.properties.sellers']).toContain("never among the area's buyers");
    expect(now['$.properties.context']).toContain('Never a company in the business the area names as a buyer of the area.');
  });

  it('the one exception goes wherever the rule goes: every line and description that sends a seller to the area\'s businesses elsewhere says "supplying" too', () => {
    // an area whose own words name supplying: there the suppliers are the area. Said in one place and left out of
    // another, it would file those suppliers as context (second review, 24 Dec 2026)
    const texts = { ...Object.fromEntries(stepLinesOf('area').split('\n').map((l, i) => [`line ${i + 1}`, l])), ...descriptionsOf(FORM_AREA_SCHEMA) };
    const RULE = /sells? (?:goods, equipment, software or services )?to the area's businesses/;
    const said = Object.entries(texts).filter(([, t]) => RULE.test(t));
    expect(said.map(([at]) => at)).toEqual(['line 1', 'line 5', '$.properties.candidates', '$.properties.context']);
    for (const [at, t] of said) expect(t, at).toMatch(/(?:whose|the area's) own words name supplying/);
    // the check can fail: the context line as it was, with the rule and no exception
    const before = '4. context: the other companies named or found (a company that sells to the area\'s businesses, a customer, a partner, a company off the list)';
    expect([RULE.test(before), /own words name supplying/.test(before)]).toEqual([true, false]);
  });
});

describe('only the area step\'s words moved', () => {
  /** SHA-256 of main's own texts, taken from main's code (main @ 3efc710d3) by loading main's two files beside the branch's. */
  const MAIN = {
    'lines:find': '62a83feab401277dd6ea0872f658ec676b4024fae3117f090ac76c7b85654838',
    'lines:link': '634ea098637bfa7290465a51ba03b41ebf07d66cf8f12548f9e014389c186157',
    'lines:fill': 'ac32f180ac183fa995c2265f0f6843f7efc13319ab0395995addc65c5b3eb3a4',
    'lines:retry': '7f5738e95c363961dd67645f4b5c6b08378e026db349f4b134ea486d20268e59',
    'system:read': '7fc3f8a2a14cfb78963a665d6fa512739fca4f7d0f6b2685d616d24e185d761f',
    'read:user': '7aea8d4bce1213ebb529579409b7b94315f467f58c7d3d78725335cb3f9bef90',
    'focus:find': '3951be0cef5634cff7ea015794b1575053155788c79599f92a658fd7ecc976f2',
    'focus:link': '4ecdf3ae429b7e3220665e10af9afd1a4a43bfb41a16b0364337bee3281b6718',
    'focus:fill': '481cce90d78cd6072ac519bf802439fd1964cafca2878488fba6a78a9a7f769a',
    'focus:fill-peers': 'fad92814ecc115ed44fb3687754b28c337290d4984f867b7c8530f7f21f5e9b9',
    'schema:find': '2bf95cf71049d228724c922e86d21bc72100dc5890cee3e165643fae79c8ecea',
    'schema:link': 'ef50a11872a586e8d9da7320ceb14d2416a77b0cabc0595d8b7cc826a62e2b0b',
    'schema:fill': '5f9c5503a0b0a77eef157c956e40a876bf060c30213086eb44a9a1db25363f81',
    'schema:retry': '4208130d8d5883a22f12b5ff7aa80b919bd9d2bd96386573e8da704e7cd4482d',
    'schema:read': '0a8faaa7bd22ba1ae540a7f0d6a82fbe03ae58fe72f16f111cac70e09b098b07',
    'area:user': 'a8aa2d1e8e9c679016130beee579582a3df41855c583e47921e05f59b020d778',
    'area:shape': '128cbb64ae5e4f8c7799920086bb8fa4829e25d58ea6b8996e0e29f06553e6ac',
    'area:other-descriptions': '16d05cdb8a7ef43f2238b60260ea721059b6e8be9d08e12ca9d1aa1e6029ec61',
  };
  const said = 'Made-up words of a player.';
  const form = { route: { area: AREA }, choice: { name: 'Made-up Co', symbol: null } };
  const pending = [{ name: 'Made-up Co', symbol: null }];
  const otherDescriptions = () => Object.fromEntries(Object.entries(descriptionsOf(FORM_AREA_SCHEMA)).filter(([at]) => !(at in AREA_DESCRIPTIONS)));
  const now = () => ({
    'lines:find': stepLinesOf('find'),
    'lines:link': stepLinesOf('link'),
    'lines:fill': stepLinesOf('fill'),
    'lines:retry': stepLinesOf('retry'),
    'system:read': buildFormReadSystemPrompt(),
    'read:user': renderFormReadUser({ observation: said }),
    'focus:find': formFocusOf({ kind: 'find', observation: said, form }),
    'focus:link': formFocusOf({ kind: 'link', observation: said, form, pending }),
    'focus:fill': formFocusOf({ kind: 'fill', observation: said, form, open: ['fact'] }),
    'focus:fill-peers': formFocusOf({ kind: 'fill', observation: said, form, open: ['peers'] }),
    'schema:find': JSON.stringify(FORM_SCHEMAS.find),
    'schema:link': JSON.stringify(FORM_SCHEMAS.link),
    'schema:fill': JSON.stringify(FORM_SCHEMAS.fill),
    'schema:retry': JSON.stringify(FORM_SCHEMAS.retry),
    'schema:read': JSON.stringify(FORM_READ_SCHEMA),
    'area:user': renderFormUser({ kind: 'area', observation: said, form: areaForm(), universe: gameUniverse, stepsLeft: 3 }),
    'area:shape': JSON.stringify(shapeOf(FORM_AREA_SCHEMA)),
    'area:other-descriptions': JSON.stringify(otherDescriptions()),
  });

  it('every text is compared, and none is left out', () => {
    expect(Object.keys(now()).sort()).toEqual(Object.keys(MAIN).sort());
  });

  it.each(Object.keys(MAIN))('%s is main\'s, byte for byte', (name) => {
    expect(sha(now()[name])).toBe(MAIN[name]);
  });

  it('the area answer keeps its fields, its two roles and its three caps: only descriptions moved', () => {
    expect(Object.keys(FORM_AREA_SCHEMA.properties)).toEqual(['findings', 'sellers', 'candidates', 'context', 'plain']);
    expect(FORM_AREA_SCHEMA.required).toEqual(['findings', 'sellers', 'candidates', 'context', 'plain']);
    const candidate = FORM_AREA_SCHEMA.properties.candidates.items;
    expect(Object.keys(candidate.properties)).toEqual(['name', 'symbol', 'role', 'sells', 'ifRight', 'link']);
    expect(candidate.properties.role.enum).toEqual([...RELATIONSHIP_ROLES]);
    expect(candidate.properties.ifRight.enum).toEqual(['gains', 'loses']);
    // sixteen descriptions did not move (held above by main's hash) and five did (held above as text)
    expect(Object.keys(otherDescriptions())).toHaveLength(16);
    expect(Object.keys(descriptionsOf(FORM_AREA_SCHEMA))).toHaveLength(21);
  });

  it('the area step\'s rules and stock list, above its own lines, are the find step\'s', () => {
    for (const [, universe] of LISTS) {
      const area = buildFormSystemPrompt({ kind: 'area', universe });
      const find = buildFormSystemPrompt({ kind: 'find', universe });
      expect(area.slice(0, area.indexOf(STEP))).toBe(find.slice(0, find.indexOf(STEP)));
    }
  });

  it('the area words version is 2; the read\'s is 1 and the form\'s is 3, as before', () => {
    expect([FORM_AREA_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_WORDS_VERSION]).toEqual([2, 1, 3]);
  });
});
