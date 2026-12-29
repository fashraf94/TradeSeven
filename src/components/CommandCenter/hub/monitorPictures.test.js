// src/components/CommandCenter/hub/monitorPictures.test.js
//
// Monitoring in tabs — WHICH PICTURES A PLAN'S IDEA HAS (monitorPictures.js), by the approved list's rules: the company's own, what the words call, and
// what stands there when they call nothing. Every sentence and every expected picture is typed here.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import { IDEA_PICTURES } from '../../../data/ideaPictures';
import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { PLANS_HUB_COPY as PLANS } from './hubCopy';
import { partsOf } from './monitorModel';
import { pictureOfStock, picturesCalledBy, picturesOf, wordsThatCall } from './monitorPictures';
import { openingKeyOf, stockOf } from './planBoardModel';

const { worlds: W } = await readWorlds(service, net);
const [PREMISE, LINK] = [{ id: 'premise' }, { id: 'link' }];
const ids = (pictures) => pictures.map((one) => one.id);
/** A made-up plan: what its row says, and what its company does. */
const plan = ({ parts = [PREMISE, LINK], symbol = 'NRTL', industry = 'Construction & Engineering', ...row }) => picturesOf({
  row: { direction: null, idea: null, cameFrom: null, ...row }, panel: { symbol, companyInfo: { name: 'Northline Grid Inc', industry, list: 'game' } }, parts, stock: 'Northline Grid',
});

describe('the company\'s picture', () => {
  it.each([
    ['its industry, as the game\'s list names it', 'PWR', 'Construction & Engineering', 'building-crews'],
    ['its industry, as the wider list names it', 'NRTL', 'Engineering & Construction', 'building-crews'],
    ['an industry whose name holds commas', 'NRTL', 'Furnishings, Fixtures & Appliances', 'home-building-and-improvement'],
    ['its own line, where the industry is too broad', 'V', 'Financial Services', 'card-payments'],
    ['the same industry, another stock', 'BRK-B', 'Financial Services', 'insurance'],
    ['the same industry, no line of its own', 'JPM', 'Financial Services', 'exchanges-and-brokerages'],
    ['an industry neither list has', 'NRTL', 'Made-up things', 'plain'],
    ['no industry', 'NRTL', null, 'plain'],
    ['nothing at all', undefined, undefined, 'plain'],
  ])('%s: %s, %s', (_why, symbol, industry, picture) => expect(pictureOfStock(symbol, industry)).toBe(picture));
});

describe('the words that call a picture', () => {
  it.each([
    ['Data centers are running short of power.', ['data-centers-and-cell-towers']],
    ['Power plants for data centers', ['data-center-electricity', 'data-centers-and-cell-towers']],
    // The longest first: "home builders" is one thing, and "builders" another.
    ['Banks lend to home builders and railroads.', ['banking-and-lending', 'home-building-and-improvement', 'railroads-and-delivery']],
    ['Equipment used to make computer chips', ['chip-making-equipment']],
    // Capitals and marks do not matter, and each picture comes once, where it first stands.
    ['COPPER, gold (for the "power grid"); then more copper!', ['copper-gold-and-steel', 'electric-grid-equipment']],
    // Whole words alone.
    ['The powerline and the chipmaker', []],
    ['Nothing here', []], ['', []], [null, []], [undefined, []], [42, []],
  ])('%s', (text, called) => expect(picturesCalledBy(text)).toEqual(called));
  it('are given with where they stand, and no letter is read twice', () => {
    expect(wordsThatCall('More home builders, more banks')).toEqual([{ id: 'home-building-and-improvement', word: 'home builders', from: 6, to: 19 }, { id: 'banking-and-lending', word: 'banks', from: 25, to: 30 }]);
    const every = Object.values(IDEA_PICTURES).flatMap(({ words = [] }) => words);
    for (const word of every) expect(wordsThatCall(`the ${word} here`).map((hit) => hit.word), word).toEqual([word]);
  });
});

describe('a plan\'s pictures', () => {
  it('what its words call, in the order they come, two at the most, and the company last by its name', () => {
    expect(plan({ direction: 'Data centers need power plants, copper and water.' })).toEqual([
      { id: 'data-centers-and-cell-towers', label: 'Data centers' }, { id: 'data-center-electricity', label: 'Power plants' }, { id: 'building-crews', label: 'Northline Grid' },
    ]);
    // Its direction is read first, then its idea, and a picture both call comes once.
    expect(ids(plan({ direction: 'More copper', idea: 'Copper goes into the electric grid.' }))).toEqual(['copper-gold-and-steel', 'electric-grid-equipment', 'building-crews']);
    expect(ids(plan({ direction: 'More copper', idea: 'The electric grid needs it.' }))).toEqual(['copper-gold-and-steel', 'electric-grid-equipment', 'building-crews']);
  });
  it('never the company\'s own a second time; and when the words call that one alone, it stands for what is happening and the company is the plain building', () => {
    expect(ids(plan({ direction: 'Construction for data centers' }))).toEqual(['data-centers-and-cell-towers', 'building-crews']);
    expect(plan({ direction: 'More roads and bridges' })).toEqual([{ id: 'building-crews', label: 'Building crews' }, { id: 'plain', label: 'Northline Grid' }]);
  });
  it('the company alone when they call nothing, when the plan has no part, and when its parts could not be read', () => {
    const alone = [{ id: 'building-crews', label: 'Northline Grid' }];
    expect(plan({ direction: 'Something new is happening.' })).toEqual(alone);
    for (const parts of [[], null]) expect(plan({ direction: 'Data centers need power plants.', parts }), String(parts)).toEqual(alone);
  });
  it('one picture before the company for a plan without a first part: no mark would stand between two', () => {
    const direction = 'Data centers need power plants.';
    expect([[PREMISE, LINK], [PREMISE], [LINK]].map((parts) => plan({ direction, parts }).length)).toEqual([3, 3, 2]);
  });
  it('a ready-made direction\'s own picture first, by its id; one the pictures do not have calls nothing', () => {
    const cameFrom = (offerId) => ({ kind: 'offered', offerId });
    expect(ids(plan({ cameFrom: cameFrom('nuclear-power'), direction: 'Electricity', parts: [LINK] }))).toEqual(['nuclear-power', 'building-crews']);
    for (const offerId of ['a-new-direction', 'constructor', null]) expect(ids(plan({ cameFrom: cameFrom(offerId), direction: 'Copper', parts: [LINK] })), String(offerId)).toEqual(['copper-gold-and-steel', 'building-crews']);
  });
  it('the thirty-six ready-made directions each have one, and they are the first thirty-six', () => {
    expect(Object.keys(IDEA_PICTURES).slice(0, 36).map(openingKeyOf).sort()).toEqual(Object.keys(PLANS.opening.offered).sort());
  });
  it.each([
    ['quiet', ['data-centers-and-cell-towers', 'electric-utilities', 'building-crews']],
    ['older', ['data-centers-and-cell-towers', 'electric-utilities', 'building-crews']],
    ['words_long', ['data-centers-and-cell-towers', 'electric-utilities', 'building-crews']],
    ['parts_both_open', ['data-centers-and-cell-towers', 'building-crews']],
    ['parts_one', ['electric-grid-equipment', 'building-crews']],
    ['words_area', ['electric-utilities', 'building-crews']],
    ['parts_none', ['building-crews']],
    ['contrarian', ['data-centers-and-cell-towers', 'mobile-and-home-internet']],
  ])('%s, as the server sends it', (name, expected) => {
    const { row, panel } = W[name];
    const stock = stockOf(row);
    const pictures = picturesOf({ row, panel, parts: partsOf(panel, stock), stock });
    expect([ids(pictures), pictures.at(-1).label]).toEqual([expected, stock]);
  });
});
