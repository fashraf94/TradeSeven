// src/components/CommandCenter/hub/followedIdea.test.js
//
// Monitoring in tabs — a followed plan's idea and its short name (followedIdea.js). The short name is the guide's own rule, written out a second
// time because the guide's files may not be read while the guide is off: the two are held equal here, where they may.

import { describe, expect, it } from 'vitest';
import { companyOf, ideaOf, quotedEnd, stockOf } from './followedIdea';
import * as GUIDE from './guideModel';

const NAMES = [
  'Quanta Services, Inc.', 'Cisco Systems Inc', 'Eaton Corporation plc', 'The Home Depot, Inc.', 'Berkshire Hathaway Inc. Class B', 'Alphabet Inc Class A', 'Taiwan Semiconductor Manufacturing Company Ltd ADR',
  'Novo Nordisk A/S ADR', 'Eli Lilly and Company', 'JPMorgan Chase & Co.', 'ASML Holding N.V. New York Registry Shares', 'Toyota Motor Corporation', 'Nestle SA', 'Banco Santander S.A.', 'Southern Company', 'The Southern Co.',
  'News Corp B', 'News Corporation Class A', 'People Incorporated', 'Pool Corporation', 'TMC the metals company Inc', 'Match Group Inc', 'Simon Property Group Inc', 'On Holding Ltd', 'Amazon.com, Inc.', '& Co.', 'MasTec Inc', 'GE Vernova Inc.',
];

describe('what a stock is called', () => {
  it.each(NAMES)('%s: is called what the guide calls it', (name) => {
    const of = { name, symbol: 'SYM' };
    expect([stockOf(of), companyOf(of)]).toEqual([GUIDE.stockOf(of), GUIDE.companyOf(of)]);
  });
  it('the names of the examples, as a player says them; without a name, the symbol', () => {
    expect(['Quanta Services, Inc.', 'Cisco Systems Inc', 'The Home Depot, Inc.', 'MasTec Inc'].map((name) => stockOf({ name, symbol: 'S' }))).toEqual(['Quanta Services', 'Cisco Systems', 'Home Depot', 'MasTec']);
    expect([stockOf({ name: null, symbol: 'PWR' }), companyOf({ name: null, symbol: 'PWR' })]).toEqual(['PWR', 'PWR']);
  });
});

describe('the idea', () => {
  it('the heading is the plan\'s stored line and the words are the player\'s own; an empty one is none', () => {
    expect(ideaOf({ idea: 'It builds power lines.', direction: 'Data centers run short of power.' })).toEqual({ heading: 'It builds power lines.', words: 'Data centers run short of power.' });
    expect(ideaOf({ idea: '', direction: null })).toEqual({ heading: null, words: null });
  });
  it('the player\'s words end a sentence in quotes, and it never ends twice', () => {
    expect(['Data centers run short of power.', ' Do they? ', 'It grows!', 'Lines are short…', 'Lines are short'].map(quotedEnd)).toEqual(['"Data centers run short of power."', '"Do they?"', '"It grows!"', '"Lines are short…"', '"Lines are short".']);
  });
});
