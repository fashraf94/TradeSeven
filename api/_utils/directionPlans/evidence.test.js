// api/_utils/directionPlans/evidence.test.js
//
// THE EVIDENCE LEVEL, RULE D (plans from a direction, session 2). The founder's rulings of 22 Dec 2026:
//   answer 3  "Rule D, version `evidence-level/v0.1-provisional`."
//   answer 4  an undated source counts as a source, never as fresh; the line is "4 sources, 2 from the last 30 days, 1 peer"
//   answer 5  sources are told apart by site
//   answer 6  "an `unconfirmed` premise is not thin by itself and never well supported; a ticker form's missing premise
//             and link are "not applicable""
// The rule, in full: thin = two sources or fewer, or the premise was not shown or is stale, or the link to the stock is
// not supported; well supported = the premise shown (or not applicable), the link supported (or not applicable), four
// sources or more, two of them from the last 90 days and one from the last 30; everything else is supported.
// Every sentence, name and link below is made up.

import { describe, it, expect } from 'vitest';
import {
  EVIDENCE_VERSION, EVIDENCE_LEVELS, EVIDENCE_THIN_SOURCES, EVIDENCE_WELL, EVIDENCE_THIN_REASONS, NOT_STATED,
  siteOf, citedIdsOf, countedSourcesOf, sourceTallyOf, premiseOf, linkOf, levelOf, evidenceOf,
} from './evidence.js';

const DAY = '2026-12-23';
const urlOf = (n) => `https://site${n}.example.com/story`;
const finding = (n, over = {}) => ({ findingId: `f${n}`, fact: `Fact ${n} about the company.`, source: { recordKind: 'retrieval', url: urlOf(n) }, asOf: null, ...over });
/** A finished form citing f1 (premise), f2 and f3 (the chosen candidate and its link), f4 (the fact), f5 (the test). */
const formOf = ({
  premise = { state: 'shown', findingId: 'f1' }, choice = { symbol: 'ETN', by: 'agent', fromContext: false },
  candidates = [{ symbol: 'ETN', findingId: 'f2', linkFindingId: 'f3' }], fact = { findingId: 'f4' }, wrongIf = ['f5'], question = [], peers = [],
} = {}) => ({
  state: 'complete', premise, choice, candidates,
  fields: { fact, wrongIf: { findingIds: wrongIf }, question: { findingIds: question }, peers: { items: peers.map((id) => ({ findingId: id })) } },
});
const daysBefore = (n) => new Date(Date.parse(`${DAY}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
/** `n` findings from `n` sites, each dated `ages[i]` days before the day (null: undated), and the searches' dates. */
const dated = (ages) => {
  const findings = ages.map((_, i) => finding(i + 1));
  const urls = new Map(ages.map((age, i) => [urlOf(i + 1), age === null ? null : `${daysBefore(age)}T09:00:00.000Z`]));
  return { findings, urls };
};

describe('the rule\'s own figures', () => {
  it('version, levels and thresholds, pinned', () => {
    expect(EVIDENCE_VERSION).toBe('evidence-level/v0.1-provisional');
    expect(EVIDENCE_LEVELS).toEqual(['thin', 'supported', 'well']);
    expect(EVIDENCE_THIN_SOURCES).toBe(2);
    expect(EVIDENCE_WELL).toEqual({ sources: 4, within90: 2, within30: 1 });
    expect(EVIDENCE_THIN_REASONS).toEqual(['few_sources', 'premise_not_shown', 'premise_stale', 'link_not_supported', 'input_missing']);
  });
});

describe('a source is a site', () => {
  it.each([
    ['https://www.Example.com/a?b=1', 'example.com'],
    ['https://m.example.com/a', 'example.com'],
    ['https://mobile.example.com/a', 'example.com'],
    ['https://amp.example.com/a', 'example.com'],
    ['https://ir.example.com/a', 'ir.example.com'],
    ['https://example.com:8443/a', 'example.com'],
  ])('%s is the site %s', (url, site) => {
    expect(siteOf(url)).toBe(site);
  });
  it('what is no link is no site', () => {
    for (const bad of ['not a link', '', null, undefined, 42]) expect(siteOf(bad)).toBeNull();
  });
});

describe('what a finished form cites', () => {
  it('the premise, the chosen candidate and its link, the fact, the test, the question and the kept peers: each once, in that order', () => {
    const form = formOf({ question: ['f6', 'f1'], peers: ['f7', 'f8'], fact: { findingId: 'f4', citedFindingId: 'f9' } });
    expect(citedIdsOf(form)).toEqual(['f1', 'f2', 'f3', 'f4', 'f9', 'f5', 'f6', 'f7', 'f8']);
  });
  it('another candidate\'s findings are not cited: only the chosen one\'s', () => {
    const form = formOf({ candidates: [{ symbol: 'GEV', findingId: 'f20', linkFindingId: 'f21' }, { symbol: 'ETN', findingId: 'f2', linkFindingId: 'f3' }] });
    expect(citedIdsOf(form)).toEqual(['f1', 'f2', 'f3', 'f4', 'f5']);
  });
  it('a form with nothing cited cites nothing, and junk does not throw', () => {
    expect(citedIdsOf({ fields: {} })).toEqual([]);
    for (const junk of [null, undefined, 42, 'form', {}]) expect(citedIdsOf(junk)).toEqual([]);
  });
});

describe('which cited findings count as a source', () => {
  const form = formOf();
  it('one per cited finding that is on the record, has a link from a search, and does not say its source leaves the thing out', () => {
    const findings = [1, 2, 3, 4, 5].map((n) => finding(n));
    const urls = new Map([[urlOf(1), '2026-12-20T00:00:00.000Z']]);
    const out = countedSourcesOf({ form, findings, urls });
    expect(out.map((s) => [s.findingId, s.site, s.day])).toEqual([
      ['f1', 'site1.example.com', '2026-12-20'], ['f2', 'site2.example.com', null], ['f3', 'site3.example.com', null],
      ['f4', 'site4.example.com', null], ['f5', 'site5.example.com', null],
    ]);
  });
  it.each([
    ['a cited finding the record does not hold', [2, 3, 4, 5].map((n) => finding(n))],
    ['a finding that is the player\'s own words, not a search\'s', [finding(1, { source: { recordKind: 'player', url: urlOf(1) } }), ...[2, 3, 4, 5].map((n) => finding(n))]],
    ['a finding with no link', [finding(1, { source: { recordKind: 'retrieval' } }), ...[2, 3, 4, 5].map((n) => finding(n))]],
    ['a finding that says its source does not state the thing', [finding(1, { fact: 'The article does not state how much the company sells.' }), ...[2, 3, 4, 5].map((n) => finding(n))]],
  ])('not counted: %s', (_n, findings) => {
    expect(countedSourcesOf({ form, findings, urls: new Map() }).map((s) => s.findingId)).toEqual(['f2', 'f3', 'f4', 'f5']);
  });
  it('a finding on the record that the form does not cite is not counted', () => {
    const findings = [...[1, 2, 3, 4, 5].map((n) => finding(n)), finding(30), finding(31)];
    expect(countedSourcesOf({ form, findings, urls: new Map() })).toHaveLength(5);
  });
  it('the words that mark a source as leaving the thing out', () => {
    for (const s of ['It does not say who buys it.', 'The filing did not disclose the figure.', 'There is no mention of orders.', 'The amount is not stated.']) expect(NOT_STATED.test(s), s).toBe(true);
    for (const s of ['The company reported higher orders.', 'It states that orders rose.']) expect(NOT_STATED.test(s), s).toBe(false);
  });
  // The pattern is the one the Phase 0 report tested on the 350 saved forms and the rulings accepted (question 5's
  // default: "a "does not state" finding is found by the word pattern I tested"). Every word of it is held here, so that
  // none can be dropped or added without a row changing. Its known limits are in the stop report, not in a test.
  describe('the pattern, word by word', () => {
    const VERBS = ['state', 'say', 'specify', 'mention', 'name', 'identify', 'disclose', 'describe', 'indicate', 'detail', 'break out', 'give', 'address', 'report', 'list', 'provide', 'quantify', 'confirm'];
    const NOUNS = ['mention', 'information', 'detail', 'details', 'indication', 'statement'];
    const PARTICIPLES = ['stated', 'specified', 'mentioned', 'named', 'identified', 'disclosed'];
    it.each(VERBS)('"does not %s", and with "do" and "did"', (verb) => {
      for (const head of ['does', 'do', 'did']) expect(NOT_STATED.test(`The filing ${head} not ${verb} the buyer.`), head).toBe(true);
      // the verb alone, or with another head, is no mark
      expect(NOT_STATED.test(`The filing will ${verb} the buyer.`)).toBe(false);
      expect(NOT_STATED.test(`The filing could not ${verb} the buyer.`)).toBe(false);
    });
    it.each(NOUNS)('"no %s", and "without" it', (noun) => {
      for (const head of ['no', 'without']) expect(NOT_STATED.test(`There is ${head} ${noun} of the buyer.`), head).toBe(true);
      expect(NOT_STATED.test(`There is a ${noun} of the buyer.`)).toBe(false);
    });
    it.each(PARTICIPLES)('"is not %s"', (word) => {
      expect(NOT_STATED.test(`The buyer is not ${word}.`)).toBe(true);
      expect(NOT_STATED.test(`The buyer is ${word}.`)).toBe(false);
      expect(NOT_STATED.test(`The buyer was not ${word}.`)).toBe(false);
    });
    it('the three lists are the whole pattern: its source names these words and no other', () => {
      const words = (group) => group.split('|').map((w) => w.replace('\\s+', ' ').replace('s?', ''));
      const groups = [...NOT_STATED.source.matchAll(/\((?!\?:)([^)]*)\)/g)].map((m) => words(m[1]));
      expect(groups).toEqual([VERBS, ['mention', 'information', 'detail', 'indication', 'statement'], PARTICIPLES]);
      expect(NOT_STATED.flags).toBe('i');
    });
    it('whole words only, in any case, across any white space', () => {
      expect(NOT_STATED.test('IT DOES NOT STATE THE BUYER.')).toBe(true);
      expect(NOT_STATED.test('It does  not\nstate the buyer.')).toBe(true);
      expect(NOT_STATED.test('It does not restate the figure.')).toBe(false);
      expect(NOT_STATED.test('It does not statement.')).toBe(false);
      expect(NOT_STATED.test('The piano mention was brief.')).toBe(false);
    });
  });
  it('the date is the search item\'s own, else the finding\'s as-of; a finding with neither is undated', () => {
    const findings = [finding(1), finding(2, { asOf: '2026-11-02T00:00:00.000Z' }), finding(3), finding(4), finding(5)];
    const urls = new Map([[urlOf(1), '2026-12-01T00:00:00.000Z'], [urlOf(2), null]]);
    expect(countedSourcesOf({ form, findings, urls }).map((s) => s.day)).toEqual(['2026-12-01', '2026-11-02', null, null, null]);
  });
});

describe('the counts', () => {
  const count = (sources) => sourceTallyOf(sources, { finishedDay: DAY });
  const src = (site, day) => ({ site, day });
  it('sources are distinct sites: two findings from one site are one source', () => {
    expect(count([src('a.com', null), src('a.com', null), src('b.com', null)]).sources).toBe(2);
  });
  it('an undated source counts as a source and never as fresh (answer 4)', () => {
    expect(count([src('a.com', null), src('b.com', daysBefore(3))])).toEqual({ sources: 2, dated: 1, within90: 1, within30: 1 });
  });
  it('a site\'s date is the newest among its findings, whichever comes first', () => {
    expect(count([src('a.com', daysBefore(200)), src('a.com', daysBefore(4))])).toEqual({ sources: 1, dated: 1, within90: 1, within30: 1 });
    expect(count([src('a.com', daysBefore(4)), src('a.com', daysBefore(200))])).toEqual({ sources: 1, dated: 1, within90: 1, within30: 1 });
    expect(count([src('a.com', null), src('a.com', daysBefore(4))])).toEqual({ sources: 1, dated: 1, within90: 1, within30: 1 });
    expect(count([src('a.com', daysBefore(4)), src('a.com', null)])).toEqual({ sources: 1, dated: 1, within90: 1, within30: 1 });
  });
  it.each([
    [30, { within90: 1, within30: 1 }], [31, { within90: 1, within30: 0 }], [90, { within90: 1, within30: 0 }], [91, { within90: 0, within30: 0 }], [0, { within90: 1, within30: 1 }],
  ])('a source %i days old', (age, want) => {
    expect(count([src('a.com', daysBefore(age))])).toMatchObject({ sources: 1, dated: 1, ...want });
  });
  it('by another key (the paper, not the site) the same findings count apart', () => {
    const sources = [{ site: 'sec.gov', url: 'https://sec.gov/a', day: null }, { site: 'sec.gov', url: 'https://sec.gov/b', day: null }];
    expect(sourceTallyOf(sources, { finishedDay: DAY }).sources).toBe(1);
    expect(sourceTallyOf(sources, { finishedDay: DAY, keyOf: (s) => s.url }).sources).toBe(2);
  });
});

describe('the premise and the link, as the level reads them', () => {
  it('the premise\'s stored state; a form with none to show is not applicable', () => {
    expect(premiseOf({ premise: { state: 'unconfirmed' } })).toBe('unconfirmed');
    expect(premiseOf({ premise: null })).toBe('not_applicable');
    expect(premiseOf({})).toBe('not_applicable');
  });
  it.each([
    ['the agent\'s candidate with a link finding', { by: 'agent', fromContext: false }, 'f3', 'supported'],
    ['the agent\'s candidate with none', { by: 'agent', fromContext: false }, null, 'not_supported'],
    ['the player\'s pick of a candidate with a link finding', { by: 'player', fromContext: false }, 'f3', 'supported'],
    ['the player\'s pick of a candidate with none', { by: 'player', fromContext: false }, null, 'not_supported'],
    ['a name the player took from the context list', { by: 'player', fromContext: true }, 'f3', 'not_supported'],
    ['a ticker the player typed', { by: 'ticker' }, null, 'not_applicable'],
    ['a company named in the words', { by: 'sentence' }, null, 'not_applicable'],
  ])('%s', (_n, by, linkFindingId, want) => {
    expect(linkOf(formOf({ choice: { symbol: 'ETN', ...by }, candidates: [{ symbol: 'ETN', findingId: 'f2', linkFindingId }] }))).toBe(want);
  });
});

describe('the level (rule D)', () => {
  const ok = { premise: 'shown', link: 'supported' };
  it.each([
    ['two sources: thin', { sources: 2, within90: 2, within30: 2, ...ok }, 'thin', ['few_sources']],
    ['no source: thin', { sources: 0, within90: 0, within30: 0, ...ok }, 'thin', ['few_sources']],
    ['three sources: supported', { sources: 3, within90: 3, within30: 3, ...ok }, 'supported', []],
    ['four sources, two within 90 days, one within 30: well supported', { sources: 4, within90: 2, within30: 1, ...ok }, 'well', []],
    ['four sources, one within 90 days: supported', { sources: 4, within90: 1, within30: 1, ...ok }, 'supported', []],
    ['four sources, none within 30 days: supported', { sources: 4, within90: 2, within30: 0, ...ok }, 'supported', []],
    ['six fresh sources, the premise not shown: thin', { sources: 6, within90: 6, within30: 6, premise: 'not_shown', link: 'supported' }, 'thin', ['premise_not_shown']],
    ['six fresh sources, the premise stale: thin', { sources: 6, within90: 6, within30: 6, premise: 'stale', link: 'supported' }, 'thin', ['premise_stale']],
    ['six fresh sources, the link not supported: thin', { sources: 6, within90: 6, within30: 6, premise: 'shown', link: 'not_supported' }, 'thin', ['link_not_supported']],
    ['every reason at once', { sources: 1, within90: 1, within30: 1, premise: 'stale', link: 'not_supported' }, 'thin', ['few_sources', 'premise_stale', 'link_not_supported']],
    // answer 6: an unconfirmed premise is not thin by itself, and never well supported
    ['six fresh sources, the premise unconfirmed: supported, never well', { sources: 6, within90: 6, within30: 6, premise: 'unconfirmed', link: 'supported' }, 'supported', []],
    ['three sources, the premise unconfirmed: not thin by itself', { sources: 3, within90: 0, within30: 0, premise: 'unconfirmed', link: 'supported' }, 'supported', []],
    // answer 6: a ticker form's missing premise and link are "not applicable"
    ['a ticker form with four fresh sources: well supported', { sources: 4, within90: 2, within30: 1, premise: 'not_applicable', link: 'not_applicable' }, 'well', []],
    ['a ticker form with two sources: thin', { sources: 2, within90: 2, within30: 2, premise: 'not_applicable', link: 'not_applicable' }, 'thin', ['few_sources']],
  ])('%s', (_n, input, level, reasons) => {
    expect(levelOf(input)).toEqual({ level, reasons });
  });
});

describe('a finished form\'s evidence, as the row stores it', () => {
  it('the version, the level, why it is thin, and every count it rests on', () => {
    const { findings, urls } = dated([5, 20, 60, 200, null]);
    const out = evidenceOf({ form: formOf({ peers: ['f1'] }), findings, urls, finishedDay: DAY });
    expect(out).toEqual({
      version: 'evidence-level/v0.1-provisional', level: 'well', reasons: [], sources: 5, dated: 4, within90: 3, within30: 2, peers: 1, premise: 'shown', link: 'supported',
    });
  });
  it('the same form a day short of fresh: supported', () => {
    const { findings, urls } = dated([31, 60, 60, 200, null]);
    expect(evidenceOf({ form: formOf(), findings, urls, finishedDay: DAY })).toMatchObject({ level: 'supported', within30: 0, within90: 3 });
  });
  it('the same five findings from two sites: thin, for the count', () => {
    const findings = [1, 2, 3, 4, 5].map((n) => finding(n, { source: { recordKind: 'retrieval', url: `https://${n % 2 ? 'www.one' : 'two'}.example.com/story-${n}` } }));
    expect(evidenceOf({ form: formOf(), findings, urls: new Map(), finishedDay: DAY })).toMatchObject({ level: 'thin', reasons: ['few_sources'], sources: 2 });
  });
  it('the peers are the kept ones, counted whether or not they add a source', () => {
    const { findings, urls } = dated([5, 20, 60]);
    expect(evidenceOf({ form: formOf({ peers: ['f40', 'f41'] }), findings, urls, finishedDay: DAY }).peers).toBe(2);
  });
  it.each([
    ['no form', { form: null, findings: [], urls: new Map(), finishedDay: DAY }],
    ['findings that are no list', { form: formOf(), findings: null, urls: new Map(), finishedDay: DAY }],
    ['no day', { form: formOf(), findings: [], urls: new Map(), finishedDay: null }],
    ['a day that is no date', { form: formOf(), findings: [], urls: new Map(), finishedDay: 'Dec 23' }],
  ])('it never throws: %s reads thin, with its own reason', (_n, args) => {
    expect(evidenceOf(args)).toMatchObject({ version: EVIDENCE_VERSION, level: 'thin', reasons: ['input_missing'], sources: 0, within30: 0 });
  });
  it('searches that are no map are no dates, not an error', () => {
    const { findings } = dated([5, 20, 60, 200]);
    expect(evidenceOf({ form: formOf(), findings, urls: null, finishedDay: DAY })).toMatchObject({ level: 'supported', sources: 4, dated: 0 });
  });
});
