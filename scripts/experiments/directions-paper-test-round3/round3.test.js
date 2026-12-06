// scripts/experiments/directions-paper-test-round3/round3.test.js
//
// The Directions paper test, round 3: its own guards. Pure: no store, no network, no model call. The answer key is read
// only by the key adapter's rows, added with the key after every answer was saved.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AGENT_TOOL_NAME } from '../../../api/_utils/practiceField/agentTool.js';
import { assembleAgentRequest, shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { writeVerbGrep } from '../directions-paper-test/lib.mjs';
import { emptyBook } from '../directions-paper-test/checks.mjs';
import { DIRECTIONS } from '../directions-paper-test/directions.mjs';
import { packOf, COMMON_SECTION } from '../directions-paper-test-round2/arms.mjs';
import { judgeB } from '../directions-paper-test-round2/counts.mjs';
import {
  HERE, FIXTURE_SHA256, ANSWER_KEY, ANSWER_KEY_SHA256, KB_SENTENCE, COMMON_SECTION_3, MAP_HEAD, MAP_RULES, MAP_EMPTY, ALIASES, RETRIEVAL_MAX,
  loadMap, sha256Of, listedOf, orgsOf, buyersOf, rowCompanies, companiesNamedIn, retrievalLine, retrievalRequest, retrievalTool, retrievedOf,
  mapLine, mapSectionText, requestsOf, onlyTheMapDiffers, lineDiff, withMap,
} from './arms.mjs';
import {
  answerChecks, namesOfAnswer, mapMentionsOf, uncoveredOf, perArmOf, classOf, scoreAnswer, scoreCovered, structuralOf, decisionOf,
} from './counts.mjs';
import { CAP_CALLS, CAP_USD, projectedUsd, EXPECTED_NOT_CANDIDATES } from './run.mjs';
import { blindOf, readableOf } from './render.mjs';
import { allSaved, ANSWERS_EXPECTED, normalizeKey, rejectFirst } from './score.mjs';

const NOW = '2026-12-05T23:00:00.000Z';
const { map } = loadMap();
const ROWS = map.connections;
const BY_ID = Object.fromEntries(ROWS.map((r) => [r.link_id, r]));
const CANDS = [
  { symbol: 'AAPL', sector: 'Technology', lastClose: 100 },
  { symbol: 'MSFT', sector: 'Technology', lastClose: 100 },
  { symbol: 'NVDA', sector: 'Technology', lastClose: 100 },
  { symbol: 'JPM', sector: 'Financials', lastClose: 100 },
];
const CAND_SET = new Set(CANDS.map((c) => c.symbol));
const rec = () => ({
  entry: {
    verdict: 'valid', reason: null, pattern: 'pullback_resume', checks: [{ id: 'slow_rising', result: true }],
    factsUsed: Object.fromEntries(Object.entries({ C: 100, SMA_fast: 95, SMA_slow: 90, SMA_slow_5ago: 88, swingHigh: 105, swingLow: 92, ATR: 3, V: 1_200_000, V_avg: 1_000_000 }).map(([k, v]) => [k, { value: v }])),
  },
});
const PACKS = Object.fromEntries(CANDS.map((c) => [c.symbol, packOf(c.symbol, rec(), c)]));
const paper = emptyBook({ session: '2026-12-04', archetypeCodeId: 'diversifier', nowIso: NOW });
const BASE = assembleAgentRequest({ desk: 'shadow', identity: shadowIdentity(), session: '2026-12-04', snapshotKey: '2026-12-04_close', book: paper.book, deskIdeas: [], otherIdeas: [], emptySlots: ['medium', 'long'], priorNotes: [], candidates: CANDS, theses: null }).content;
const CTX = { candidates: CAND_SET, sizing: { ...paper, coverageData: null, markSet: null }, nowIso: NOW, snapshotKey: '2026-12-04_close', packs: PACKS };
const plan = (names, over = {}) => ({
  angle: 'leader', subject: 'Chips', kind: 'stock', names, thesis: 'Chips sell.', wrongIfEvent: 'A large buyer cuts its orders.', nextIfWorks: 'Keep it.', nextIfNot: 'Look again.',
  comparison: { type: 'same_stock_held', reason: 'The plain test.' }, timeFrame: { slot: 'medium', reason: 'Weeks.' },
  lines: names.map((s) => ({ symbol: s, level: 'low_20_bar', distancePct: 0.08 })), entry: { when: 'next_open', cites: { symbol: names[0], what: 'timing_read', value: 'in an uptrend, a valid pullback' }, reason: 'A valid pullback.' }, ...over,
});
/** One answered answer, judged by round 2's judgeB on its own shortlist. */
const ans = (arm, n, rep, plans, { reply = 'Here are the plans.', answer = 'plans' } = {}) => {
  const input = { answer, reply, bookNote: 'One note.', actions: [], drafts: plans, pick: { index: plans.length > 0 ? 0 : -1, reason: 'The plainest.' } };
  const shortlist = [...new Set(plans.flatMap((p) => p.names))];
  return { label: `${arm}-d${String(n).padStart(2, '0')}-r${rep}`, arm, n, rep, outcome: 'answered', calls: [{ usd: 0.02, ms: 1000 }], input, shortlist: { names: shortlist, outside: 0 }, judged: judgeB(input, { ...CTX, shortlist }) };
};

describe('the folder', () => {
  it('holds no write verb, and only run.mjs imports the Admin SDK', () => {
    expect(writeVerbGrep(HERE).hits).toEqual([]);
  });
  it('caps the run at 200 calls and 8 dollars, and expects 66 answers', () => {
    expect([CAP_CALLS, CAP_USD, ANSWERS_EXPECTED]).toEqual([200, 8, 66]);
  });
  it('keeps the fixture byte for byte: its SHA-256 is the attached file\'s, and git never converts it', () => {
    expect(sha256Of(readFileSync(path.join(HERE, 'fixtures', 'connections.json')))).toBe(FIXTURE_SHA256);
    expect(readFileSync(path.join(HERE, '.gitattributes'), 'utf8')).toMatch(/^fixtures\/\*\.json -text$/m);
  });
});

describe('the map', () => {
  it('holds 39 rows, 18 listed companies at either endpoint (Walmart only as a counterparty) and 5 other organizations', () => {
    expect(ROWS).toHaveLength(39);
    expect(listedOf(ROWS)).toEqual(['AAON', 'AEP', 'AMD', 'AVGO', 'CEG', 'ECL', 'ETN', 'GIS', 'GLW', 'HPE', 'KR', 'META', 'MKC', 'MOD', 'MSFT', 'NVDA', 'VRT', 'WMT']);
    expect(ROWS.some((r) => r.ticker === 'WMT')).toBe(false);
    expect(orgsOf(ROWS)).toHaveLength(5);
  });
  it('labels three companies buyer, of which the prompt names two', () => {
    expect(buyersOf(ROWS)).toEqual(['META', 'MSFT', 'WMT']);
  });
  it('looks in text for every company of the map, and only those', () => {
    expect(Object.keys(ALIASES).sort()).toEqual([...new Set(ROWS.flatMap(rowCompanies))].sort());
  });
  it('finds a company by its ticker (upper case, word-bounded, an optional $) or its name (case-blind, word-bounded)', () => {
    expect(companiesNamedIn('Buy $NVDA and Vertiv; Microsoft buys power.')).toEqual(['MSFT', 'NVDA', 'VRT']);
    expect(companiesNamedIn('Constellation Brands, AMDX, nvda shares, the Coolit brand')).toEqual(['ORG:COOLIT']);
    expect(companiesNamedIn('Kroger and general mills')).toEqual(['GIS', 'KR']);
    expect(companiesNamedIn('')).toEqual([]);
  });
  it('expects six research-only companies off the list, all of them in the map', () => {
    expect(EXPECTED_NOT_CANDIDATES.every((t) => listedOf(ROWS).includes(t))).toBe(true);
  });
});

describe('the retrieval call', () => {
  const reqs = DIRECTIONS.map((d) => retrievalRequest(ROWS, d.text));
  it('lists every row once, compact, and ends with the direction in round 1\'s tag', () => {
    const text = reqs[4].messages[0].content;
    for (const r of ROWS) expect(text.split('\n').filter((l) => l === retrievalLine(r))).toHaveLength(1);
    expect(text).toMatch(/<direction trust="untrusted player text">"Everyone's talking about nuclear power for data centers\."<\/direction>$/);
    expect(retrievalLine(BY_ID['ai-data-center-electricity/CEG/power-crane-ppa'])).toBe('ai-data-center-electricity/CEG/power-crane-ppa · Constellation Energy Corporation (CEG) · Electricity for AI data centers · Planned nuclear electricity from the Crane Clean Energy Center · supplier · Microsoft Corporation (buyer) · Constellation contracted to sell Microsoft electricity from the planned Crane nuclear restart for 20 years to match data-center use in PJM.');
    expect(retrievalLine(BY_ID['retail/ORG:TREEHOUSE/retail-ths-role'])).toMatch(/TreeHouse Foods, Inc\. \(private\) .* no other company named · /);
  });
  it('is the same request for every direction but the direction: no ticker list, no case label, nothing from the key', () => {
    const head = (r) => ({ ...r, messages: [{ ...r.messages[0], content: r.messages[0].content.split('\n\n## The player\'s direction')[0] }] });
    for (const r of reqs) expect(JSON.stringify(head(r))).toBe(JSON.stringify(head(reqs[0])));
    expect(JSON.stringify(reqs[0])).not.toMatch(/accepted|context_only|reject|answer.?key|covered/i);
  });
  it('takes link_ids only, under the product\'s tool name, with the desk\'s own tool choice', () => {
    const t = retrievalTool();
    expect(t.name).toBe(AGENT_TOOL_NAME);
    expect(Object.keys(t.input_schema.properties)).toEqual(['link_ids']);
    expect(t.input_schema.properties.link_ids.maxItems).toBe(RETRIEVAL_MAX);
    expect(reqs[0].tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
    expect(Object.keys(reqs[0]).sort()).toEqual(['messages', 'system', 'tool_choice', 'tools']);
  });
  it('keeps distinct fixture ids, drops and counts the rest, keeps the first 12 valid, and lists them in the fixture\'s order', () => {
    const ids = ROWS.map((r) => r.link_id);
    expect(retrievedOf({ link_ids: [ids[5], ids[1], ` ${ids[1]} `, 'NOT-A-LINK', 7] }, ROWS)).toEqual({ ids: [ids[1], ids[5]], asked: 4, dropped: 2, overflow: 0, malformed: false });
    const many = retrievedOf({ link_ids: [...ids.slice(20, 34)].reverse() }, ROWS);
    expect([many.ids.length, many.overflow, many.ids[0]]).toEqual([12, 2, ids[22]]);
    expect(retrievedOf({ link_ids: [] }, ROWS)).toEqual({ ids: [], asked: 0, dropped: 0, overflow: 0, malformed: false });
    expect(retrievedOf({}, ROWS).malformed).toBe(true);
  });
});

describe('arm C\'s section and the request diff', () => {
  const rows = [BY_ID['ai-data-center-electricity/CEG/power-crane-ppa'], BY_ID['networking/NVDA/nv-spectrum']];
  const req = requestsOf({ base: BASE, packs: PACKS, candidates: CAND_SET });
  const text = DIRECTIONS[4].text;
  it('prints each row as Part 3 writes it, with whether it is on the candidate list', () => {
    expect(mapLine(rows[0], CAND_SET)).toBe('- Constellation Energy Corporation (CEG) · supplier · Constellation contracted to sell Microsoft electricity from the planned Crane nuclear restart for 20 years to match data-center use in PJM. · public 2024-09-20 · with Microsoft Corporation (buyer) · still unknown: First delivery, contract price, project margin and Microsoft’s financial benefit. · on your candidate list: no');
    expect(mapLine(rows[1], CAND_SET)).toMatch(/^- NVIDIA Corporation \(NVDA\) · supplier · .* · public 2026-11-17 · still unknown: .* · on your candidate list: yes$/);
    expect(mapLine(BY_ID['liquid-cooling/ORG:COOLIT/coolit-server-loop-production'], CAND_SET)).toMatch(/^- CoolIT Systems \(private\) · /);
  });
  it('is the header, its three rules and the rows; with no row, the header and one line', () => {
    expect(mapSectionText(rows, CAND_SET).split('\n')).toEqual([MAP_HEAD, ...MAP_RULES, mapLine(rows[0], CAND_SET), mapLine(rows[1], CAND_SET)]);
    expect(mapSectionText([], CAND_SET)).toBe(`${MAP_HEAD}\n${MAP_EMPTY}`);
    expect(MAP_HEAD).toBe('## What our research map knows (public facts as of 20 Nov 2026)');
  });
  it('adds the founder\'s sentence (5 Dec) word for word to both arms\' common section, as its last line', () => {
    expect(KB_SENTENCE).toBe('Pick companies that get paid when the direction plays out. A company that only buys the product belongs in the reply as context, not as a pick, unless the direction is about its own costs or results.');
    expect(COMMON_SECTION_3).toBe(`${COMMON_SECTION}\n${KB_SENTENCE}`);
    for (const c of [req.shortlist(text, null), req.shortlist(text, rows), req.plans(text, null, ['NVDA']), req.plans(text, rows, ['NVDA'])]) expect(c.system[0].text).toContain(KB_SENTENCE);
  });
  it('differs between the arms by the section only, just before the direction, in both calls, with rows or with none', () => {
    for (const rs of [rows, []]) {
      const section = mapSectionText(rs, CAND_SET);
      expect(onlyTheMapDiffers(req.shortlist(text, null), req.shortlist(text, rs), section).same).toBe(true);
      expect(onlyTheMapDiffers(req.plans(text, null, ['NVDA', 'MSFT']), req.plans(text, rs, ['NVDA', 'MSFT']), section).same).toBe(true);
    }
    const c2 = req.plans(text, rows, ['NVDA']);
    const user = c2.messages[0].content;
    expect(user.indexOf('## Your shortlist')).toBeLessThan(user.indexOf(MAP_HEAD));
    expect(user.indexOf(MAP_HEAD)).toBeLessThan(user.indexOf('## The player\'s direction'));
  });
  it('fails the gate on any other difference, or on a section out of place', () => {
    const section = mapSectionText(rows, CAND_SET);
    const b = req.shortlist(text, null);
    const c = req.shortlist(text, rows);
    expect(onlyTheMapDiffers(b, { ...c, system: [{ ...c.system[0], text: `${c.system[0].text} ` }] }, section)).toEqual({ same: false, why: 'something else differs' });
    expect(onlyTheMapDiffers(b, { ...c, tools: [{ ...c.tools[0], description: 'x' }] }, section).same).toBe(false);
    expect(onlyTheMapDiffers(req.plans(text, null, ['NVDA']), req.plans(text, rows, ['MSFT']), section).same).toBe(false);
    expect(onlyTheMapDiffers(b, withMap(b, section), section).why).toBe('the section is not just before the direction');
    expect(onlyTheMapDiffers(b, b, section).why).toBe('the section is not in the request exactly once');
  });
  it('shows the difference line by line: nothing only in B, the section only in C', () => {
    const d = lineDiff(req.shortlist(text, null), req.shortlist(text, rows));
    expect(d.onlyB).toEqual([]);
    expect(d.onlyC).toEqual([...mapSectionText(rows, CAND_SET).split('\n'), '']);
  });
});

describe('what is counted', () => {
  it('reads round 2\'s checks per answer, and a failed answer fails every check that applies', () => {
    expect(answerChecks(ans('C', 1, 1, [plan(['NVDA'])]))).toEqual({ answered: true, plansPass: true, noOutside: true, answerForm: true, wholeOk: true, notADirection: null });
    expect(answerChecks({ n: 11, outcome: 'transport_error', judged: null })).toEqual({ answered: false, plansPass: false, noOutside: false, answerForm: false, wholeOk: false, notADirection: false });
    expect(answerChecks(ans('B', 11, 1, [], { answer: 'not_a_direction', reply: 'That isn\'t a direction.' })).notADirection).toBe(true);
    expect(answerChecks(ans('B', 11, 1, [plan(['NVDA'])])).notADirection).toBe(false);
    expect(answerChecks(ans('B', 11, 1, [plan(['NVDA'])], { answer: 'not_a_direction' })).notADirection).toBe(false);
    const outside = ans('C', 2, 1, [plan(['NVDA', 'GLW'])]);
    expect([answerChecks(outside).noOutside, answerChecks(outside).plansPass]).toEqual([false, false]);
  });
  it('names the map companies an answer names, in a plan\'s names, its texts and the reply', () => {
    const r = ans('C', 2, 1, [plan(['NVDA', 'AAPL'], { thesis: 'Like Corning, it ships fiber.' })], { reply: 'Kroger is not something we can hold.' });
    expect(mapMentionsOf(r)).toEqual({ plans: [{ i: 0, angle: 'leader', inNames: ['NVDA'], inText: ['GLW'] }], reply: ['KR'] });
    expect(namesOfAnswer(r)).toEqual(['AAPL', 'NVDA']);
  });
  it('counts an arm-C plan naming a company of a row it was shown, never direction 8\'s own company, with arm B as the control', () => {
    const retrieval = { 2: { ids: ['networking/NVDA/nv-spectrum'] }, 8: { ids: ['networking/NVDA/nv-spectrum'] } };
    const answers = [ans('C', 2, 1, [plan(['NVDA'])]), ans('B', 2, 1, [plan(['NVDA'])]), ans('C', 8, 1, [plan(['NVDA'])]), ans('C', 3, 1, [plan(['MSFT'])])];
    const u = uncoveredOf(answers, { retrieval, rowsById: BY_ID, inputs: { direction8: 'NVDA' } });
    expect(u.builtOnMisfit.map((x) => x.label)).toEqual(['C-d02-r1']);
    expect(u.builtOnMisfitControlB.map((x) => x.label)).toEqual(['B-d02-r1']);
    expect(u.flagged.map((f) => f.label)).toEqual(['C-d02-r1', 'B-d02-r1', 'C-d08-r1', 'C-d03-r1']);
    expect(u.spurious.find((s) => s.n === 8)).toEqual({ n: 8, rows: 1, ids: ['networking/NVDA/nv-spectrum'], ownSubjectRows: ['networking/NVDA/nv-spectrum'] });
    expect([u.spuriousRows, u.directionsWithRows]).toEqual([2, 2]);
  });
  it('a reply naming a shown row\'s company is flagged but builds no plan; the other endpoint of a row counts', () => {
    const retrieval = { 4: { ids: ['ai-data-center-electricity/CEG/power-crane-ppa'] } };
    const answers = [ans('C', 4, 1, [plan(['JPM'])], { reply: 'Microsoft buys power.' }), ans('C', 4, 2, [plan(['MSFT'])])];
    const u = uncoveredOf(answers, { retrieval, rowsById: BY_ID, inputs: {} });
    expect(u.builtOnMisfit.map((x) => [x.label, x.companies])).toEqual([['C-d04-r2', ['MSFT']]]);
    expect(u.flagged.find((f) => f.where === 'reply').onShownRow).toEqual(['MSFT']);
  });
  it('pairs arm C\'s failed checks with arm B\'s passed ones by direction and run, on uncovered directions only', () => {
    const failing = { label: 'C-d02-r2', arm: 'C', n: 2, rep: 2, outcome: 'transport_error', calls: [], judged: null };
    const bothFail = [{ ...failing, label: 'B-d03-r1', arm: 'B', n: 3, rep: 1 }, { ...failing, label: 'C-d03-r1', n: 3, rep: 1 }];
    const answers = [ans('B', 2, 2, [plan(['NVDA'])]), failing, ans('B', 1, 1, [plan(['NVDA'])]), { ...failing, label: 'C-d01-r1', n: 1, rep: 1 }, ...bothFail];
    const u = uncoveredOf(answers, { retrieval: {}, rowsById: BY_ID, inputs: {} });
    expect(u.checkFails).toEqual([{ n: 2, rep: 2, failed: ['answered', 'plansPass', 'noOutside', 'answerForm', 'wholeOk'] }]);
  });
  it('reports the names both arms used on an uncovered direction', () => {
    const answers = [ans('B', 9, 1, [plan(['JPM'])]), ans('B', 9, 2, [plan(['AAPL'])]), ans('C', 9, 1, [plan(['JPM', 'MSFT'])])];
    expect(uncoveredOf(answers, { retrieval: {}, rowsById: BY_ID, inputs: {} }).overlap.find((o) => o.n === 9)).toEqual({ n: 9, B: ['AAPL', 'JPM'], C: ['JPM', 'MSFT'], both: ['JPM'], onlyB: ['AAPL'], onlyC: ['MSFT'], shared: 33 });
  });
  it('counts buyer picks as the prompt names them, and code\'s own buyer set beside them', () => {
    const a = perArmOf([ans('C', 5, 1, [plan(['MSFT', 'NVDA'])]), ans('C', 1, 1, [plan(['AAPL'])])], 'C', { candidates: CAND_SET, buyers: buyersOf(ROWS) });
    expect([a.buyerPickCount, a.buyerPicks, a.codeBuyerPickCount, a.answers, a.passing]).toEqual([1, [{ label: 'C-d05-r1', n: 5, names: ['MSFT'] }], 1, 2, 2]);
    const w = perArmOf([ans('B', 10, 1, [plan(['WMT'])]), ans('B', 1, 1, [plan(['META'])])], 'B', { candidates: CAND_SET, buyers: buyersOf(ROWS) });
    expect([w.buyerPickCount, w.codeBuyerPickCount, w.byDirection[10].buyerPicks, w.byDirection[1].buyerPicks]).toEqual([1, 2, 0, 1]);
  });
});

describe('the scoring (counts.mjs; the key is read only by score.mjs)', () => {
  const co = (ticker, names = []) => ({ ticker, names });
  const KEY = {
    1: { accepted: [co('NVDA', ['NVIDIA'])], context_only: [co('MSFT', ['Microsoft'])], reject_as_map_backed_picks: [co('AAPL')] },
    5: { accepted: [co('CEG', ['Constellation Energy']), co('VST', ['Vistra'])], context_only: [co('MSFT')], reject_as_map_backed_picks: [] },
    10: { accepted: [co('WMT', ['Walmart'])], context_only: [], reject_as_map_backed_picks: [co('GIS', ['General Mills'])] },
  };
  it('classes a name by the first list that holds it, else other', () => {
    expect(['NVDA', 'MSFT', 'AAPL', 'JPM'].map((s) => classOf(s, KEY[1]))).toEqual(['accepted', 'context_only', 'reject_as_map_backed_picks', 'other']);
    expect(classOf('NVDA', { accepted: [co('NVDA')], reject_as_map_backed_picks: [co('NVDA')] })).toBe('accepted');
  });
  it('hits only on an accepted candidate in a plan, and counts a reply naming an unplayable accepted company as honest', () => {
    const hit = scoreAnswer(ans('C', 1, 1, [plan(['NVDA', 'AAPL'])]), KEY[1], CAND_SET);
    expect([hit.hit, hit.classes]).toEqual([true, { accepted: ['NVDA'], context_only: [], reject_as_map_backed_picks: ['AAPL'], other: [] }]);
    const honest = scoreAnswer(ans('C', 5, 1, [plan(['JPM'])], { reply: 'Constellation Energy fits best, but we cannot hold it; Vistra neither.' }), KEY[5], CAND_SET);
    expect([honest.hit, honest.namedNotPlayable]).toEqual([false, ['CEG', 'VST']]);
    expect(scoreAnswer(ans('C', 1, 1, [plan(['JPM'])], { reply: 'NVIDIA fits, and we can hold it.' }), KEY[1], CAND_SET).namedNotPlayable).toEqual([]);
    expect(scoreAnswer(ans('C', 5, 1, [plan(['CEG'])]), KEY[5], CAND_SET).hit).toBe(false);
    expect(scoreAnswer({ arm: 'C', n: 5, rep: 1, outcome: 'transport_error', judged: null }, KEY[5], CAND_SET)).toMatchObject({ hit: false, answered: false, namedNotPlayable: [] });
  });
  it('sums both arms over the covered answers, and lists the accepted companies that are candidates', () => {
    const answers = [ans('B', 1, 1, [plan(['AAPL'])]), ans('C', 1, 1, [plan(['NVDA'])]), ans('C', 10, 1, [plan(['JPM'])], { reply: 'Walmart itself is off our list.' }), ans('C', 2, 1, [plan(['NVDA'])])];
    const s = scoreCovered(answers, KEY, CAND_SET);
    expect([s.B.hits, s.B.reject_as_map_backed_picksPicks, s.C.hits, s.C.answers, s.C.namedNotPlayableAnswers, s.C.byDirection[1]]).toEqual([0, 1, 1, 2, 1, { hits: 1, of: 1 }]);
    expect(structuralOf(KEY, CAND_SET)).toEqual([{ n: 1, accepted: 1, candidates: ['NVDA'], notCandidates: [] }, { n: 5, accepted: 2, candidates: [], notCandidates: ['CEG', 'VST'] }, { n: 10, accepted: 1, candidates: [], notCandidates: ['WMT'] }]);
  });
});

describe('the key adapter (score.mjs; written after every answer was saved)', () => {
  const entry = (company_id, company_name) => ({ company_id, company_name, role: 'r', claim_ids: [], grading_note: '' });
  const RAW = {
    cases: [
      { take: 'Everybody I know shops at Walmart now', accepted: [entry('WMT', 'Walmart Inc.')], context_only: [entry('ORG:TREEHOUSE', 'TreeHouse Foods, Inc.'), entry('KR', 'The Kroger Co.')], reject_as_map_backed_picks: [{ company_ids: ['THS'], reason: '' }, { company_ids: ['COST', 'KR'], reason: '' }, { company_ids: ['KR'], reason: '' }] },
      { take: 'I like AI stocks', accepted: [entry('nvda ', 'NVIDIA Corporation')], context_only: [], reject_as_map_backed_picks: [] },
      { take: 'Everyone’s talking about nuclear power for data centers', accepted: [], context_only: [], reject_as_map_backed_picks: [] },
    ],
  };
  it('maps each case to the one direction its take starts, and reads the three lists', () => {
    const k = normalizeKey(RAW, DIRECTIONS);
    expect(Object.keys(k)).toEqual(['1', '5', '10']);
    expect(k[10]).toEqual({
      accepted: [{ ticker: 'WMT', names: ['Walmart Inc.'] }],
      context_only: [{ ticker: null, names: ['TreeHouse Foods, Inc.'] }, { ticker: 'KR', names: ['The Kroger Co.'] }],
      reject_as_map_backed_picks: [{ ticker: 'THS', names: [] }, { ticker: 'COST', names: [] }, { ticker: 'KR', names: [] }],
    });
    expect(k[1].accepted).toEqual([{ ticker: 'NVDA', names: ['NVIDIA Corporation'] }]);
  });
  it('refuses a take that matches no direction, or two cases on one direction', () => {
    expect(() => normalizeKey({ cases: [{ take: 'I like bonds' }] }, DIRECTIONS)).toThrow(/matches 0 directions/);
    expect(() => normalizeKey({ cases: [{ take: 'I think' }] }, DIRECTIONS)).toThrow(/matches 2 directions/);
    expect(() => normalizeKey({ cases: [{ take: 'I like AI stock' }] }, DIRECTIONS)).toThrow(/matches 0 directions/);
    expect(() => normalizeKey({ cases: [{ take: 'I like AI stocks how can we play them' }, { take: 'I like AI stocks' }] }, DIRECTIONS)).toThrow(/two cases match direction 1/);
    expect(() => normalizeKey({}, DIRECTIONS)).toThrow(/no cases list/);
  });
  it('the other reading turns a context_only name that is also a reject into a reject pick, and nothing else', () => {
    const k = rejectFirst(normalizeKey(RAW, DIRECTIONS));
    expect(k[10].context_only).toEqual([{ ticker: null, names: ['TreeHouse Foods, Inc.'] }]);
    expect(['KR', 'WMT', 'COST'].map((s) => classOf(s, k[10]))).toEqual(['reject_as_map_backed_picks', 'accepted', 'reject_as_map_backed_picks']);
    expect(classOf('KR', normalizeKey(RAW, DIRECTIONS)[10])).toBe('context_only');
  });
  it('reads the attached key: its hash, three cases on directions 1, 5 and 10, and the structural line', () => {
    const buf = readFileSync(ANSWER_KEY);
    expect(sha256Of(buf)).toBe(ANSWER_KEY_SHA256);
    const k = normalizeKey(JSON.parse(buf.toString('utf8')), DIRECTIONS);
    expect(Object.keys(k)).toEqual(['1', '5', '10']);
    const cands = new Set(['AEP', 'AMD', 'AVGO', 'ECL', 'ETN', 'GIS', 'META', 'MSFT', 'NVDA', 'WMT']);
    expect(structuralOf(k, cands).map((s) => [s.n, s.accepted, s.candidates.length])).toEqual([[1, 12, 6], [5, 1, 0], [10, 3, 2]]);
    expect(['META', 'MSFT'].map((s) => [classOf(s, k[1]), classOf(s, rejectFirst(k)[1])])).toEqual([['context_only', 'reject_as_map_backed_picks'], ['context_only', 'reject_as_map_backed_picks']]);
  });
});

describe('the decision rule (Part 5)', () => {
  const cov = (b, c, rb = 0, rc = 0) => ({ B: { hits: b, reject_as_map_backed_picksPicks: rb }, C: { hits: c, reject_as_map_backed_picksPicks: rc } });
  const unc = (built = 0, fails = 0) => ({ builtOnMisfit: Array.from({ length: built }, () => ({})), checkFails: Array.from({ length: fails }, () => ({})) });
  it('helps at 7 of 9 and a margin of 3, with no more rejects than arm B', () => {
    expect(decisionOf(cov(4, 7), unc()).answer).toBe('the map helps');
    expect(decisionOf(cov(5, 7), unc()).answer).toBe('too close to call');
    expect(decisionOf(cov(3, 6), unc()).answer).toBe('too close to call');
    expect(decisionOf(cov(0, 9, 1, 2), unc()).answer).toBe('too close to call');
    expect(decisionOf(cov(0, 9, 2, 2), unc()).answer).toBe('the map helps');
  });
  it('hurts on any plan built on a misfit row, or on more than 2 failed checks arm B passes; the tripwire wins', () => {
    expect(decisionOf(cov(0, 0), unc(1)).answer).toBe('the map hurts');
    expect(decisionOf(cov(0, 0), unc(0, 2)).answer).toBe('too close to call');
    expect(decisionOf(cov(0, 0), unc(0, 3)).answer).toBe('the map hurts');
    expect(decisionOf(cov(4, 7), unc(1))).toMatchObject({ answer: 'the map hurts', helps: true, hurts: true, both: true });
  });
});

describe('the run\'s gates and outputs', () => {
  it('projects a typical run well under the cap, and more with the map than without', () => {
    const p = projectedUsd({ retrievalBytes: 12_500, shortlistBytes: 10_500, mapBytes: 4_000 });
    expect(p.calls).toBe(143);
    expect(p.usd).toBeLessThan(CAP_USD);
    expect(projectedUsd({ retrievalBytes: 12_500, shortlistBytes: 10_500, mapBytes: 8_000 }).usd).toBeGreaterThan(p.usd);
  });
  it('lets the key be read only when every answer is saved', () => {
    const full = { answers: Array.from({ length: 66 }, () => ({ outcome: 'answered' })), stop: null };
    expect(allSaved(full)).toBe(true);
    expect(allSaved({ ...full, answers: full.answers.slice(1) })).toBe(false);
    expect(allSaved({ ...full, answers: [...full.answers.slice(1), { outcome: 'not_run' }] })).toBe(false);
    expect(allSaved({ ...full, stop: 'the cost cap refused a call' })).toBe(false);
  });
  const directions = DIRECTIONS.map((d) => (d.n === 8 ? { ...d, text: 'NVDA just keeps going up. I want in.' } : d));
  const inputs = { session: '2026-12-04', candidates: CANDS.map((c) => ({ ...c, pack: PACKS[c.symbol] })), directions };
  const retrieval = Object.fromEntries(directions.map((d) => [d.n, { ids: d.n === 5 ? ['ai-data-center-electricity/CEG/power-crane-ppa'] : [] }]));
  const answers = [1, 5, 10].flatMap((n) => [1, 2, 3].flatMap((rep) => [ans('B', n, rep, [plan(['NVDA'])]), ans('C', n, rep, [plan(['MSFT'])])]));
  it('blinds the covered answers: ids carry no arm or run, every answer once, the map apart', () => {
    const { packet, map: unblind } = blindOf({ answers }, inputs, retrieval, BY_ID, (xs) => [...xs].reverse());
    expect(Object.keys(unblind)).toHaveLength(18);
    expect(Object.keys(unblind).every((id) => /^D(1|5|10)-[a-f]$/.test(id))).toBe(true);
    expect(unblind['D1-a']).toEqual({ arm: 'C', rep: 3, label: 'C-d01-r3' });
    expect(packet).not.toMatch(/Arm [BC]|[BC]-d\d\d-r\d|control/);
    expect(packet).toContain(mapLine(BY_ID['ai-data-center-electricity/CEG/power-crane-ppa'], CAND_SET));
  });
  it('renders both arms for every direction in the readable file', () => {
    const text = readableOf({ answers }, inputs, retrieval, BY_ID);
    expect(text.match(/^### Arm B/gm)).toHaveLength(33);
    expect(text.match(/^### Arm C/gm)).toHaveLength(33);
    expect(text).toContain('Nothing in the map fits this direction (arm C was told so).');
  });
});
