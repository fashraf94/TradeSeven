// src/data/ideaPictures.test.js
//
// THE 54 PICTURES OF WHAT A PLAN'S IDEA IS ABOUT are the approved ones, to the last number. The names a player reads are typed here from the approved
// list (Dec 25, 2026); the drawings, the words that call them and the industries they stand for are held by one digest. A changed one is a new
// approval, and both files change with it. The colors are src/theme/tokens.guard.test.js's.

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { IDEA_PICTURES } from './ideaPictures';

const LABELS = {
  'ai-data-center-chips': 'Chips', 'prescription-medicines': 'Medicines', 'oil-and-gas-production': 'Oil and gas wells', 'online-shopping': 'Online shopping',
  'defense-systems': 'Defense systems', 'fertilizer-and-crop-chemicals': 'Farming', 'data-centers-and-cell-towers': 'Data centers', 'online-ads-and-social-media': 'Apps and ads',
  'surgery-devices': 'Surgery devices', 'exchanges-and-brokerages': 'Markets and investing', 'home-building-and-improvement': 'Home building', 'household-goods': 'Household goods',
  'industrial-gases-and-chemicals': 'Chemicals and gases', 'nuclear-power': 'Nuclear power', 'mobile-and-home-internet': 'Phones and internet', 'cybersecurity-software': 'Online security',
  'card-payments': 'Payments', 'fast-food-and-coffee': 'Restaurants', 'packaged-food-and-snacks': 'Packaged food', 'factory-automation': 'Factory robots',
  'data-center-electricity': 'Power plants', 'streaming-video': 'Shows and movies', 'business-software': 'Business software', 'banking-and-lending': 'Banks',
  'fuel-refining': 'Refineries', 'supermarkets-and-discount-stores': 'Stores', 'electric-grid-equipment': 'Grid equipment', 'electric-utilities': 'Power lines',
  'apartments-and-senior-housing': 'Apartments', 'chip-making-equipment': 'Chip-making machines', 'health-insurance': 'Health plans', 'oil-and-gas-pipelines': 'Pipelines',
  'cars-and-electric-vehicles': 'Cars', 'railroads-and-delivery': 'Railroads', 'copper-gold-and-steel': 'Mining and metals', 'warehouses-and-self-storage': 'Warehouses',
  'biotech-labs': 'New treatments', airplanes: 'Airplanes', hospitals: 'Hospitals', insurance: 'Insurance', 'hotels-and-travel': 'Hotels and travel', 'building-crews': 'Building crews',
  clothing: 'Clothing and shoes', 'games-and-events': 'Games and betting', ships: 'Ships', 'wind-and-solar': 'Wind and solar', 'water-and-waste': 'Water and waste',
  'offices-and-services': 'Offices and services', drinks: 'Drinks', 'heavy-machines': 'Heavy machines', 'lab-tools': 'Lab tools', 'delivery-trucks': 'Delivery trucks',
  'computers-and-phones': 'Computers and phones', plain: 'The company',
};
const APPROVED = '6d77544f3a013b3515f2e961647f836d06df658e7c6cb4ec4516e38decdea50f';
const digestOf = (pictures) => createHash('sha256').update(JSON.stringify(pictures)).digest('hex');
const ALL = Object.entries(IDEA_PICTURES);
const twice = (names) => names.filter((name, i) => names.indexOf(name) !== i);

describe('the approved pictures', () => {
  it('fifty-four of them, each under its approved name', () => {
    expect(ALL).toHaveLength(54);
    expect(Object.fromEntries(ALL.map(([id, { label }]) => [id, label]))).toEqual(LABELS);
  });
  it('are the approved ones to the last number, and one changed number is seen', () => {
    expect(digestOf(IDEA_PICTURES)).toBe(APPROVED);
    const moved = structuredClone(IDEA_PICTURES);
    moved.ships.shapes[0][1] += 1;
    expect(digestOf(moved)).not.toBe(APPROVED);
  });
  it('an industry, a stock and a calling word each belong to one picture, and a word is in small letters as a sentence is read', () => {
    for (const list of ['industries', 'symbols', 'words']) expect(twice(ALL.flatMap(([, picture]) => picture[list] ?? [])), list).toEqual([]);
    expect(ALL.flatMap(([, { words = [] }]) => words).filter((word) => !/^[a-z0-9&-]+(?: [a-z0-9&-]+)*$/.test(word))).toEqual([]);
    // The plain one stands for no industry and no word: it is what is left.
    expect([IDEA_PICTURES.plain.words, IDEA_PICTURES.plain.industries, IDEA_PICTURES.plain.symbols]).toEqual([undefined, undefined, undefined]);
  });
  it('each stands on its ground line, a wire meets it at two sides, and every shape is of a kind that is drawn', () => {
    const kinds = (rows) => rows.flatMap(([kind, ...held]) => (kind === 'g' ? kinds(held[1]) : [kind]));
    for (const [id, { wires: [lx, ly, rx, ry], box: [left, right, top], shapes }] of ALL) {
      expect([left < right, top < 0, right - left <= 210, top >= -150], id).toEqual([true, true, true, true]);
      expect([lx >= left - 0.5, rx <= right + 0.5, lx < rx, ly <= 0 && ly >= top - 0.5, ry <= 0 && ry >= top - 0.5], id).toEqual([true, true, true, true, true]);
      expect(kinds(shapes).filter((kind) => !['r', 'c', 'e', 'p'].includes(kind)), id).toEqual([]);
    }
  });
});
