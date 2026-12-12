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
