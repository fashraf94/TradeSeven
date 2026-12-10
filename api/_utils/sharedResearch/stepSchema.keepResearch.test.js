// api/_utils/sharedResearch/stepSchema.keepResearch.test.js
//
// Beta task 1.1 (Work an Idea keeps good research) — THE STEP VALIDATOR'S SMALLER PENALTIES. Every honesty rule still
// decides what is wrong; only the cost moves:
//   - A1: a stray capital word costs the finding, company entry, claim, next action, summary or reply sentence it sits
//     in — never the step. A dropped finding's citations fall away; the builder maps refs through the returned tempIds.
//   - A2: three narrow excuses — (a) a word of a game company's name, (b) the approved word list, (d) a capital word of a
//     company name given with no resolved symbol (this answer's, or the record's own lead, ruling Q-4) — and the guard: a
//     symbol on the game list or in the directory is never excused.
//   - C1: a year, a month and year, or a day-first date a Source-backed finding is dated in is not a number; a quantity
//     never is a year (ruling Q-8: the count words).
//   - C2 and change 2: an unsupported number costs its sentence, removed whole by the removal units.
// Each row fails under the fault it names. The default scan (strayTickersOf with one argument) does not move.
//
// DEPENDENCY-SURFACE GUARD (BUILD_RULES §4): the real, unmocked import of stepSchema.js is the runtime guard. Never mock it.

import { describe, it, expect } from 'vitest';
import {
  validateStepTurn, strayTickersOf, strayNumberOf, removalUnitsOf, sentencesOf, excusingUniverseOf, nameCapitalWordsOf,
  NO_NEXT_STEP_FACT,
} from './stepSchema.js';
import { gameUniverse } from './companies.js';
import { GAME_COMPANY_NAMES } from './gameCompanyNames.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { dataCenterRecord, baseRecord, fid, DC_QUESTION } from './__fixtures__/records.js';

const PARTNER = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
const READ = '2026-11-12T15:00:00.000Z';
const NOW = '2026-11-12T15:00:05.000Z';
const ITEMS = [
  { index: 0, url: 'https://news.example.com/eaton-orders', title: 'Eaton books data-center orders', host: 'news.example.com', publishedDate: '2026-11-06T00:00:00.000Z' },
  { index: 1, url: 'https://news.example.com/memory', title: 'Memory prices climb', host: 'news.example.com', publishedDate: '2026-11-07T00:00:00.000Z' },
];
let n = 0;
const mint = () => `f_20000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const NAMES = { ETN: 'Eaton Corporation plc', GEV: 'GE Vernova Inc.' };
const ctx = (over = {}) => ({ record: dataCenterRecord('refresh'), items: ITEMS, readAt: READ, partnerExchangeId: PARTNER, partnerAt: NOW, nowIso: NOW, mintFindingId: mint, names: NAMES, ...over });
const finding = (over = {}) => ({
  tempId: 't1', kind: 'relationship', fact: 'Eaton sells switchgear to data-center builders.', symbolCandidate: 'ETN', companyName: 'Eaton',
  support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null, ...over,
});
const coverage = (tempId, fact, over = {}) => finding({ tempId, kind: 'coverage', fact, symbolCandidate: null, companyName: null, ...over });
const eaton = (over = {}) => ({ companyName: 'Eaton', symbolCandidate: 'ETN', role: 'Supplier', relationshipRef: 't1', openRef: null, claim: null, ...over });
const turn = (over = {}) => ({
  reply: 'Eaton sells switchgear to data-center builders.', findings: [finding()], summary: null,
  lines: { support: 't1', complication: null, missing: null }, nextAction: { label: 'Check how much of Eaton\'s sales go to data centers', purpose: 'The size is the weakest link.' },
  companies: [eaton()], ...over,
});
/** Every text the step would store or show: the findings it writes, the summary, the reply and the notes. */
const shown = (out) => JSON.stringify([out.findings, out.summary, out.reply, out.notes]);
const PRIOR_NEXT = { findingId: fid('na'), kind: 'next_action', symbol: null, fact: 'Find the source.', source: { recordKind: 'kb', recordId: 'baseline@v0', label: 'Baseline method v0' }, at: READ, asOf: null, status: 'unverified', statusReason: 'proposed', pin: null, supersedes: null };

// TSM is a real ticker the game list does not hold (a directory symbol): the session must still catch it.
const TSM_FACT = 'TSM makes the chips these buyers install.';

describe('A1 — a stray word costs only where it sits (honesty holds)', () => {
  it('a real ticker the session does not hold, in a fact: that finding is dropped, the step passes, the ticker is in no stored text and no reply', () => {
    const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', TSM_FACT, { support: { kind: 'retrieval', index: 1, from: [], reason: null } })] }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('dropped:finding:t2:stray_ticker');
    expect(out.findings.filter((f) => f.kind !== 'next_action')).toHaveLength(1);
    expect(shown(out)).not.toContain('TSM');
    expect(out.droppedTempIds).toEqual(['t2']);
    expect(Object.keys(out.tempIds)).toEqual(['t1']);
  });
  it('in a finding\'s company name: that finding is dropped', () => {
    const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', 'A foundry makes the chips.', { companyName: 'TSM' })] }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('dropped:finding:t2:stray_ticker');
    expect(shown(out)).not.toContain('TSM');
  });
  it('the same ticker in the reply: that sentence is gone, the rest stands; alone, the plain line stands in', () => {
    const two = validateStepTurn(turn({ reply: `Eaton sells switchgear to data-center builders. ${TSM_FACT}` }), ctx());
    expect(two.reply).toBe('Eaton sells switchgear to data-center builders.');
    expect(two.notes).toContain('reply_sentence_removed:stray_ticker');
    const one = validateStepTurn(turn({ reply: TSM_FACT }), ctx());
    expect(one.notes).toContain('reply_replaced:stray_ticker');
    expect(one.reply).toMatch(/^This step added \d+ findings?\./);
    expect(shown(one)).not.toContain('TSM');
  });
  it('a company entry whose name carries one is not read: no role, no claim, no failure', () => {
    const claim = { effect: 'Its orders rise.', relationship: 'It supplies the builders.', evidence: 'A report says so.', uncertainty: 'Size unknown.' };
    const out = validateStepTurn(turn({ companies: [eaton(), { companyName: 'TSM Holdings', symbolCandidate: null, role: 'Supplier', relationshipRef: 't1', openRef: null, claim }] }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('dropped:company:1:stray_ticker');
    expect(shown(out)).not.toContain('TSM');
  });
  it('a claim with one is not written (claim_withheld), the step\'s findings land', () => {
    const claim = { effect: 'Orders rise.', relationship: 'Eaton supplies the builders.', evidence: 'TSM says demand is strong.', uncertainty: 'Size unknown.' };
    const out = validateStepTurn(turn({ companies: [eaton({ claim })] }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('claim_withheld:ETN:stray_ticker');
    expect(out.findings.some((f) => f.kind === 'idea')).toBe(false);
    expect(shown(out)).not.toContain('TSM');
  });
  it('a next action with one is not written; with a next action standing before, the no-next-step marker replaces it (reading 1)', () => {
    const next = { label: 'Check TSM orders', purpose: 'The size is the weakest link.' };
    const none = validateStepTurn(turn({ nextAction: next }), ctx());
    expect(none.notes).toContain('next_action_withheld:stray_ticker');
    expect(none.findings.some((f) => f.kind === 'next_action')).toBe(false);
    const record = { ...baseRecord({ question: DC_QUESTION }), findings: [PRIOR_NEXT] };
    const marked = validateStepTurn(turn({ nextAction: next }), ctx({ record }));
    expect(marked.findings.at(-1)).toMatchObject({ kind: 'next_action', fact: NO_NEXT_STEP_FACT, statusReason: 'no_next_step', supersedes: fid('na') });
    expect(shown(marked)).not.toContain('TSM');
  });
  it('a summary with one is withheld; one whose every source fell away is withheld too (reading 2), never a failed step', () => {
    const stray = validateStepTurn(turn({ summary: { text: 'Eaton and TSM both sell into the build-out.', basedOn: ['t1'] } }), ctx());
    expect(stray).toMatchObject({ ok: true, summary: null });
    expect(stray.notes).toContain('summary_withheld:stray_ticker');
    const fell = validateStepTurn(turn({ findings: [finding(), coverage('t2', TSM_FACT)], summary: { text: 'A foundry makes the chips.', basedOn: ['t2'] } }), ctx());
    expect(fell).toMatchObject({ ok: true, summary: null });
    expect(fell.notes).toContain('summary_withheld:no_source');
    // unchanged: a summary that names no source at all still fails
    expect(validateStepTurn(turn({ summary: { text: 'Eaton sells switchgear.', basedOn: [] } }), ctx())).toMatchObject({ ok: false, rule: 'invalid_based_on' });
  });
  it('a forbidden pattern still fails the step, wherever it is (unchanged)', () => {
    expect(validateStepTurn(turn({ findings: [finding(), coverage('t2', 'TSM is guaranteed to win.')] }), ctx())).toMatchObject({ ok: false, rule: 'forbidden' });
    expect(validateStepTurn(turn({ reply: 'Eaton will do well, guaranteed.' }), ctx())).toMatchObject({ ok: false, rule: 'forbidden' });
  });
});

describe('A1 — a dropped finding\'s citations fall away (research is kept)', () => {
  // t1 is dropped; t2 and t3 are kept. Before, refs were mapped by position, so t2 would have read t1's id.
  const answer = (over = {}) => turn({
    findings: [
      coverage('t1', TSM_FACT),
      finding({ tempId: 't2' }),
      coverage('t3', 'Builders may order more gear.', { kind: 'inference', support: { kind: 'inference', from: ['t1', 't2'], reason: null } }),
    ],
    companies: [eaton({ relationshipRef: 't2' }), { companyName: 'Vertiv', symbolCandidate: null, role: 'Supplier', relationshipRef: 't1', openRef: null, claim: null }],
    lines: { support: 't1', complication: 't2', missing: null },
    summary: { text: 'Eaton sells switchgear to data-center builders.', basedOn: ['t1', 't2'] },
    ...over,
  });
  it('the inference survives without the citation; the company reads it as none; the line and the summary keep what remains', () => {
    const out = validateStepTurn(answer(), ctx());
    expect(out.ok).toBe(true);
    const [t2, t3] = out.findings;
    expect(t2).toMatchObject({ kind: 'relationship', symbol: 'ETN', status: 'verified' });
    expect(t3).toMatchObject({ kind: 'inference', status: 'unverified' });
    expect(out.lines).toEqual({ support: null, complication: t2.findingId, missing: null });
    expect(out.summary.basedOn).toEqual([t2.findingId]);
  });
  it('the tempId map is right for the findings after the gap: t2 and t3 map to their own built findings', () => {
    const out = validateStepTurn(answer(), ctx());
    expect(out.tempIds).toEqual({ t2: out.findings[0].findingId, t3: out.findings[1].findingId });
    expect(out.droppedTempIds).toEqual(['t1']);
  });
  it('a claim on a company whose relationship ref fell away is not supported (never a failure)', () => {
    const claim = { effect: 'Orders rise.', relationship: 'Vertiv supplies cooling.', evidence: 'A report says so.', uncertainty: 'Size unknown.' };
    const out = validateStepTurn(answer({ companies: [{ companyName: 'Vertiv', symbolCandidate: null, role: 'Supplier', relationshipRef: 't1', openRef: null, claim }] }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('claim_unsupported:Vertiv');
  });
  it('every finding dropped and nothing else landed: the step ran, and says so with the plain line', () => {
    const out = validateStepTurn(turn({ findings: [coverage('t1', TSM_FACT)], companies: [], lines: { support: null, complication: null, missing: null }, nextAction: null, reply: 'Nothing else held up.' }), ctx());
    expect(out.ok).toBe(true);
    expect(out.notes).toContain('reply_replaced:all_findings_dropped');
    expect(out.reply).toBe('This step added 0 findings. The answer was not updated.');
    expect(out.replyKept).toBe('Nothing else held up.');
  });
  it('every finding dropped but a summary landed on the record\'s own findings: the reply stands', () => {
    const out = validateStepTurn(turn({
      findings: [coverage('t1', TSM_FACT)], companies: [], lines: { support: null, complication: null, missing: null }, nextAction: null,
      reply: 'The earlier lead-time report still holds.', summary: { text: 'Lead times stretched past a year in 2026.', basedOn: [fid('d1')] },
    }), ctx());
    expect(out.notes).not.toContain('reply_replaced:all_findings_dropped');
    expect(out.reply).toBe('The earlier lead-time report still holds.');
  });
});

describe('A2 — three narrow excuses (research is kept)', () => {
  it('(a) a word of a game company\'s own name: "KLA" of KLA Corporation (symbol KLAC)', () => {
    const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', 'Lam Research, KLA and Applied Materials make chip-making tools.')] }), ctx());
    expect(out.notes.filter((x) => x.includes('stray_ticker'))).toEqual([]);
    expect(out.findings.some((f) => f.fact.includes('KLA'))).toBe(true);
  });
  it('(b) a word of the approved list: CNBC, DRAM — the default scan still reads each as stray (it does not move)', () => {
    const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', 'A CNBC report says DRAM prices doubled.')] }), ctx());
    expect(out.notes.filter((x) => x.includes('stray_ticker'))).toEqual([]);
    expect(strayTickersOf('A CNBC report says DRAM prices doubled.')).toEqual(['CNBC', 'DRAM']);
  });
  it('(d) a capital word of a company name this answer gives with no resolved symbol: "SK" of "SK Hynix", in its facts and its reply', () => {
    const out = validateStepTurn(turn({
      findings: [finding(), coverage('t2', 'SK Hynix raised memory prices.', { companyName: 'SK Hynix', support: { kind: 'retrieval', index: 1, from: [], reason: null } })],
      reply: 'Eaton sells switchgear to data-center builders. SK Hynix raised memory prices.',
    }), ctx());
    expect(out.notes.filter((x) => x.includes('stray_ticker'))).toEqual([]);
    expect(out.reply).toContain('SK Hynix');
    // with no such name in the answer, the same fact is still caught
    const bare = validateStepTurn(turn({ findings: [finding(), coverage('t2', 'SK Hynix raised memory prices.')] }), ctx());
    expect(bare.notes).toContain('dropped:finding:t2:stray_ticker');
  });
  it('(d) needs another word that is not ticker-shaped: "SKX" or "SK AB" alone excuses nothing', () => {
    expect(nameCapitalWordsOf('SK Hynix')).toEqual(['SK']);
    expect(nameCapitalWordsOf('MTU Aero Engines')).toEqual(['MTU']);
    expect(nameCapitalWordsOf('SKX')).toEqual([]);
    expect(nameCapitalWordsOf('SK AB')).toEqual([]);
  });
  it('(d) reads facts, company names and the reply only: a claim, next action or summary is read by (a) and (b) alone', () => {
    const out = validateStepTurn(turn({
      findings: [finding(), coverage('t2', 'SK Hynix raised memory prices.', { companyName: 'SK Hynix' })],
      nextAction: { label: 'Check SK Hynix contracts', purpose: 'The size is the weakest link.' },
    }), ctx());
    expect(out.notes).toContain('next_action_withheld:stray_ticker');
  });
  it('ruling Q-4: an unresolved company name the record already holds from an earlier step excuses its capital word', () => {
    const lead = { findingId: fid('sk'), kind: 'relationship', symbol: null, fact: 'Supplier · SK Hynix: sells high-bandwidth memory to accelerator makers.', source: { recordKind: 'exchange', recordId: PARTNER, label: 'Not yet checked' }, at: READ, asOf: null, status: 'unavailable', statusReason: 'not_checked', pin: null, supersedes: null };
    const record = { ...dataCenterRecord('refresh'), findings: [...dataCenterRecord('refresh').findings, lead] };
    const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', 'SK Hynix raised memory prices.')] }), ctx({ record }));
    expect(out.notes.filter((x) => x.includes('stray_ticker'))).toEqual([]);
    expect(out.findings.some((f) => f.fact === 'SK Hynix raised memory prices.')).toBe(true);
  });
});

describe('A2 — the guard: a symbol on the game list or in the directory is never excused (honesty holds)', () => {
  it('(d): a directory symbol inside a company name stays caught — "Patterson-UTI Energy", "CMC Markets", "TSM Holdings Group"', () => {
    for (const [name, word] of [['Patterson-UTI Energy', 'UTI'], ['CMC Markets', 'CMC'], ['TSM Holdings Group', 'TSM']]) {
      expect(RESEARCH_SESSION_UNIVERSE.has(word)).toBe(true);
      expect(nameCapitalWordsOf(name)).toContain(word); // rule (d) reads it…
      expect(strayTickersOf(`${name} sells to producers.`, excusingUniverseOf(gameUniverse, { names: [name] }))).toEqual([word]); // …the guard keeps it
      const out = validateStepTurn(turn({ findings: [finding(), coverage('t2', `${name} sells to producers.`, { companyName: name })] }), ctx());
      expect(out.notes).toContain('dropped:finding:t2:stray_ticker');
    }
  });
  it('(a): on a session that does not hold it, a symbol written in a game company\'s name stays caught ("GE" of GE Vernova LLC)', () => {
    const narrow = Object.freeze({ has: (s) => s === 'ETN' });
    const symbolWords = [...new Set(Object.values(GAME_COMPANY_NAMES).flatMap((nm) => String(nm).match(/\b[A-Z]{2,5}(?:[.-][A-Z])?\b/g) || []))]
      .filter((w) => gameUniverse.has(w) || RESEARCH_SESSION_UNIVERSE.has(w));
    expect(symbolWords).toContain('GE');
    expect(symbolWords.filter((w) => strayTickersOf(`${w} said so.`, excusingUniverseOf(narrow)).length === 0)).toEqual([]);
    expect(strayTickersOf('KLA said so.', excusingUniverseOf(narrow))).toEqual([]); // the rule itself still excuses a non-symbol
  });
  it('(b): the approved list holds no symbol — excusedWords.test.js refuses one; the excuse never reaches past the session\'s own universe', () => {
    const own = Object.freeze({ has: () => false, allowsWord: (w) => w === 'NVDA' });
    expect(strayTickersOf('NVDA said so.', excusingUniverseOf(own))).toEqual([]); // the session's own allowsWord still answers first
    expect(strayTickersOf('ASIC said so.', excusingUniverseOf(gameUniverse))).toEqual(['ASIC']); // a directory symbol is not on the list
  });
});

describe('C1 — a date a Source-backed finding is dated in is not a number', () => {
  const dated = (fact, at) => ({ findingId: fid(`x${at}`), kind: 'coverage', symbol: null, fact, status: 'verified', at, asOf: at, source: { recordKind: 'retrieval', recordId: 'https://n.example/x', label: 'n.example · x', url: 'https://n.example/x' } });
  const JAN_2023 = dated('Microsoft announced a multiyear investment in OpenAI.', '2023-01-23T00:00:00.000Z');
  const JAN_3_2025 = dated('Microsoft said it would spend on data centers.', '2025-01-03T00:00:00.000Z');
  it.each([
    ['in 2023', 'It was announced in 2023, so it is not new.', [JAN_2023]],
    ['a month and a year', 'Dated January 2023, it is not new.', [JAN_2023]],
    ['a day-first date', "Microsoft's blog post of 3 January 2025 says so.", [JAN_3_2025]],
    ['a day-first date with its month shortened', 'Its post of 3 Jan. 2025 says so.', [JAN_3_2025]],
    ['a year joined by a hyphen', 'Spending held from mid-2023 on.', [JAN_2023]],
  ])('%s, with a finding dated then: excused', (_t, text, held) => {
    expect(strayNumberOf(text, held)).toBeUndefined();
  });
  it.each([
    ['"in 2023" with no finding dated in 2023', 'It was announced in 2023.', [JAN_3_2025], '2023'],
    ['a month the finding is not dated in', 'Dated February 2023, it is not new.', [JAN_2023], '2023'],
    ['a day the finding is not dated on', "Microsoft's blog post of 4 January 2025 says so.", [JAN_3_2025], '4'],
    ['a US-order date not held, its year never read alone', 'It closed on November 5, 2025.', [JAN_3_2025], '5'],
    ['an ISO date not held', 'Reported 2025-11-09.', [JAN_3_2025], '2025'],
    ['a fiscal span', 'Guidance covers 2025-26.', [JAN_3_2025], '2025'],
  ])('%s: still an unsupported number', (_t, text, held, first) => {
    expect(strayNumberOf(text, held)).toBe(first);
  });
  // A quantity is never a year (ruling Q-8: when in doubt, a quantity). The year is held ONLY as the finding's date (its
  // `at`): moving "2024 stores" into the fact itself would hold the number — the control below.
  const JULY_2024 = dated('Costco raised its membership fee.', '2024-07-01T00:00:00.000Z');
  it.each([
    ['2024 deliveries', 'Tesla made 2024 deliveries.'], ['2024 units', 'It shipped 2024 units.'], ['2024 stores', 'It runs 2024 stores.'],
    ['a thousands mark', 'It shipped 2,024 units.'], ['a currency sign', 'It earned $2024 million.'], ['a percent', 'Margins rose 2024%.'],
    ['a letter glued on', 'Revenue was 2024m.'], ['a decimal', 'The index read 2024.5 points.'],
  ])('a quantity that equals a held year — %s: still an unsupported number', (_t, text) => {
    expect(strayNumberOf(text, [JULY_2024])).toBe(text === 'The index read 2024.5 points.' ? '2024.5' : '2024');
  });
  it('the control: the same quantity stated in the finding\'s own fact is held as a number', () => {
    expect(strayNumberOf('It runs 2024 stores.', [dated('Costco runs 2024 stores.', '2024-07-01T00:00:00.000Z')])).toBeUndefined();
  });
  it('a reply: "2024 deliveries" loses its sentence; "in July 2024" stands (B1 reads the record as this turn leaves it)', () => {
    const record = { ...baseRecord({ question: DC_QUESTION }), findings: [JULY_2024] };
    const out = validateStepTurn(turn({ reply: 'Eaton sells switchgear to data-center builders. Costco raised its fee in July 2024. It made 2024 deliveries.' }), ctx({ record }));
    expect(out.reply).toBe('Eaton sells switchgear to data-center builders. Costco raised its fee in July 2024.');
    expect(out.notes).toContain('reply_sentence_removed:unsupported_number:2024');
  });
});

describe('C2 — an unsupported number costs its sentence (honesty holds)', () => {
  it('a made-up number in a reply: its sentence is gone and no figure of it is shown', () => {
    const out = validateStepTurn(turn({ reply: 'Eaton sells switchgear to data-center builders. Its data-center orders rose 47% last quarter.' }), ctx());
    expect(out.reply).toBe('Eaton sells switchgear to data-center builders.');
    expect(out.notes).toContain('reply_sentence_removed:unsupported_number:47');
    expect(out.reply).not.toContain('47');
  });
  it('alone, the reply is replaced by the plain line, as before', () => {
    const out = validateStepTurn(turn({ reply: 'Its data-center orders rose 47% last quarter.' }), ctx());
    expect(out.notes).toContain('reply_replaced:unsupported_number:47');
    expect(out.notes.some((x) => x.startsWith('reply_sentence_removed:'))).toBe(false);
    expect(out.reply).not.toContain('47');
  });
});

describe('change 2 — a removal takes whole units, never a fragment', () => {
  it('a piece ending in an abbreviation, or followed by one starting in lower case, joins the next', () => {
    for (const abbr of ['Inc.', 'Corp.', 'Co.', 'Ltd.', 'Bros.', 'U.S.', 'U.K.', 'No.', 'vs.', 'Dr.', 'Mr.', 'Ms.', 'St.', 'Jr.', 'Jan.', 'Sept.', 'J.']) {
      expect(removalUnitsOf(`It sold to Acme ${abbr} Then it grew.`)).toEqual([`It sold to Acme ${abbr} Then it grew.`]);
    }
    expect(removalUnitsOf('Sales rose. and then fell.')).toEqual(['Sales rose. and then fell.']);
    expect(removalUnitsOf('Sales rose. Then they fell.')).toEqual(['Sales rose.', 'Then they fell.']);
  });
  it('planted: "…rose 12% in the U.S. and fell abroad." — the tail goes with the head; sentencesOf itself still splits it', () => {
    const said = 'Sales rose 12% in the U.S. and fell abroad.';
    expect(sentencesOf(said)).toEqual(['Sales rose 12% in the U.S.', 'and fell abroad.']); // unchanged (change 2: do not change sentencesOf)
    const out = validateStepTurn(turn({ reply: `Eaton sells switchgear to data-center builders. ${said}` }), ctx());
    expect(out.reply).toBe('Eaton sells switchgear to data-center builders.');
    expect(out.notes).toEqual(expect.arrayContaining(['reply_sentence_removed:unsupported_number:12']));
  });
  it('planted: "…rose 12% in the U.S. Canada was flat." — after an abbreviation the next piece goes too (when unsure, it goes)', () => {
    const out = validateStepTurn(turn({ reply: 'Eaton sells switchgear to data-center builders. Sales rose 12% in the U.S. Canada was flat.' }), ctx());
    expect(out.reply).toBe('Eaton sells switchgear to data-center builders.');
  });
});
