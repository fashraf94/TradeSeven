// scripts/experiments/weekly-check-replay/replay.test.js
//
// The weekly check, replayed: the inputs, the two tasks' checks, the requests, and every count and bar (counts.mjs).
// Each count has a row that fails if its rule is broken (the planted-bug check in the report runs against these rows).

import { describe, it, expect } from 'vitest';
import {
  weeksOf, paperPlansOf, heldIdeaOf, checkEvent, checkReading, searchBody, controlBody, controlCompaniesOf, ideaWeeksOf,
  repeatKeysOf, topOf, readRequest, eventRequest, toolInputOf, insideWeek, writtenDay, EVENT_INSTRUCTION, READ_INSTRUCTION,
} from './replay.mjs';
import { countsOf, tenthsOf, scoreOf, readingOf, WEEKS_PER_MONTH } from './counts.mjs';
import { limitBreaches } from '../exa-decisions-trial/trial.mjs';
import { writeVerbGrep, HERE as ROUND1_HERE } from '../directions-paper-test/lib.mjs';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { render, FILE } from './render.mjs';

const START = '2026-12-03T10:00:00.000Z';
const W = weeksOf(START);

describe('the inputs', () => {
  it('four seven-day windows, oldest first, the last ending at the start, dates written in UTC', () => {
    expect(W.map((w) => w.week)).toEqual([1, 2, 3, 4]);
    expect(W[3].endPublishedDate).toBe(START);
    expect(W[3].startPublishedDate).toBe('2026-11-26T10:00:00.000Z');
    expect(W[0].startPublishedDate).toBe('2026-11-05T10:00:00.000Z');
    for (let i = 1; i < 4; i += 1) expect(W[i].startPublishedDate).toBe(W[i - 1].endPublishedDate);
    expect([W[3].firstDay, W[3].lastDay, W[3].lastDayIso]).toEqual(['26 November 2026', '3 December 2026', '2026-12-03']);
    expect(writtenDay(Date.parse('2026-12-03T00:00:00.000Z') - 1)).toBe('2 December 2026');
  });

  it("group B: arm B, first run, directions 1 to 10, the 0-based pick; a bad pick gives no plan", () => {
    const plan = (t) => ({ names: ['NVDA'], thesis: t, wrongIfEvent: `${t} line` });
    const answers = [];
    for (let n = 1; n <= 11; n += 1) answers.push({ arm: 'B', n, rep: 1, input: { drafts: [plan(`d${n}a`), plan(`d${n}b`)], pick: { index: n === 3 ? -1 : n === 4 ? 2 : n === 5 ? 1.5 : 1 } } });
    answers.push({ arm: 'B', n: 1, rep: 2, input: { drafts: [plan('rep2')], pick: { index: 0 } } }, { arm: 'A', n: 2, rep: 1, input: { drafts: [plan('armA')], pick: { index: 0 } } });
    const { plans, missing } = paperPlansOf({ answers });
    expect(missing).toEqual([3, 4, 5]);
    expect(plans.map((p) => p.id)).toEqual(['B01', 'B02', 'B06', 'B07', 'B08', 'B09', 'B10']);
    expect(plans[0]).toMatchObject({ thesis: 'd1b', changeMind: 'd1b line', companies: ['NVIDIA Corporation'] });
  });

  it("group A: the thesis's text, the entry session, else the admission day; nothing else kept", () => {
    const rec = { status: 'holding', admittedAt: '2026-11-20T21:00:00.000Z', entry: { sessionDate: '2026-11-23' }, contract: { slot: 'medium', names: ['JPM'], thesis: { text: 'Banks.', author: 'agent' }, desk: 'shadow' }, ideaId: 'idea_x', bookId: 'b', userId: 'u' };
    const a = heldIdeaOf(rec, { id: 'A01', book: "the founder's book" });
    expect(a).toMatchObject({ thesis: 'Banks.', entryDate: '2026-11-23', entered: true, slot: 'medium' });
    expect(JSON.stringify(a)).not.toMatch(/idea_x|"u"|"b"/);
    expect(heldIdeaOf({ ...rec, entry: null }, { id: 'A01', book: 'x' })).toMatchObject({ entryDate: '2026-11-20', entered: false });
  });

  it('the controls: the first ten distinct companies that resolve, in order', () => {
    const ideas = [{ symbols: ['NVDA', 'ZZZZ', 'AMD'], companies: ['NVIDIA', 'ZZZZ', 'AMD Inc'] }, { symbols: ['NVDA', ...'ABCDEFGHIJ'.split('')], companies: ['NVIDIA', ...'ABCDEFGHIJ'.split('').map((c) => `${c} Co`)] }];
    const c = controlCompaniesOf(ideas);
    expect(c.map((x) => x.name)).toEqual(['NVIDIA', 'AMD Inc', 'A Co', 'B Co', 'C Co', 'D Co', 'E Co', 'F Co', 'G Co', 'H Co']);
  });

  it('the repeats: by position, step = floor(T / 20)', () => {
    const ideas = Array.from({ length: 18 }, (_, i) => ({ id: `I${i}` }));
    const iw = ideaWeeksOf(ideas);
    expect(iw.length).toBe(72);
    const keys = repeatKeysOf(iw);
    expect(keys.length).toBe(20);
    expect(keys.slice(0, 3)).toEqual(['I0-W1', 'I0-W4', 'I1-W3']);
    expect(repeatKeysOf(iw.slice(0, 12)).length).toBe(12);
  });
});

describe('step 1: the event', () => {
  const good = { actor: 'The FDA', event: 'The FDA rejects Merck\'s application for its new drug', question: 'Does the FDA reject the application?' };
  it('passes a single event', () => expect(checkEvent(good)).toMatchObject({ pass: true, questionUndated: true }));
  it.each([
    ['actor', { ...good, actor: '  ' }],
    ['one_event', { ...good, event: 'Apple cuts its outlook or delays its launch' }],
    ['one_event', { ...good, event: 'Either Apple or Google wins' }],
    ['length', { ...good, event: 'x'.repeat(161) }],
    ['no_price', { ...good, event: 'Apple stock falls after the report' }],
    ['no_price', { ...good, event: 'Apple shares trail the sector fund' }],
    ['no_price', { ...good, event: 'Apple cuts its prices in China' }],
    ['no_price', { ...good, event: 'Apple stock sank after the recall' }],
    ['no_price', { ...good, event: 'Apple shares surged on the deal' }],
    ['no_price', { ...good, event: 'Apple stock plummets as the FDA acts' }],
  ])('fails %s', (check, input) => {
    const r = checkEvent(input);
    expect(r.pass).toBe(false);
    expect(r.checks[check]).toBe(false);
  });
  it('160 characters pass; a dated question is screened', () => {
    expect(checkEvent({ ...good, event: 'x'.repeat(160) }).checks.length).toBe(true);
    expect(checkEvent({ ...good, question: 'Did the FDA reject it in December 2026?' }).questionUndated).toBe(false);
    for (const q of ['Will the FDA act in March?', 'Does it file by 5 May?', 'Does it file on May 12?', 'Does it report in Q3?']) expect(checkEvent({ ...good, question: q }).questionUndated, q).toBe(false);
    for (const q of ['Does Merck say it may march on?', 'Did the FDA say it may reject the application?']) expect(checkEvent({ ...good, question: q }).questionUndated, q).toBe(true);
  });
  it('the request: the desk\'s identity and our instruction, our tool, the desk\'s own tool choice', () => {
    const r = eventRequest({ symbols: ['MRK'], companies: ['Merck'], thesis: 'T', changeMind: 'L' });
    expect(Object.keys(r).sort()).toEqual(['messages', 'system', 'tool_choice', 'tools']);
    expect(r.system[0].text.endsWith(EVENT_INSTRUCTION)).toBe(true);
    expect(r.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
    expect(r.messages[0].content).toContain('"would change our mind" line: L');
    expect(toolInputOf({ content: [{ type: 'text', text: 'x' }, { type: 'tool_use', name: 'checkable_event', input: good }] }, 'checkable_event')).toEqual({ ok: true, input: good });
    expect(toolInputOf({ content: [{ type: 'tool_use', name: 'other', input: good }] }, 'checkable_event').ok).toBe(false);
  });
});

describe('step 2: the requests', () => {
  const idea = { symbols: ['MRK'], companies: ['Merck'] };
  it('one dated search per week, inside Exa\'s limits', () => {
    const b = searchBody(idea, 'The FDA rejects the drug', W[0]);
    expect(b).toMatchObject({ type: 'auto', numResults: 10, startPublishedDate: W[0].startPublishedDate, endPublishedDate: W[0].endPublishedDate, contents: { highlights: true }, query: 'The FDA rejects the drug (Merck)' });
    expect(b.decisions.questions.happened.instructions).toBe('Between 5 November 2026 and 12 November 2026, did this happen: The FDA rejects the drug');
    expect(Object.keys(b.decisions.questions.evidence.criteria)).toEqual(['company_statement', 'reported_fact', 'analyst_view', 'rumour', 'nothing_relevant']);
    expect(limitBreaches(b)).toEqual([]);
    const c = controlBody('Merck', W[3]);
    expect(c.query).toBe('Between 26 November 2026 and 3 December 2026, did Merck announce that it will delist its shares from every United States stock exchange?');
    expect(limitBreaches(c)).toEqual([]);
  });
  it('inside a week: both edges in, no date out', () => {
    expect(insideWeek(W[1].startPublishedDate, W[1])).toBe(true);
    expect(insideWeek(W[1].endPublishedDate, W[1])).toBe(true);
    expect(insideWeek('2026-11-12T09:59:59.000Z', W[1])).toBe(false);
    expect(insideWeek(null, W[1])).toBe(false);
  });
});

describe('step 3: the reading', () => {
  const top = topOf([
    { title: 'A', url: 'https://www.a.com/x', publishedDate: '2026-11-28T00:00:00.000Z', highlights: ['h1', 'h2'] },
    { title: 'B', url: 'https://b.com/y', publishedDate: '2026-11-01T00:00:00.000Z' },
    { title: 'C', url: 'https://c.com/z' },
  ]);
  const ok = { call: 'against', source: 1, line: 'Merck said on 28 November it would stop the trial.' };
  it('shows title, site, date and highlight for the top five', () => {
    expect(top[0]).toMatchObject({ n: 1, site: 'a.com', highlight: 'h1 … h2' });
    expect(topOf(Array.from({ length: 9 }, () => ({}))).length).toBe(5);
    const r = readRequest({ symbols: ['MRK'], companies: ['Merck'], thesis: 'T' }, 'E', W[3], { score: 0.3, evidence: 'rumour', top });
    expect(r.system[0].text.endsWith(READ_INSTRUCTION)).toBe(true);
    expect(r.messages[0].content).toContain('1. Title: A | Site: a.com | Date: 2026-11-28 | Extract: h1 … h2');
    expect(r.messages[0].content).toContain('a rumour');
  });
  it('passes a cited, dated call', () => expect(checkReading(ok, top, W[3]).pass).toBe(true));
  it.each([
    ['source_shown', { ...ok, source: 4 }],
    ['source_in_week', { ...ok, source: 2 }],
    ['source_in_week', { ...ok, source: 3 }],
    ['nothing_cites_none', { ...ok, call: 'nothing', source: 1 }],
    ['call', { ...ok, call: 'maybe' }],
    ['source_shape', { ...ok, source: 6 }],
    ['line', { ...ok, line: 'x'.repeat(161) }],
    ['line', { ...ok, line: ' ' }],
    ['no_machinery', { ...ok, line: 'Code refuses the plan.' }],
    ['no_banned', { ...ok, line: 'The thesis is validated.' }],
  ])('fails %s', (check, input) => expect(checkReading(input, top, W[3]).checks[check]).toBe(false));
  it('a nothing citing 0 passes; machinery is found on every call, not every other (no /g state)', () => {
    expect(checkReading({ call: 'nothing', source: 0, line: 'Nothing new.' }, top, W[3]).pass).toBe(true);
    const bad = { ...ok, line: 'Code said so.' };
    expect([1, 2, 3].map(() => checkReading(bad, top, W[3]).checks.no_machinery)).toEqual([false, false, false]);
    expect(checkReading({ ...ok, line: 'It was admitted, then refused.' }, top, W[3]).machineryOther).toBe(1);
  });
});

// ── The counting ──────────────────────────────────────────────────────────────────────────────────────────────────────

const rec = (p, { evidence = 'reported_fact', results = [], usd = 0.007, ms = 400, kind = 'noul' } = {}) => ({
  outcome: 'ok', usd, ms,
  responseText: JSON.stringify({ results, costDollars: { total: usd }, decisions: { answers: { happened: kind === 'noul' ? { type: 'noul', noul: p } : { type: 'refusal' }, evidence: { type: 'choice', choice: evidence } } } }),
});
const read = (call, source = call === 'nothing' ? 0 : 1, extra = {}) => ({
  outcome: 'answered', usd: 0.005, ms: 2000, input: { call, source, line: 'x' },
  check: { checks: { source_shown: source >= 0 && source <= 5, source_in_week: true, ...extra }, machineryOther: 0 },
});

function world() {
  const ideas = [
    { id: 'A01', group: 'A', entryDate: '2026-11-27' },
    { id: 'A02', group: 'A', entryDate: '2026-10-01' },
    { id: 'B01', group: 'B', entryDate: null },
  ];
  const evOk = { outcome: 'answered', input: { event: 'e' }, check: { pass: true, checks: { actor: true, one_event: true, length: true, no_price: true }, questionUndated: true }, usd: 0.004 };
  const events = { A01: evOk, A02: { ...evOk, check: { pass: false, checks: { actor: true, one_event: false, length: true, no_price: true }, questionUndated: false } }, B01: { outcome: 'transport_error', input: null } };
  const inW = (w) => W[w - 1].startPublishedDate;
  const searches = {
    'A01-W1': rec(0.1, { results: [{ url: 'u1', publishedDate: inW(1) }, { url: 'u2' }] }),
    'A01-W2': rec(0.3, { results: [{ url: 'u1', publishedDate: inW(2) }] }),
    'A01-W3': rec(0.5, { evidence: 'rumour' }),
    'A01-W4': rec(0.7, { evidence: 'analyst_view', usd: 0.03 }),
    'A02-W1': rec(0.6), 'A02-W2': rec(0, { kind: 'refusal' }), 'A02-W3': rec(0.65), 'A02-W4': rec(0.8499),
  };
  const readings = {
    'A01-W1': read('against'), 'A01-W2': read('against'), 'A01-W3': read('against'), 'A01-W4': read('nothing'),
    'A02-W1': read('cant_tell'), 'A02-W2': read('for', 1, { source_in_week: false }), 'A02-W3': read('against'), 'A02-W4': { outcome: 'transport_error' },
    'B01-W1': { outcome: 'no_event' }, 'B01-W2': { outcome: 'no_event' }, 'B01-W3': { outcome: 'no_event' }, 'B01-W4': { outcome: 'no_event' },
  };
  const repeats = { 'A01-W1': read('against', 2), 'A01-W3': read('nothing'), 'A02-W1': read('cant_tell'), 'A02-W4': read('for') };
  const controls = [rec(0.1, { results: [{ url: 'c1', publishedDate: inW(4) }, { url: 'c2', publishedDate: inW(1) }] }), rec(0.0999), rec(0.1001), rec(0, { kind: 'refusal' }), { outcome: 'http_500' }];
  return { ideas, weeks: W, events, searches, controls, readings, repeats, repeatKeys: ['A01-W1', 'A01-W3', 'A02-W1', 'A02-W4'] };
}

describe('the counts', () => {
  const out = countsOf(world());
  const c = out.counts;
  it('events: answered, all four checks, by check, the dated-question screen', () => {
    expect(c.events).toEqual({ ideas: 3, answered: 2, notAnswered: { transport_error: 1 }, passAll: 1, failedBy: { one_event: 1 }, questionUndated: 1 });
  });
  it('told: not `nothing`, readings only; per held idea; over held weeks', () => {
    expect(c.told.calls.A).toEqual({ ideaWeeks: 8, against: 4, for: 1, nothing: 1, cant_tell: 1, noReading: { transport_error: 1 } });
    expect(c.told.calls.B.noReading).toEqual({ no_event: 4 });
    expect(c.told.A).toEqual({ ideas: 2, toldWeeks: 6, weeks: 8, byIdea: { 0: 0, 1: 0, 2: 0, 3: 2, 4: 0 }, heldOnly: { toldWeeks: 3, weeks: 5, beforeHeld: 3 }, unread: 1 });
    expect(c.told.B).toMatchObject({ ideas: 1, toldWeeks: 0, byIdea: { 0: 1 } });
  });
  it('jumps: a rise is 0.2 or more on two scores; week 1 and a missing score give no change', () => {
    const d = Object.fromEntries(out.detail.map((x) => [x.key, x]));
    expect([d['A01-W1'].change, d['A01-W2'].change, d['A01-W4'].change]).toEqual([null, 0.2, 0.2]);
    expect([d['A02-W2'].change, d['A02-W3'].change, d['A02-W4'].change]).toEqual([null, null, 0.1999]);
    expect(c.jumps.A).toEqual({ changes: 4, rises: 3, risesAgainst: 2, risesByCall: { against: 2, nothing: 1 }, against: 4, againstWithRise: 2, againstNoRise: 0, againstNoChange: 2, againstHigh: 1 });
  });
  it('controls: 0.1 or less, as a probability; the rest counted apart', () => {
    expect(c.controls).toMatchObject({ asked: 5, scores: [0.0999, 0.1, 0.1001], atOrBelow: 2, notScored: { refusal: 1, failed: 1 } });
  });
  it('spread: by tenth, lower edge in, 1 in the last', () => {
    expect(tenthsOf([0, 0.0999, 0.1, 0.2, 0.9, 1, 0.8999])).toEqual([2, 1, 1, 0, 0, 0, 0, 0, 1, 2]);
    expect(c.spread).toMatchObject({ n: 7, min: 0.1, max: 0.8499, notScored: { refusal: 1, not_searched: 4 } });
  });
  it('repeats: same call and same source only when both are readings', () => {
    expect(c.repeat).toEqual({ planned: 4, bothRead: 3, sameCall: 2, sameSource: 1, notBoth: 1 });
  });
  it('sources: results returned, dated inside the week, a link seen in two weeks', () => {
    expect(c.sources).toMatchObject({ requests: 8, resultsTotal: 3, insideTotal: 2, requestsAllInside: 1, requestsNoResults: 6, urlsInTwoWeeks: 1, ideasWithSuch: 1 });
    expect(c.sources.controls).toEqual({ requests: 4, resultsTotal: 2, insideTotal: 1, requestsNoResults: 3 });
  });
  it('evidence by call; against on a rumour or an analyst\'s view', () => {
    expect(c.evidence.byCall.against).toEqual({ reported_fact: 3, rumour: 1 });
    expect(c.evidence.againstWeak).toBe(1);
  });
  it('cost: search plus first reading per idea-week, the mean, and a month for a book of three', () => {
    expect(c.cost.ideaWeeks).toBe(7);
    expect(c.cost.allIn.mean).toBeCloseTo((6 * 0.012 + 0.035) / 7, 10);
    expect(c.cost.overBar).toBe(1);
    expect(c.cost.monthPerBook).toBeCloseTo(3 * WEEKS_PER_MONTH * c.cost.allIn.mean, 10);
    expect(c.cost.eventPerIdea.n).toBe(2);
  });
  it('the bars, each against its count', () => {
    const b = Object.fromEntries(out.bars.map((x) => [x.n, x]));
    expect([b[1].met, b[1].count]).toEqual([false, '4 of 5']);
    expect([b[2].met, b[2].count]).toEqual([false, '2 of 4 (needs 4)']);
    expect([b[3].met, b[3].count]).toEqual([false, '1 of 4']);
    expect([b[4].met, b[4].count]).toEqual([false, '2 of 5']);
    expect(b[5].met).toBe(true);
  });
  it('bars met at their edges', () => {
    const w = world();
    w.readings['A02-W2'] = read('for');
    w.searches['A01-W3'] = rec(0.5);
    w.repeats = { 'A01-W1': read('against'), 'A01-W3': read('against'), 'A02-W1': read('cant_tell'), 'A02-W4': read('for') };
    w.readings['A02-W4'] = read('for');
    w.controls = Array.from({ length: 10 }, (_, i) => rec(i < 8 ? 0.1 : 0.5));
    w.searches['A01-W4'] = rec(0.7, { usd: 0.025 });
    const b = Object.fromEntries(countsOf(w).bars.map((x) => [x.n, x]));
    expect([b[1].met, b[2].met, b[3].met, b[4].met]).toEqual([true, true, true, true]);
    w.searches['A01-W4'] = rec(0.7, { usd: 0.25 });
    expect(countsOf(w).bars[4].met).toBe(false);
  });
  it('edges: a week ending on the entry day is held; an against at exactly 0.6 is high', () => {
    const w = world();
    w.ideas[0] = { ...w.ideas[0], entryDate: W[2].lastDayIso };
    w.searches['A01-W3'] = rec(0.6);
    const out2 = countsOf(w);
    expect(out2.detail.find((x) => x.key === 'A01-W3').held).toBe(true);
    expect(out2.detail.find((x) => x.key === 'A01-W2').held).toBe(false);
    expect(out2.counts.jumps.A.againstHigh).toBe(2);
  });
  it('bar 2 at its edge: 18 of 20 met, 17 of 20 not', () => {
    const at = (same) => {
      const w = world();
      w.repeatKeys = Array.from({ length: 20 }, (_, i) => `X${i}`);
      for (let i = 0; i < 20; i += 1) { w.readings[`X${i}`] = read('for'); w.repeats[`X${i}`] = read(i < same ? 'for' : 'against'); }
      return countsOf(w).bars.find((b) => b.n === 2);
    };
    expect([at(18).met, at(18).count]).toEqual([true, '18 of 20 (needs 18)']);
    expect(at(17).met).toBe(false);
  });
  it('review F3: a search that reported no cost, and a call charged its reservation, are left out of the cost and counted apart', () => {
    const w = world();
    const noCost = JSON.parse(w.searches['A01-W1'].responseText);
    delete noCost.costDollars;
    w.searches['A01-W1'] = { ...w.searches['A01-W1'], usd: 0, responseText: JSON.stringify(noCost) };
    w.readings['A01-W2'] = { ...read('against'), usd: 0.066, priced: false };
    const k = countsOf(w).counts.cost;
    expect([k.ideaWeeks, k.unpriced]).toEqual([5, { searches: 1, readings: 1 }]);
    expect(k.allIn.mean).toBeCloseTo((4 * 0.012 + 0.035) / 5, 10);
  });
  it('review F4: the event cost covers calls that were sent and priced', () => {
    const w = world();
    w.events.B01 = { outcome: 'refused_by_cap', input: null, usd: 0 };
    expect(countsOf(w).counts.cost.eventPerIdea.n).toBe(2);
    w.events.A02 = { ...w.events.A02, priced: false };
    expect(countsOf(w).counts.cost.eventPerIdea.n).toBe(1);
  });
  it('review F5: bar 5 at exactly 3 cents is met, in whole micro-dollars (0.005 + 0.025 is over 0.03 as floats)', () => {
    expect(0.005 + 0.025 > 0.03).toBe(true);
    const w = world();
    for (const k of Object.keys(w.searches)) w.searches[k] = rec(0.5, { usd: 0.005 });
    for (const k of Object.keys(w.readings)) if (w.readings[k].outcome === 'answered') w.readings[k] = { ...w.readings[k], usd: 0.025 };
    const out2 = countsOf(w);
    expect([out2.bars[4].met, out2.counts.cost.overBar, out2.counts.cost.ideaWeeks]).toEqual([true, 0, 7]);
    for (const k of Object.keys(w.readings)) if (w.readings[k].outcome === 'answered') w.readings[k] = { ...w.readings[k], usd: 0.025001 };
    const out3 = countsOf(w);
    expect([out3.bars[4].met, out3.counts.cost.overBar]).toEqual([false, 7]);
  });
  it('review F8: a bar with nothing to measure reads not measured; bar 4 needs all ten controls asked', () => {
    const w = world();
    for (const k of Object.keys(w.readings)) w.readings[k] = { outcome: 'no_event' };
    w.repeatKeys = [];
    w.controls = [];
    const b = countsOf(w).bars.map((x) => x.met);
    expect(b).toEqual([null, null, null, null, null]);
    w.controls = Array.from({ length: 9 }, () => rec(0.05));
    expect(countsOf(w).bars[3].met).toBe(false);
    w.controls.push(rec(0.05));
    expect(countsOf(w).bars[3].met).toBe(true);
  });
  it('review F10: a repeat has the same source only when both sources are numbers', () => {
    const w = world();
    w.readings['A01-W1'] = read('against', 1.5);
    w.repeats['A01-W1'] = read('against', 'two');
    expect(countsOf(w).counts.repeat).toMatchObject({ sameCall: 2, sameSource: 1 });
  });
  it('a reading needs the tool and one of the four calls', () => {
    expect(readingOf({ outcome: 'answered', input: null }).why).toBe('no_tool_use');
    expect(readingOf({ outcome: 'answered', input: { call: 'maybe' } }).why).toBe('call_not_one_of_four');
    expect(scoreOf(undefined)).toMatchObject({ p: null, kind: 'not_searched', usd: null });
  });
});

it('review F11: the readable file says an event answered without the tool was not written through the tool', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'wcr-render-'));
  try {
    const idea = { id: 'A01', group: 'A', book: "the founder's book", slot: 'medium', symbols: ['MRK'], companies: ['Merck'], thesis: 'T', entryDate: '2026-11-01', entered: true, changeMind: null };
    writeFileSync(path.join(dir, 'inputs.json'), JSON.stringify({ runName: 'r', fake: true, startIso: START, weeks: W, ideas: [idea], books: [{ label: "the founder's book" }], directions: [], missingPlans: [], repeatKeys: [], reads: {} }));
    writeFileSync(path.join(dir, 'exchanges.json'), JSON.stringify({ exa: {}, searches: {}, controls: [] }));
    writeFileSync(path.join(dir, 'calls.json'), JSON.stringify({ events: { A01: { outcome: 'answered', input: null } }, readings: Object.fromEntries(W.map((w) => [`A01-W${w.week}`, { outcome: 'no_event' }])), repeats: {}, model: {} }));
    render(dir);
    const text = readFileSync(path.join(dir, FILE), 'utf8');
    expect(text).toContain('**No event was written** (no answer through the tool)');
    expect(text).not.toContain('(answered)');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('no file in this folder holds a write verb as a call, and none imports the Admin SDK but run.mjs', () => {
  const here = path.resolve(ROUND1_HERE, '..', 'weekly-check-replay');
  const g = writeVerbGrep(here);
  expect(g.files).toEqual(['counts.mjs', 'render.mjs', 'replay.mjs', 'run.mjs']);
  expect(g.hits).toEqual([]);
});
