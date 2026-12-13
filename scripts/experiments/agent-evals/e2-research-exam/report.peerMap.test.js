// scripts/experiments/agent-evals/e2-research-exam/report.peerMap.test.js
//
// The peer map, first version (beta task 1.4): a form's peers as the exam's reader sees them. A peer the map added has
// no line of the model's (`why`); the reader sees the map's own link sentence, and the model's own line when this
// session's research found it too (`research.why`), which the stale-year scan reads as every other line of the model's.
// A peer from this session's research reads exactly as before.

import { describe, it, expect } from 'vitest';
import { formLinesOf } from './report.mjs';
import { formTextsOf } from './formCounts.mjs';

const formWith = (items) => ({ fields: { peers: { state: 'filled', reason: null, items } } });
const RESEARCH = { symbol: 'ETN', name: 'Eaton Corporation PLC', relation: 'supplier', why: 'Eaton sells the switchgear.', findingId: 'f-2' };
const MAP = {
  symbol: 'MSFT', name: 'Microsoft Corporation', relation: 'customer', from: 'map', linkId: 'ai-data-center-electricity/CEG/power-crane-ppa',
  link: 'Constellation signed a 20-year power purchase agreement with Microsoft.', quote: 'q', url: 'https://example.com', publishedDate: '2024-09-20',
};
const peersLine = (form) => formLinesOf(form).find((l) => l.startsWith('- Peers: '));

describe('a peer map peer in the exam report', () => {
  it('reads the map\'s link sentence, never an empty line', () => {
    expect(peersLine(formWith([MAP, { ...RESEARCH, from: 'research' }]))).toBe(
      '- Peers: MSFT (Microsoft Corporation): from the peer map: Constellation signed a 20-year power purchase agreement with Microsoft.; ETN (Eaton Corporation PLC): Eaton sells the switchgear.',
    );
  });
  it('a map peer this session\'s research found too: the map\'s sentence, then the model\'s own line', () => {
    const both = { ...MAP, research: { relation: 'customer', why: 'Microsoft buys power from Constellation.', findingId: 'f-3' } };
    expect(peersLine(formWith([both]))).toBe(
      '- Peers: MSFT (Microsoft Corporation): from the peer map: Constellation signed a 20-year power purchase agreement with Microsoft. Also from this session\'s research: Microsoft buys power from Constellation.',
    );
  });
  it('a research peer reads as before, with or without its mark', () => {
    expect(peersLine(formWith([RESEARCH]))).toBe('- Peers: ETN (Eaton Corporation PLC): Eaton sells the switchgear.');
    expect(peersLine(formWith([{ ...RESEARCH, from: 'research' }]))).toBe(peersLine(formWith([RESEARCH])));
  });
});

describe('the stale-year scan reads every line of the model\'s on the peers', () => {
  it('a research peer\'s line, and the model\'s own line on a map peer it found too; never the map\'s sentence, nor nothing', () => {
    const both = { ...MAP, research: { relation: 'customer', why: 'Microsoft signed in 2023.', findingId: 'f-3' } };
    expect(formTextsOf(formWith([MAP, both, { ...RESEARCH, from: 'research' }]))).toEqual(['Microsoft signed in 2023.', 'Eaton sells the switchgear.']);
    expect(formTextsOf(formWith([RESEARCH]))).toEqual(['Eaton sells the switchgear.']);
  });
});

describe('a customer link\'s sentence, written by code (beta task 1.7)', () => {
  const KB = {
    symbol: 'WMT', name: 'Walmart Inc.', relation: 'supplier', from: 'map', source: 'kb-major-customers', linkId: 'PG/major_customer/walmart-inc/FY2026', otherLinkIds: [],
    link: 'Procter & Gamble Company got about 16% of its total revenue from Walmart Inc. in fiscal year 2026.',
    figure: { value: 16, unit: 'percent_of_revenue', qualifier: 'approximately', base: 'total_revenue', period: 'fiscal year 2026', asWritten: '16%' },
    quote: 'q', url: 'https://www.sec.gov/example', publishedDate: '2026-08-04', research: null,
  };
  it('the report reads it as the map\'s sentence', () => {
    expect(peersLine(formWith([KB]))).toBe(`- Peers: WMT (Walmart Inc.): from the peer map: ${KB.link}`);
  });
  it('a map peer is labelled with the name its sentence uses, the form\'s, never the directory\'s (review KB-7)', () => {
    const stored = { ...KB, name: 'Walmart (as the store names it)', link: 'Procter & Gamble Company got about 16% of its total revenue from Walmart (as the store names it) in fiscal year 2026.' };
    expect(peersLine(formWith([stored]))).toBe(`- Peers: WMT (Walmart (as the store names it)): from the peer map: ${stored.link}`);
    // a research peer keeps the directory's label, as before
    expect(peersLine(formWith([{ ...RESEARCH, name: 'Eaton (as the store names it)' }]))).toBe('- Peers: ETN (Eaton Corporation PLC): Eaton sells the switchgear.');
  });
  it('the stale-year scan never reads it, though it names a year; it reads every line of the model\'s beside it', () => {
    expect(/\b2026\b/.test(KB.link)).toBe(true);
    expect(formTextsOf(formWith([KB]))).toEqual([]);
    const both = { ...KB, research: { relation: 'supplier', why: 'Walmart sold more of its goods in 2024.', findingId: 'f-4' } };
    expect(formTextsOf(formWith([both, { ...RESEARCH, from: 'research' }]))).toEqual(['Walmart sold more of its goods in 2024.', 'Eaton sells the switchgear.']);
  });
});
