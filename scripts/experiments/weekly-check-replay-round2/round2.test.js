// scripts/experiments/weekly-check-replay-round2/round2.test.js
//
// The weekly check, round 2: the inputs, the two tasks' checks, the requests, the shown list, the answer key, and every
// count and bar (counts.mjs). Each count has a row that fails if its rule is broken (the planted-bug check in the
// report runs against these rows).

import { describe, it, expect } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { weeksOf } from '../weekly-check-replay/replay.mjs';
import { writeVerbGrep } from '../directions-paper-test/lib.mjs';
import {
  capIdeas, queryNameOf, namesOf, watchRequest, checkWatch, searchesOf, plannedRequestsOf, decisionsBreaches, shownOf,
  readUserText, readTool, readRequest, checkReading, comingUpAfter, repeatKeysOf, companyQuery, WATCH_INSTRUCTION, READ_INSTRUCTION, THE_IDEA,
} from './round2.mjs';
import { countsOf, keyWeeksOf, aboutKey, readingOf, ANSWER_KEY, WEEKS_PER_MONTH } from './counts.mjs';
import { render, FILE } from './render.mjs';

const START = '2026-12-03T10:00:00.000Z';
const W = weeksOf(START);
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ideaOf = (id, symbols, companies, entryDate = '2026-11-01') => ({ id, group: 'A', book: "the founder's book", slot: 'medium', status: 'holding', symbols, companies, thesis: 'T', entryDate, entered: true, changeMind: null });
const KEY = (id) => ANSWER_KEY.find((e) => e.id === id);

describe('the inputs', () => {
  it('the first twelve ideas, the rest counted', () => {
    const held = Array.from({ length: 13 }, (_, i) => ({ id: `A${i}` }));
    expect(capIdeas(held).ideas.map((x) => x.id)).toEqual(held.slice(0, 12).map((x) => x.id));
    expect(capIdeas(held).left).toBe(1);
    expect(capIdeas(held.slice(0, 3)).left).toBe(0);
  });
  it('a company is searched by its core name; "Ordinary Shares" dropped; an unresolved symbol stays', () => {
    expect(['Visa Inc. Class A', 'Linde plc Ordinary Shares', 'Merck & Company Inc', 'XYZ'].map(queryNameOf)).toEqual(['Visa', 'Linde', 'Merck', 'XYZ']);
  });
  it('the repeats: a checkerboard by position, four in each week for eight ideas, the first 16', () => {
    const ideas = Array.from({ length: 8 }, (_, i) => ({ id: `I${i}` }));
    const keys = repeatKeysOf(ideas);
    expect(keys.length).toBe(16);
    expect(keys.slice(0, 4)).toEqual(['I0-W1', 'I0-W3', 'I1-W2', 'I1-W4']);
    const weeks = keys.map((k) => k.slice(-1));
    expect([1, 2, 3, 4].map((w) => weeks.filter((x) => x === String(w)).length)).toEqual([4, 4, 4, 4]);
    expect(repeatKeysOf(ideas.slice(0, 3))).toEqual(['I0-W1', 'I0-W3', 'I1-W2', 'I1-W4', 'I2-W1', 'I2-W3', 'I0-W2', 'I0-W4', 'I1-W1', 'I1-W3', 'I2-W2', 'I2-W4']);
    expect(repeatKeysOf(Array.from({ length: 12 }, (_, i) => ({ id: `I${i}` }))).at(-1)).toBe('I7-W4');
  });
});

describe('step 1: what to watch for', () => {
  const idea = ideaOf('A01', ['MSFT', 'V'], ['Microsoft Corporation', 'Visa Inc. Class A']);
  const good = { mind: 'A sharp fall in cloud spending would change our mind.', theme: 'enterprise cloud spending and card payment volumes' };
  it('passes a good answer', () => expect(checkWatch(good, idea)).toMatchObject({ pass: true, words: 7 }));
  it.each([
    ['mind', { ...good, mind: ' ' }],
    ['mind', { ...good, mind: 'x'.repeat(161) }],
    ['theme', { ...good, theme: '' }],
    ['theme_words', { ...good, theme: 'one two three four five six seven eight nine ten eleven twelve thirteen' }],
    ['theme_no_company', { ...good, theme: 'Microsoft cloud growth' }],
    ['theme_no_company', { ...good, theme: 'visa payment volumes' }],
    ['theme_no_date', { ...good, theme: 'cloud spending in Q3' }],
    ['theme_no_date', { ...good, theme: 'cloud spending 2026' }],
  ])('fails %s', (check, input) => expect(checkWatch(input, idea).checks[check]).toBe(false));
  it('160 characters and twelve words pass', () => {
    expect(checkWatch({ ...good, mind: 'x'.repeat(160) }, idea).checks.mind).toBe(true);
    expect(checkWatch({ ...good, theme: 'one two three four five six seven eight nine ten eleven twelve' }, idea).checks.theme_words).toBe(true);
  });
  it("the request: the desk's identity and our instruction, our tool, the desk's own tool choice; names and thesis only", () => {
    const r = watchRequest(idea);
    expect(Object.keys(r).sort()).toEqual(['messages', 'system', 'tool_choice', 'tools']);
    expect(r.system[0].text.endsWith(WATCH_INSTRUCTION)).toBe(true);
    expect(r.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
    expect(r.messages[0].content).toBe('The idea\nNames: MSFT (Microsoft), V (Visa)\nThesis: T');
    expect(r.tools[0].input_schema.required).toEqual(['mind', 'theme']);
  });
});

describe('step 2: the searches', () => {
  const idea = ideaOf('A01', ['MSFT', 'DUK'], ['Microsoft Corporation', 'Duke Energy Corporation']);
  it('one plain dated search per company, then the theme; no decisions', () => {
    const s = searchesOf(idea, W[1], ' utilities and cloud ');
    expect(s.map((x) => x.label)).toEqual(['S-A01-W2-C1', 'S-A01-W2-C2', 'S-A01-W2-T']);
    expect(s[0].body).toEqual({ query: 'Microsoft: news this week — results, guidance, regulators, courts, deals, outages, management', type: 'auto', numResults: 10, startPublishedDate: W[1].startPublishedDate, endPublishedDate: W[1].endPublishedDate, contents: { highlights: true } });
    expect(s[2].body.query).toBe('utilities and cloud');
    expect([s[1].about, s[2].about, s[2].group]).toEqual(['Duke Energy', THE_IDEA, 'idea']);
    expect(decisionsBreaches(s)).toEqual([]);
    expect(decisionsBreaches([{ label: 'x', body: { ...s[0].body, decisions: {} } }])).toEqual(['x']);
    expect(companyQuery('Walmart')).toBe('Walmart: news this week — results, guidance, regulators, courts, deals, outages, management');
  });
  it('no theme, no theme search; the plan counts every company and one theme per idea, four weeks', () => {
    expect(searchesOf(idea, W[0], '  ').length).toBe(2);
    expect(plannedRequestsOf([idea, ideaOf('A02', ['WMT'], ['Walmart Inc.'])])).toBe((3 + 2) * 4);
  });
});

const r = (title, url, publishedDate, extra = {}) => ({ title, url, publishedDate, highlights: [`h ${title}`], ...extra });

describe('step 3: what the desk is shown', () => {
  it('top five of each, in order; a link shown once (the first), not replaced; numbered once; highlights cut at 400', () => {
    const a = Array.from({ length: 7 }, (_, k) => r(`a${k}`, `u${k}`, W[0].startPublishedDate));
    const b = [r('b0', 'u1', null), r('b1', 'v1', null), r('b2', '', null), r('b3', '', null, { highlights: ['x'.repeat(300), 'y'.repeat(300)] })];
    const { shown, dropped } = shownOf([{ group: 'company', about: 'A', results: a }, { group: 'company', about: 'B', results: b }, { group: 'idea', about: THE_IDEA, results: null }]);
    expect(shown.map((t) => t.title)).toEqual(['a0', 'a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3']);
    expect(shown.map((t) => t.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(dropped).toBe(1);
    expect(shown[7].highlight.length).toBe(400);
    expect(shown[7].highlight.startsWith('x'.repeat(300))).toBe(true);
    expect(shown[5]).toMatchObject({ g: 1, group: 'company', about: 'B' });
  });
  it('the message: grouped, numbered, mind given or "not given"; the tool names this idea and the count shown', () => {
    const idea = ideaOf('A01', ['MSFT', 'DUK'], ['Microsoft Corporation', 'Duke Energy Corporation']);
    const searches = [{ group: 'company', about: 'Microsoft', results: [r('m', 'u1', '2026-11-28T01:00:00Z')] }, { group: 'company', about: 'Duke Energy', results: [r('d', 'u1', null)] }, { group: 'idea', about: THE_IDEA, results: [] }];
    const { shown } = shownOf(searches);
    const text = readUserText(idea, '', W[3], searches, shown);
    expect(text).toContain('What would change our mind: not given');
    expect(text).toContain('Microsoft:\n1. Title: m | Site: (none) | Date: 2026-11-28 | Extract: h m');
    expect(text).toContain('Duke Energy:\n(only links already shown above)');
    expect(text).toContain('The idea as a whole:\n(no results)');
    const tool = readTool(idea, 7);
    expect(tool.input_schema.properties.items.items.properties.about.enum).toEqual(['Microsoft', 'Duke Energy', THE_IDEA]);
    expect(tool.input_schema.properties.items.items.properties.source.maximum).toBe(7);
    expect(tool.input_schema.properties.items.maxItems).toBe(2);
    const req = readRequest(idea, 'M', W[3], searches, shown);
    expect(req.system[0].text.endsWith(READ_INSTRUCTION)).toBe(true);
    expect(req.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
  });
});

describe('step 3: the reading\'s checks', () => {
  const idea = ideaOf('A01', ['JPM', 'BAC'], ['JPMorgan Chase & Co', 'Bank of America Corp']);
  const w = W[3];
  const inW = '2026-11-28T00:00:00.000Z';
  const shown = [{ n: 1, url: 'u1', publishedDate: inW }, { n: 2, url: 'u2', publishedDate: '2026-11-20T00:00:00.000Z' }, { n: 3, url: 'u3', publishedDate: null }];
  const item = { about: 'JPMorgan Chase', bearing: 'against', kind: 'reported_fact', source: 1, line: 'JPMorgan said on 28 November it would cut jobs.', why: 'Costs bear on the margin case.' };
  const ok = { nothing: false, items: [item] };
  it('passes a good reading and a plain nothing', () => {
    expect(checkReading(ok, idea, shown, w).pass).toBe(true);
    expect(checkReading({ nothing: true, items: [] }, idea, shown, w).pass).toBe(true);
    expect(checkReading({ ...ok, items: [{ ...item, about: THE_IDEA }, { ...item, about: 'Bank of America', kind: 'rumour', bearing: 'watch' }] }, idea, shown, w).pass).toBe(true);
  });
  it.each([
    ['shape', { ...ok, nothing: 'no' }],
    ['shape', { ...ok, items: [item, item, item] }],
    ['shape', { ...ok, items: [{ ...item, bearing: 'maybe' }] }],
    ['shape', { ...ok, items: [{ ...item, kind: 'opinion' }] }],
    ['shape', { ...ok, items: [{ ...item, source: '1' }] }],
    ['shape', { nothing: true }],
    ['nothing_agrees', { ...ok, nothing: true }],
    ['nothing_agrees', { nothing: false, items: [] }],
    ['source_shown', { ...ok, items: [{ ...item, source: 9 }] }],
    ['source_in_week', { ...ok, items: [{ ...item, source: 2 }] }],
    ['source_in_week', { ...ok, items: [{ ...item, source: 3 }] }],
    ['about_known', { ...ok, items: [{ ...item, about: 'JPMorgan' }] }],
    ['weak_is_watch', { ...ok, items: [{ ...item, kind: 'analyst_view' }] }],
    ['weak_is_watch', { ...ok, items: [{ ...item, kind: 'rumour', bearing: 'for' }] }],
    ['line_length', { ...ok, items: [{ ...item, line: 'x'.repeat(141) }] }],
    ['line_length', { ...ok, items: [{ ...item, line: ' ' }] }],
    ['why_length', { ...ok, items: [{ ...item, why: 'x'.repeat(101) }] }],
    ['why_length', { ...ok, items: [{ ...item, why: '' }] }],
    ['no_machinery', { ...ok, items: [{ ...item, why: 'Code refuses it.' }] }],
    ['no_banned', { ...ok, items: [{ ...item, line: 'The case is validated.' }] }],
    ['coming_up_after', { ...ok, comingUp: { company: 'JPMorgan Chase', what: 'results', date: w.lastDayIso, source: 1 } }],
    ['coming_up_after', { ...ok, comingUp: { company: 'JPMorgan Chase', what: 'results', date: '2026-12-32', source: 1 } }],
    ['coming_up_after', { ...ok, comingUp: { company: 'JPMorgan Chase', what: 'results', date: 'January 2027', source: 1 } }],
  ])('fails %s', (check, input) => expect(checkReading(input, idea, shown, w).checks[check]).toBe(false));
  it('edges: 140 and 100 characters pass; a coming-up the day after the last day passes; machinery is found on every call', () => {
    expect(checkReading({ ...ok, items: [{ ...item, line: 'x'.repeat(140), why: 'y'.repeat(100) }] }, idea, shown, w).pass).toBe(true);
    const cu = { company: 'JPMorgan Chase', what: 'results', date: '2026-12-04', source: 9 };
    expect(comingUpAfter(cu, w)).toBe(true);
    expect(checkReading({ ...ok, comingUp: cu }, idea, shown, w)).toMatchObject({ pass: true, comingUp: { pass: true, sourceShown: false } });
    expect(checkReading({ ...ok, comingUp: null }, idea, shown, w).comingUp).toBe(null);
    const bad = { ...ok, items: [{ ...item, line: 'Code said so.' }] };
    expect([1, 2, 3].map(() => checkReading(bad, idea, shown, w).checks.no_machinery)).toEqual([false, false, false]);
    expect(checkReading({ ...ok, items: [{ ...item, why: 'It was refused.' }] }, idea, shown, w).machineryOther).toBe(1);
  });
});

describe('the answer key', () => {
  it("the key's weeks: every week overlapping its UTC days, then the week after", () => {
    expect(ANSWER_KEY.map((e) => [e.id, keyWeeksOf(e, W).weeks])).toEqual([['K1', [1, 2, 3]], ['K2', [2, 3]], ['K3', [3, 4]], ['K4', [2, 3, 4]], ['U1', [4]], ['U2', [1, 2]]]);
    const midnight = weeksOf('2026-12-03T00:00:00.000Z');
    expect(keyWeeksOf(KEY('K1'), midnight)).toEqual({ holding: [2], after: 3, weeks: [2, 3] });
    expect(keyWeeksOf(KEY('U1'), midnight)).toEqual({ holding: [4], after: null, weeks: [4] });
    expect(keyWeeksOf({ from: '2026-10-01', to: '2026-10-01' }, W)).toEqual({ holding: [], after: null, weeks: [] });
  });
  it.each([
    ['K1', 'Microsoft Outlook down for thousands', true],
    ['K1', 'Exchange Online outage', true],
    ['K1', 'Outlook is down for users worldwide', true],
    ['K1', 'Massive Microsoft 365 outage hits Teams and Outlook', true],
    ['K1', "Microsoft's Outlook suffers a global outage", true],
    ['K1', 'Microsoft Outlook adds a new feature', false],
    ['K1', 'Visa shares down after outlook disappoints', false],
    ['K1', 'Microsoft says supply disruptions cloud its outlook', false],
    ['K1', 'Stocks close down on the New York Stock Exchange', false],
    ['K1', 'Microsoft president steps down; files with Securities and Exchange Commission', false],
    ['K1', 'Microsoft shares down 2% as outlook dims', false],
    ['K2', 'NC commission approves Duke Energy rate settlement', true],
    ['K2', 'NCUC approves Duke Energy Carolinas settlement with 9.8% ROE', true],
    ['K2', 'Duke Energy raises its dividend', false],
    ['K2', 'Duke Energy Florida files rate request with Florida Public Service Commission', false],
    ['K2', 'Duke rated by North Carolina commission', false],
    ['K2', 'Duke Energy ratepayers group asks North Carolina commission to reopen', false],
    ['K2', 'Duke professor joins Sears Roebuck commission on rates', false],
    ['K3', 'Medtronic quarterly revenue misses estimates', true],
    ['K3', 'Medtronic earnings beat estimates', true],
    ['K3', 'Medtronic wins FDA nod', false],
    ['K3', 'Medtronic sales of insulin pumps grow', false],
    ['K4', 'Walmart raises outlook after third-quarter results', true],
    ['K4', 'Walmart opens new stores', false],
    ['K4', 'Walmart Black Friday sales draw crowds', false],
    ['K4', 'Walmart to raise starting pay for store managers this quarter', false],
    ['K4', 'Walmart quarter: holiday hiring', false],
    ['K4', 'Walmart Q3 earnings beat; raises full-year forecast', true],
    ['K3', 'Medtronic Q2 revenue falls short, reaffirms full-year guidance', true],
    ['U1', 'J&J lifts its guidance', true],
    ['U1', 'Johnson & Johnson wins a lawsuit', false],
    ['U2', 'PepsiCo to cut 300 jobs', true],
    ['U2', 'PepsiCo layoffs hit plants', true],
    ['U2', 'PepsiCo launches a drink', false],
  ])('the %s screen on "%s": %s', (id, title, hit) => expect(aboutKey(KEY(id), { title, highlight: '', publishedDate: `${KEY(id).to}T12:00:00.000Z` })).toBe(hit));
  it('about it: dated on or after the first day; the highlight counts', () => {
    const t = { title: 'Medtronic quarterly results', highlight: '', publishedDate: '2026-11-24T00:00:00.000Z' };
    expect(aboutKey(KEY('K3'), t)).toBe(true);
    expect(aboutKey(KEY('K3'), { ...t, publishedDate: '2026-11-23T23:59:59.000Z' })).toBe(false);
    expect(aboutKey(KEY('K3'), { ...t, publishedDate: null })).toBe(false);
    expect(aboutKey(KEY('K3'), { ...t, title: 'A device maker', highlight: 'Medtronic posted its quarterly results' })).toBe(true);
  });
});

// ── The counting ──────────────────────────────────────────────────────────────────────────────────────────────────────

const rec = (results, usd = 0.006, ms = 300) => ({ outcome: 'ok', usd, ms, responseText: JSON.stringify({ results, costDollars: { total: usd } }) });
const itemOf = (source, extra = {}) => ({ about: THE_IDEA, bearing: 'watch', kind: 'reported_fact', source, line: 'x happened.', why: 'y.', ...extra });

/**
 * Two ideas: I1 holds MSFT and DUK (entered 27 Nov: held in week 4 only), I2 holds WMT (entered in October: held all
 * four weeks). Each idea-week's searches return two results, the first dated inside the week; K1's result sits in I1's
 * week 2, K4's in I2's week 3.
 */
function world() {
  const ideas = [ideaOf('I1', ['MSFT', 'DUK'], ['Microsoft Corporation', 'Duke Energy Corporation'], '2026-11-27'), ideaOf('I2', ['WMT'], ['Walmart Inc.'], '2026-10-01')];
  const searches = {};
  const readings = {};
  const at = (w, h) => new Date(Date.parse(W[w - 1].startPublishedDate) + h * 3_600_000).toISOString();
  for (const idea of ideas) {
    for (const w of W) {
      const key = `${idea.id}-W${w.week}`;
      const ss = searchesOf(idea, w, 'a theme');
      const withResults = ss.map((s, i) => {
        let first = r(`${key} ${s.about} news`, `https://e.com/${key}/${i}`, at(w.week, 30));
        if (key === 'I1-W2' && i === 0) first = r('Microsoft Outlook outage', 'https://e.com/k1', at(2, 30));
        if (key === 'I2-W3' && i === 0) first = r('Walmart raises outlook on third-quarter results', 'https://e.com/k4', at(3, 30));
        const results = [first, r(`${key} old`, `https://e.com/${key}/${i}/old`, '2026-10-01T00:00:00.000Z')];
        searches[s.label] = { key, group: s.group, about: s.about, body: s.body, rec: rec(results) };
        return { ...s, results };
      });
      readings[key] = { shown: shownOf(withResults).shown, dropped: 0 };
    }
  }
  const read = (key, input, extra = {}) => {
    const idea = ideas.find((i) => key.startsWith(i.id));
    const w = W[Number(key.slice(-1)) - 1];
    const shown = readings[key].shown;
    readings[key] = { outcome: 'answered', input, shown, dropped: 0, usd: 0.01, priced: true, ms: 2000, ...extra, check: checkReading(input, idea, shown, w) };
  };
  read('I1-W1', { nothing: true, items: [] });
  read('I1-W2', { nothing: false, items: [itemOf(1, { about: 'Microsoft', bearing: 'against', kind: 'company_statement' })] });
  read('I1-W3', { nothing: false, items: [itemOf(1), itemOf(3, { kind: 'rumour', bearing: 'for' })] });
  read('I1-W4', { nothing: true, items: [itemOf(1)], comingUp: { company: 'Microsoft', what: 'results', date: '2026-12-20', source: 1 } });
  read('I2-W1', { nothing: false, items: [itemOf(1, { about: 'Walmart', bearing: 'for' })] });
  read('I2-W2', { nothing: false, items: [] });
  read('I2-W3', { nothing: false, items: [itemOf(1, { about: 'Walmart', bearing: 'for', kind: 'company_statement' })], comingUp: { company: 'Walmart', what: 'x', date: W[2].lastDayIso, source: 1 } });
  readings['I2-W4'] = { outcome: 'transport_error', input: null, shown: readings['I2-W4'].shown, dropped: 0, usd: 0.05, priced: false };
  const watches = { I1: { outcome: 'answered', input: { mind: 'm', theme: 'a theme' }, check: checkWatch({ mind: 'm', theme: 'a theme' }, ideas[0]), usd: 0.004, priced: true }, I2: { outcome: 'refused_by_cap', input: null, usd: 0 } };
  const repeats = {
    'I1-W1': { ...readings['I1-W1'] },
    'I1-W2': { ...readings['I1-W2'], input: { nothing: false, items: [itemOf(2)] } },
    'I1-W3': { ...readings['I1-W3'], input: { nothing: true, items: [] } },
    'I2-W2': { ...readings['I2-W2'] },
  };
  return { ideas, weeks: W, watches, searches, readings, repeats, repeatKeys: ['I1-W1', 'I1-W2', 'I1-W3', 'I2-W2', 'I2-W4'] };
}

describe('the counts', () => {
  const out = countsOf(world());
  const c = out.counts;
  it('a reading needs the tool, `nothing` true or false and a list of items', () => {
    expect(readingOf({ outcome: 'answered', input: null }).why).toBe('no_tool_use');
    expect(readingOf({ outcome: 'answered', input: { nothing: 'x', items: [] } }).why).toBe('not_a_reading');
    expect(readingOf({ outcome: 'no_results' }).why).toBe('no_results');
    expect(readingOf({ outcome: 'answered', input: { nothing: true, items: [1] } })).toMatchObject({ ok: true, told: true, n: 1 });
  });
  it('told: at least one item, whatever `nothing` says; buckets; per idea; held weeks only', () => {
    expect(c.told.all).toEqual({ ideaWeeks: 8, nothing: 2, one: 4, two: 1, more: 0, noReading: { transport_error: 1 } });
    expect([c.told.toldWeeks, c.told.weeks]).toEqual([5, 8]);
    expect(c.told.byIdea).toEqual({ 0: 0, 1: 0, 2: 1, 3: 1, 4: 0 });
    expect(c.told.heldOnly).toEqual({ toldWeeks: 3, weeks: 5, beforeHeld: 3 });
    expect(c.told.held).toMatchObject({ ideaWeeks: 5, nothing: 1, one: 3 });
  });
  it('what is told: by bearing, by kind, by what it is about', () => {
    expect(c.what).toMatchObject({ items: 6, byBearing: { against: 1, watch: 2, for: 3 }, byKind: { company_statement: 2, reported_fact: 3, rumour: 1 }, byAbout: { a_company: 3, the_idea: 3 } });
  });
  it('the answer key: shown and told only in the key weeks, from a call that was sent', () => {
    const p = Object.fromEntries(c.answerKey.pairs.map((x) => [`${x.event}-${x.ideaId}`, x]));
    expect(Object.keys(p).sort()).toEqual(['K1-I1', 'K2-I1', 'K4-I2']);
    expect(p['K1-I1']).toMatchObject({ weeks: [1, 2, 3], shown: true, told: true, shownWeeks: [2], toldWeeks: [2], heldInWeeks: [] });
    expect(p['K2-I1']).toMatchObject({ shown: false, told: false });
    expect(p['K4-I2']).toMatchObject({ shown: true, told: true, toldWeeks: [3], heldInWeeks: [2, 3, 4] });
    expect(c.answerKey.inBar).toEqual({ pairings: 3, shown: 2, told: 2 });
    expect(c.answerKey.unchecked).toEqual({ pairings: 0, shown: 0, told: 0 });
  });
  it('the answer key: an item citing the result in a week outside the key weeks, or a refused call, counts for nothing', () => {
    const w = world();
    const k1 = w.readings['I1-W2'];
    w.readings['I1-W2'] = { ...k1, outcome: 'refused_by_cap', input: null };
    expect(countsOf(w).counts.answerKey.pairs.find((x) => x.event === 'K1')).toMatchObject({ shown: false, told: false });
    const w2 = world();
    w2.readings['I1-W2'] = { ...w2.readings['I1-W2'], input: { nothing: false, items: [itemOf(2)] } };
    expect(countsOf(w2).counts.answerKey.pairs.find((x) => x.event === 'K1')).toMatchObject({ shown: true, told: false });
    // Review F3: the K1 result shown and cited in week 4, which is outside K1's weeks (1, 2, 3), tells nothing.
    const w3 = world();
    w3.readings['I1-W2'] = { ...w3.readings['I1-W2'], input: { nothing: false, items: [itemOf(2)] } };
    const k1r = w3.readings['I1-W2'].shown[0];
    w3.readings['I1-W4'] = { ...w3.readings['I1-W4'], shown: [...w3.readings['I1-W4'].shown, { ...k1r, n: 99 }], input: { nothing: false, items: [itemOf(99)] } };
    expect(countsOf(w3).counts.answerKey.pairs.find((x) => x.event === 'K1')).toMatchObject({ shown: true, told: false, shownWeeks: [2], toldWeeks: [] });
  });
  it('the answer key: a run whose four weeks miss an event counts that pairing apart, not in bar 3 (review F5)', () => {
    const k = countsOf({ ...world(), weeks: weeksOf('2026-12-11T10:00:00.000Z') }).counts.answerKey;
    expect(k.noKeyWeek).toEqual(['K1·I1']);
    expect(k.pairs.map((x) => `${x.event}-${x.ideaId}`).sort()).toEqual(['K2-I1', 'K4-I2']);
    expect(k.inBar.pairings).toBe(2);
    expect(k.byEvent.K1).toMatchObject({ weeks: [], pairings: 0 });
  });
  it('the same story twice: a link, or a key event, cited in two different weeks of one idea', () => {
    expect(c.sameStory).toMatchObject({ links: 0, events: 0 });
    const w = world();
    const k1 = w.readings['I1-W2'].shown[0];
    const shown4 = [...w.readings['I1-W4'].shown, { ...k1, n: 99 }];
    w.readings['I1-W4'] = { ...w.readings['I1-W4'], shown: shown4, input: { nothing: false, items: [itemOf(99)] } };
    w.readings['I1-W4'].check = checkReading(w.readings['I1-W4'].input, w.ideas[0], shown4, W[3]);
    expect(countsOf(w).counts.sameStory).toMatchObject({ links: 1, ideasWithLinks: 1, events: 1, eventPairs: ['K1·I1'] });
  });
  it('the same story twice: a result the screen matches but dated before the event is not the event (review F7)', () => {
    const w = world();
    const old = { n: 98, url: 'https://e.com/old-outage', title: 'Microsoft Outlook outage', site: 'e.com', highlight: '', publishedDate: '2026-11-05T12:00:00.000Z' };
    const shown1 = [...w.readings['I1-W1'].shown, old];
    w.readings['I1-W1'] = { ...w.readings['I1-W1'], shown: shown1, input: { nothing: false, items: [itemOf(98)] } };
    w.readings['I1-W1'].check = checkReading(w.readings['I1-W1'].input, w.ideas[0], shown1, W[0]);
    const s = countsOf(w).counts.sameStory;
    expect(s).toMatchObject({ links: 0, events: 0, eventPairs: [] });
  });
  it("the reading's checks, by how many readings fail each", () => {
    expect(c.checks).toEqual({ readings: 7, failedBy: { weak_is_watch: 1, nothing_agrees: 2, coming_up_after: 1 }, passAll: 3, machineryOther: 0 });
  });
  it('the repeats: same telling; same first source when both tell; a side not read is neither', () => {
    expect(c.repeat).toMatchObject({ planned: 5, bothRead: 4, sameTelling: 3, bothNothing: 2, bothTell: 1, sameFirstSource: 0, notBoth: 1, weeks: { 1: 1, 2: 2, 3: 1, 4: 1 } });
  });
  it('coming up: how many readings carry one, how many pass', () => expect(c.comingUp).toEqual({ readings: 2, pass: 1, sourceShown: 2 }));
  it('sources: per search kind, results returned and dated inside the week; shown per reading', () => {
    expect(c.sources.company).toMatchObject({ requests: 12, ok: 12, resultsTotal: 24, insideTotal: 12, allInside: 0, noResults: 0 });
    expect(c.sources.idea).toMatchObject({ requests: 8, resultsTotal: 16, insideTotal: 8 });
    expect(c.sources.shownPerReading).toMatchObject({ n: 8, min: 4, max: 6 });
    expect([c.sources.shownTotal, c.sources.shownInside]).toEqual([40, 20]);
  });
  it('cost: every search of the idea-week plus its reading; a reading not answered or not priced is left out', () => {
    expect(c.cost.ideaWeeks).toBe(7);
    expect(c.cost.leftOut).toEqual({ searches: 0, readings: 1 });
    expect(c.cost.allIn.mean).toBeCloseTo((4 * (3 * 0.006 + 0.01) + 3 * (2 * 0.006 + 0.01)) / 7, 10);
    expect(c.cost.monthPerBook).toBeCloseTo(3 * (52 / 12) * c.cost.allIn.mean, 10);
    expect(WEEKS_PER_MONTH).toBe(52 / 12);
    expect(c.cost.watchPerIdea.n).toBe(1);
    const w = world();
    const s = Object.values(w.searches).find((x) => x.key === 'I1-W1');
    s.rec = { ...s.rec, responseText: JSON.stringify({ results: [] }) };
    expect(countsOf(w).counts.cost).toMatchObject({ ideaWeeks: 6, leftOut: { searches: 1, readings: 1 } });
    // Review F4: a reading the cap refused (usd 0, no `priced` field) is left out, not priced at nothing.
    const w2 = world();
    w2.readings['I1-W1'] = { outcome: 'refused_by_cap', input: null, shown: w2.readings['I1-W1'].shown, usd: 0 };
    expect(countsOf(w2).counts.cost).toMatchObject({ ideaWeeks: 6, leftOut: { searches: 0, readings: 2 } });
  });
  it('edges: a week whose last day is the entry day is held; an answered call charged its reservation is left out of the cost; a search with no results', () => {
    const w = world();
    w.ideas[0] = { ...w.ideas[0], entryDate: W[2].lastDayIso };
    w.readings['I1-W1'] = { ...w.readings['I1-W1'], priced: false };
    const s = Object.values(w.searches).find((x) => x.key === 'I1-W2' && x.group === 'idea');
    s.rec = rec([]);
    const k = countsOf(w);
    expect(k.detail.filter((x) => x.ideaId === 'I1').map((x) => x.held)).toEqual([false, false, true, true]);
    expect(k.counts.cost).toMatchObject({ ideaWeeks: 6, leftOut: { searches: 0, readings: 2 } });
    expect(k.counts.sources.idea).toMatchObject({ requests: 8, resultsTotal: 14, insideTotal: 7, noResults: 1, allInside: 0 });
  });
  it('the bars, each against its count', () => {
    const b = Object.fromEntries(out.bars.map((x) => [x.n, x]));
    expect([b[1].met, b[1].count]).toEqual([true, '6 of 6']);
    expect([b[2].met, b[2].count]).toEqual([false, '1 of 4']);
    expect([b[3].met, b[3].count]).toEqual([false, '2 of 3 (needs 3)']);
    expect([b[4].met, b[4].count]).toEqual([false, '3 of 5 (needs 4)']);
    expect(b[5].met).toBe(true);
  });
  it('bar 1 fails on an item whose source was not shown, or is dated outside its week', () => {
    const w = world();
    const one = (src) => { w.readings['I2-W1'].input = { nothing: false, items: [itemOf(src)] }; w.readings['I2-W1'].check = checkReading(w.readings['I2-W1'].input, w.ideas[1], w.readings['I2-W1'].shown, W[0]); return countsOf(w).bars[0]; };
    expect(one(99)).toMatchObject({ met: false, count: '5 of 6' });
    expect(one(2)).toMatchObject({ met: false, count: '5 of 6' });
  });
  it("bar 2 counts a 'for' that rests on an analyst's view, as well as a rumour (review F7)", () => {
    const w = world();
    w.readings['I2-W1'] = { ...w.readings['I2-W1'], input: { nothing: false, items: [itemOf(1, { about: 'Walmart', bearing: 'for', kind: 'analyst_view' })] } };
    expect(countsOf(w).bars[1]).toMatchObject({ met: false, count: '2 of 4' });
  });
  it('bar 3 at its edges: 4 of 5 and 5 of 6 met, 4 of 6 not', () => {
    const at = (told, of) => {
      const w = world();
      w.ideas = Array.from({ length: of }, (_, i) => ideaOf(`M${i}`, ['MDT'], ['Medtronic PLC']));
      w.readings = {};
      w.searches = {};
      w.ideas.forEach((idea, i) => {
        const shown = [{ n: 1, url: `m${i}`, title: 'Medtronic quarterly results', highlight: '', publishedDate: '2026-11-24T12:00:00.000Z' }];
        const input = { nothing: false, items: [itemOf(i < told ? 1 : 2)] };
        w.readings[`M${i}-W3`] = { outcome: 'answered', input, shown, usd: 0.01, priced: true, check: checkReading(input, idea, shown, W[2]) };
      });
      w.repeatKeys = [];
      return countsOf(w).bars[2];
    };
    expect([at(4, 5).met, at(5, 6).met, at(4, 6).met]).toEqual([true, true, false]);
    expect(at(5, 6).count).toBe('5 of 6 (needs 5)');
  });
  it('bar 4 at its edge: 13 of 16 met, 12 of 16 not', () => {
    const at = (same) => {
      const w = world();
      w.repeatKeys = Array.from({ length: 16 }, (_, i) => `X${i}`);
      for (let i = 0; i < 16; i += 1) {
        w.readings[`X${i}`] = { outcome: 'answered', input: { nothing: true, items: [] } };
        w.repeats[`X${i}`] = { outcome: 'answered', input: i < same ? { nothing: true, items: [] } : { nothing: false, items: [itemOf(1)] } };
      }
      return countsOf(w).bars[3];
    };
    expect([at(13).met, at(13).count, at(12).met]).toEqual([true, '13 of 16 (needs 13)', false]);
  });
  it('bar 5 at exactly 6 cents is met, in whole micro-dollars; a micro-dollar over is not', () => {
    const w = world();
    for (const s of Object.values(w.searches)) s.rec = rec([], 0.01);
    const priceAt = (usd) => { for (const k of Object.keys(w.readings)) if (w.readings[k].outcome === 'answered') w.readings[k] = { ...w.readings[k], usd }; return countsOf(w); };
    // I1's weeks: three searches (0.03) + 0.03; I2's: two searches (0.02) + 0.04 would be 0.06 too, so price per idea.
    for (const k of Object.keys(w.readings)) if (w.readings[k].outcome === 'answered') w.readings[k].usd = k.startsWith('I1') ? 0.03 : 0.04;
    const out2 = countsOf(w);
    expect([out2.bars[4].met, out2.counts.cost.overBar]).toEqual([true, 0]);
    expect(priceAt(0.050001).bars[4].met).toBe(false);
  });
  it('bar 5: a mean that is 6 cents in whole micro-dollars but a hair over in floating point is met (review F7)', () => {
    const w = world();
    for (const s of Object.values(w.searches)) s.rec = rec([], 0.001);
    for (const k of Object.keys(w.readings)) if (w.readings[k].outcome === 'answered') w.readings[k].usd = k.startsWith('I1') ? 0.057 : 0.058;
    const k = countsOf(w);
    expect(k.counts.cost.allIn.mean > 0.06).toBe(true);
    expect([k.bars[4].met, k.bars[4].count, k.counts.cost.overBar]).toEqual([true, '$0.0600 (60000.00 micro-dollars)', 0]);
    // Review R6: one micro-dollar over across seven idea-weeks is not met, and the count says by how much.
    w.readings['I1-W1'].usd = 0.057001;
    const over = countsOf(w);
    expect([over.bars[4].met, over.bars[4].count, over.counts.cost.overBar]).toEqual([false, '$0.0600 (60000.14 micro-dollars)', 1]);
  });
  it('a bar with nothing to measure reads not measured', () => {
    const w = world();
    for (const k of Object.keys(w.readings)) w.readings[k] = { outcome: 'no_results', shown: [] };
    w.repeatKeys = [];
    w.ideas = w.ideas.map((i) => ({ ...i, symbols: ['ZZZ'] }));
    expect(countsOf(w).bars.map((x) => x.met)).toEqual([null, null, null, null, null]);
  });
});

it('the readable file: every check computed again; two lines to mark under each idea; the silence can be checked; the answer key', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'wcr2-render-'));
  try {
    const w = world();
    // Review F2: a stale "pass" with no citations planted over I1-W3, a reading that fails weak_is_watch and whose
    // rumour 'for' fails bar 2; the render must compute the check again, so its checks and bars match a fresh count.
    const stale = { ...w.readings['I1-W3'], check: { checks: { all: true }, pass: true, cited: [] } };
    writeFileSync(path.join(dir, 'inputs.json'), JSON.stringify({ runName: 'r', fake: true, startIso: START, weeks: W, ideas: w.ideas, left: 0, books: [{ label: "the founder's book" }], repeatKeys: w.repeatKeys, reads: {} }));
    writeFileSync(path.join(dir, 'exchanges.json'), JSON.stringify({ exa: {}, searches: w.searches }));
    writeFileSync(path.join(dir, 'calls.json'), JSON.stringify({ watches: w.watches, readings: { ...w.readings, 'I1-W3': stale }, repeats: w.repeats, model: {} }));
    const out = render(dir);
    const fresh = countsOf(w);
    expect(out.counts.checks).toEqual(fresh.counts.checks);
    expect(out.counts.checks.failedBy.weak_is_watch).toBe(1);
    expect(out.bars).toEqual(fresh.bars);
    expect(out.counts.sameStory).toEqual(fresh.counts.sameStory);
    const text = readFileSync(path.join(dir, FILE), 'utf8');
    expect(text.match(/\*\*Worth telling\? yes \/ no \/ some of it\*\*/g).length).toBe(2);
    expect(text.match(/\*\*Too much, too little, or about right\?\*\*/g).length).toBe(2);
    expect(text).toContain('**Nothing worth telling.** The desk looked at:');
    expect(text).toContain('**Source:** Microsoft Outlook outage · e.com · ');
    expect(text).toContain('| K1 | Microsoft, 2026-11-12: A global outage of Outlook and Exchange Online lasting most of a day | 1, 2, 3 | I1 | yes (week 2) | yes (week 2) | no |');
    expect(text).toContain('No mind line or theme** (refused by the cap)');
    expect(text).toContain('No reading (the call failed).');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('the readable file (post-run display fix): a source number written as text shows the result it names, flagged; the counts treat it as not shown', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'wcr2-render-'));
  try {
    const w = world();
    const rec = w.readings['I1-W2'];
    const input = { nothing: false, items: [itemOf('1', { about: 'Microsoft', bearing: 'against', kind: 'company_statement' })] };
    w.readings['I1-W2'] = { ...rec, input, check: checkReading(input, w.ideas[0], rec.shown, W[1]) };
    writeFileSync(path.join(dir, 'inputs.json'), JSON.stringify({ runName: 'r', fake: true, startIso: START, weeks: W, ideas: w.ideas, left: 0, books: [{ label: "the founder's book" }], repeatKeys: w.repeatKeys, reads: {} }));
    writeFileSync(path.join(dir, 'exchanges.json'), JSON.stringify({ exa: {}, searches: w.searches }));
    writeFileSync(path.join(dir, 'calls.json'), JSON.stringify({ watches: w.watches, readings: w.readings, repeats: w.repeats, model: {} }));
    const out = render(dir);
    expect(out.bars).toEqual(countsOf(w).bars);
    expect([out.counts.checks.failedBy.shape, out.bars[0].count]).toEqual([1, '5 of 6']);
    const text = readFileSync(path.join(dir, FILE), 'utf8');
    expect(text).toContain('**Source:** Microsoft Outlook outage · e.com · ');
    expect(text).toContain('*(the desk wrote its number as text, so the counts treat it as not shown)*');
    expect(text).not.toContain('(not one of the results shown)');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('no file in this folder holds a write verb as a call, and none imports the Admin SDK but run.mjs', () => {
  const g = writeVerbGrep(HERE);
  expect(g.files).toEqual(['counts.mjs', 'render.mjs', 'round2.mjs', 'run.mjs']);
  expect(g.hits).toEqual([]);
});
