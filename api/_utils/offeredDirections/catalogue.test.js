// api/_utils/offeredDirections/catalogue.test.js
//
// Pilot build S2 — THE CATALOGUE (rule 2; ruling 2 of 22 Dec): 36 entries, every sector at least two, each text an area
// and nothing else. The plain part of rule 2 is rule2.js; the part that needs the stock lists and the research form's own
// pure checks runs here, on the game's list AND on the research list: a text that passed on one has failed on the other
// (a first word that is a listed company's name word).
//
// The form's code is only called, never changed: this file imports it to ask what the route would do with each text.

import { describe, it, expect } from 'vitest';
import { STOCK_UNIVERSE } from '../rankingConfig.js';
import { gameUniverse } from '../sharedResearch/companies.js';
import { companiesNamedBy, eventWordOf, readFormInput, wordsFailOf } from '../sharedResearch/form.js';
import { figureOf, formRouteOf } from '../sharedResearch/formRoute.js';
import { RESEARCH_SESSION_UNIVERSE } from '../sharedResearch/sessionUniverse.js';
import { FORM_AREA_WORDS_MAX } from '../../../src/constants/sharedResearch.js';
import { CATALOGUE_VERSION, ON_OFFER, ROTATION_ORDER, SECTOR_IDS, catalogueProblemsOf, heldProblemsOf, isHeld, offeredEntryOf, offeredTextOf, rotationOrderOf } from './catalogue.js';
import { CATALOGUE, SECTOR_NAMES } from './lines.js';
import { HELD_IDS, ROTATION_LANES, ROTATION_SPREAD, TEXT_MAX } from './model.js';
import { directionTextProblemsOf } from './rule2.js';

const LISTS = [['the game\'s list', gameUniverse], ['the research list', RESEARCH_SESSION_UNIVERSE]];

/** What the research form's own pure code makes of a text on one list; empty when it reads as a plain area. */
function formProblemsOf(text, universe) {
  const out = [];
  const input = readFormInput(text, { universe });
  if (input.read !== 'sentence') out.push(`opens as ${input.read}`);
  const named = companiesNamedBy(text, { universe });
  if (named.length > 0) out.push(`names ${named.map((n) => n.symbol).join(', ')}`);
  if (eventWordOf(text)) out.push('event word');
  if (figureOf(text)) out.push('figure');
  if (wordsFailOf(text)) out.push('words fail');
  // what the route's code decides when the read says "direction" and hands the text back as its area words
  const route = formRouteOf({ sentence: text, turn: { ok: true, output: { reading: 'direction', area: text, plain: 'An area to look in.' } }, universe });
  if (route.kind !== 'direction' || route.overrode !== null) out.push(`route ${route.kind}`);
  return out;
}

describe('the catalogue\'s sizes', () => {
  it('36 entries, every sector at least two, and nothing wrong with it', () => {
    expect(CATALOGUE).toHaveLength(36);
    const bySector = Object.fromEntries(SECTOR_IDS.map((s) => [s, CATALOGUE.filter((e) => e.sectors.includes(s)).length]));
    expect(bySector).toEqual({ XLK: 4, XLV: 3, XLF: 3, XLE: 3, XLY: 4, XLP: 3, XLI: 4, XLB: 3, XLU: 3, XLRE: 3, XLC: 3 });
    expect(catalogueProblemsOf()).toEqual([]);
  });
  it(`no text is over ${TEXT_MAX} characters, and each fits the form's own limit for area words`, () => {
    expect(Math.max(...CATALOGUE.map((e) => e.text.length))).toBeLessThanOrEqual(TEXT_MAX);
    expect(TEXT_MAX).toBeLessThanOrEqual(FORM_AREA_WORDS_MAX);
  });
  it('the sectors\' names are the app\'s own', () => {
    expect(SECTOR_NAMES).toEqual(Object.fromEntries(SECTOR_IDS.map((s) => [s, STOCK_UNIVERSE[s].name])));
  });
  it('the catalogue cannot be changed by a holder of it', () => {
    expect(Object.isFrozen(CATALOGUE) && CATALOGUE.every((e) => Object.isFrozen(e) && Object.isFrozen(e.sectors))).toBe(true);
    expect(CATALOGUE_VERSION).toMatch(/^[0-9a-f]{12}$/);
  });
  it('the catalogue\'s version is of every id with its words and its sectors: a change to any of them changes it here too', () => {
    expect(CATALOGUE_VERSION).toBe('3cccf8117acf');
  });
});

describe('the lookup by id, over the whole catalogue', () => {
  it('every id finds its own words and its sectors', () => {
    for (const e of CATALOGUE) expect([offeredTextOf(e.id), offeredEntryOf(e.id)]).toEqual([e.text, e]);
  });
  it('anything else finds nothing', () => {
    expect(['', 'no-such-entry', 'Card payments', 'CARD-PAYMENTS', '__proto__', 'constructor', 'toString', null, undefined, 5, {}, ['card-payments']].map(offeredTextOf)).toEqual(Array(12).fill(null));
  });
});

describe('rule 2, the plain part: an area and nothing else', () => {
  it('every text passes', () => {
    for (const e of CATALOGUE) expect(directionTextProblemsOf(e.text, TEXT_MAX), e.id).toEqual([]);
  });
  it.each([
    ['advice', 'Chip makers to buy', 'advice_word'],
    ['a forecast', 'Chip makers that will lead', 'advice_word'],
    ['odds', 'Chip makers likely to grow', 'advice_word'],
    ['a price word', 'Cheap chip makers', 'advice_word'],
    ['a word of a move', 'Chip makers on the rise', 'advice_word'],
    ['an earnings word', 'Chip makers before earnings', 'advice_word'],
    ['a digit', 'Top 5 chip makers', 'figure'],
    ['a percent', 'Chip makers up 40%', 'figure'],
    ['money', 'Chips under $50', 'figure'],
    ['a closing full stop', 'Computer chips for data centers.', 'end_punctuation'],
    ['a second space', 'Computer  chips', 'spacing'],
    ['more than 60 characters', 'Computer chips and the equipment and the software used to make them', 'too_long'],
    ['nothing', '', 'not_text'],
  ])('planted: a text with %s is caught', (_what, text, code) => {
    expect(directionTextProblemsOf(text, TEXT_MAX)).toContain(code);
  });
  it(`the limit is exact: ${TEXT_MAX} characters pass and one more does not`, () => {
    const at = 'Equipment and software '.padEnd(TEXT_MAX, 'x');
    expect([at.length, directionTextProblemsOf(at, TEXT_MAX)]).toEqual([60, []]);
    expect(directionTextProblemsOf(`${at}x`, TEXT_MAX)).toEqual(['too_long']);
  });
  it('"surgery" is a word of medicine, not the banned word of a move', () => {
    expect(directionTextProblemsOf('Medical devices used in surgery', TEXT_MAX)).toEqual([]);
    expect(directionTextProblemsOf('Chip makers that surge', TEXT_MAX)).toContain('advice_word');
  });
});

describe.each(LISTS)('rule 2 through the research form\'s own code, on %s', (_name, universe) => {
  it('every text opens as a sentence, names no company, holds no event word and no figure, and comes out a direction', () => {
    const problems = CATALOGUE.flatMap((e) => formProblemsOf(e.text, universe).map((p) => `${e.id}: ${p}`));
    expect(problems).toEqual([]);
  });
  it('the control: the same checks catch a company, an event word, a figure and a ticker', () => {
    expect(formProblemsOf('Home Depot stores', universe).join('; ')).toMatch(/names HD/);
    expect(formProblemsOf('Chips that were announced today', universe)).toContain('event word');
    expect(formProblemsOf('Chip makers with 40% margins', universe)).toContain('figure');
    expect(formProblemsOf('NVDA', universe).join('; ')).toMatch(/opens as ticker/);
  });
});

describe('a first word that is a company\'s name word (found in Phase 0)', () => {
  const research = RESEARCH_SESSION_UNIVERSE;
  it('the two first drafts fail on the research list, and their rewordings pass on both', () => {
    expect(formProblemsOf('Grocery and discount stores', research).join('; ')).toMatch(/names GO/);
    expect(formProblemsOf('Nuclear power plants', research).join('; ')).toMatch(/names STDN/);
    for (const [, universe] of LISTS) for (const text of ['Supermarkets and discount stores', 'Electricity from nuclear plants']) expect(formProblemsOf(text, universe), text).toEqual([]);
  });
});

describe('what is wrong with a catalogue is said', () => {
  const copy = () => CATALOGUE.map((e) => ({ ...e, sectors: [...e.sectors] }));
  it.each([
    ['an id used twice', (c) => { c[1].id = c[0].id; }, /id_twice/],
    ['a text used twice, in another case', (c) => { c[1].text = c[0].text.toUpperCase(); }, /text_twice/],
    ['an id that is not lower-case words joined by hyphens', (c) => { c[0].id = 'AI Chips'; }, /id_shape/],
    ['a sector that does not exist', (c) => { c[0].sectors = ['XLZ']; }, /sectors/],
    ['no sector', (c) => { c[0].sectors = []; }, /sectors/],
    ['a sector named twice on one entry', (c) => { c[0].sectors = ['XLK', 'XLK']; }, /^ai-data-center-chips: sectors$/m],
    ['a text of advice', (c) => { c[0].text = 'Chip makers to buy'; }, /advice_word/],
    ['a sector left with one entry', (c) => { c[4].sectors = ['XLK']; c[5].sectors = ['XLK']; }, /XLV: fewer_than_two/],
    ['an entry taken out (with 35 the rotation\'s step no longer reaches every entry)', (c) => { c.splice(3, 1); }, /rotation: not_every_entry_once/],
    ['two entries taken out (34 are too few for three nights\' entries to stand apart)', (c) => { c.splice(16, 1); c.splice(3, 1); }, /rotation: too_few_for_three_apart/],
    ['sector blocks broken up, so two neighbours in the rotation share a sector', (c) => { [c[5], c[1]] = [c[1], c[5]]; }, /rotation: /],
  ])('planted: %s', (_what, change, expected) => {
    const c = copy();
    change(c);
    expect(catalogueProblemsOf(c).join('\n')).toMatch(expected);
  });
  // `n` made-up entries, each one's sector set by its place in the rotation: with 44 (four lanes of eleven, one of each
  // sector) no neighbours, no night's three and no lane share a sector
  const letters = (j) => `${j < 26 ? 'q' : 'z'}${String.fromCharCode(97 + (j % 26))}`;
  const made = (n) => {
    const placeOf = (j) => Array.from({ length: n }, (_x, k) => k).find((k) => (k * 5) % n === j);
    return Array.from({ length: n }, (_x, j) => ({ id: `area-${letters(j)}`, text: `Area ${letters(j)}`, sectors: [SECTOR_IDS[placeOf(j) % SECTOR_IDS.length]] }));
  };
  /** The made-up entry at a place of the rotation. */
  const atPlace = (c, place) => c[(place * 5) % c.length];
  it('a night\'s first and third share a sector, though no first and second do: caught (a catalogue of 44, where that pair is no other night\'s first and second)', () => {
    expect(catalogueProblemsOf(made(44))).toEqual([]);
    const c = made(44);
    const [first, third] = [atPlace(c, 0), atPlace(c, 24)]; // one night's first and third
    third.sectors = [...third.sectors, first.sectors[0]];
    const problems = catalogueProblemsOf(c);
    expect(problems.join('\n')).toMatch(new RegExp(`^rotation: a_night_shares_a_sector \\(${first.id}, [a-z-]+, ${third.id}\\)$`, 'm'));
    expect(problems.filter((p) => /neighbours/.test(p))).toEqual([]);
  });
  it('a night\'s first and second share a sector: said of that night, once, and of the lane the two stand in', () => {
    const c = made(44);
    const [first, second, third] = [atPlace(c, 0), atPlace(c, ROTATION_SPREAD), atPlace(c, 2 * ROTATION_SPREAD)]; // one night's three
    second.sectors = [...second.sectors, first.sectors[0]];
    const problems = catalogueProblemsOf(c);
    expect(problems.filter((p) => /a_night_shares/.test(p))).toEqual([`rotation: a_night_shares_a_sector (${first.id}, ${second.id}, ${third.id})`]);
    expect(problems.filter((p) => /a_lane_shares/.test(p))).toEqual([`rotation: a_lane_shares_a_sector (${first.id}, ${second.id})`]);
  });
  it('two entries of one lane share a sector, though no night\'s three and no neighbours do: caught, and nothing else is said', () => {
    const c = made(44);
    const [first, fourOn] = [atPlace(c, 0), atPlace(c, ROTATION_LANES)]; // one lane, and no night holds both
    fourOn.sectors = [...fourOn.sectors, first.sectors[0]];
    expect(catalogueProblemsOf(c)).toEqual([`rotation: a_lane_shares_a_sector (${first.id}, ${fourOn.id})`]);
  });
  it('a catalogue that does not fill whole lanes is said so (37 entries: the step reaches every one, and there are enough)', () => {
    expect(catalogueProblemsOf(made(37))).toEqual(['rotation: not_whole_lanes']);
  });
  it('the catalogue as it is: four lanes of nine entries, and each lane\'s nine are from nine sectors', () => {
    expect(ROTATION_LANES).toBe(4);
    for (let lane = 0; lane < ROTATION_LANES; lane += 1) {
      const inLane = ROTATION_ORDER.filter((_id, i) => i % ROTATION_LANES === lane).map((id) => offeredEntryOf(id));
      expect(inLane).toHaveLength(9);
      expect(new Set(inLane.flatMap((e) => e.sectors)).size).toBe(9);
    }
  });
  it('the rotation holds every entry once', () => {
    expect([...ROTATION_ORDER].sort()).toEqual(CATALOGUE.map((e) => e.id).sort());
    expect(rotationOrderOf(CATALOGUE)).toEqual(ROTATION_ORDER);
  });
});

// The offered directions' mount (the build prompt of 28 Dec 2026, ruling 4): "`streaming-video` is HELD, not removed. Its id, its
// text and its sector stay in the catalogue ... The held list is one named, frozen list with the reason beside it".
describe('the held list: 35 on offer, one held', () => {
  it('streaming-video and no other is held; it is still in the catalogue, with its words and its sector, and its place in the rotation', () => {
    expect(HELD_IDS).toEqual(['streaming-video']);
    expect(Object.isFrozen(HELD_IDS)).toBe(true);
    expect(CATALOGUE.map((e) => e.id).filter(isHeld)).toEqual(['streaming-video']);
    expect(offeredEntryOf('streaming-video')).toEqual({ id: 'streaming-video', text: offeredTextOf('streaming-video'), sectors: ['XLC'] });
    expect(ROTATION_ORDER).toContain('streaming-video');
  });
  it('the other 35 are on offer, in the catalogue\'s own order, and every sector still has two or more', () => {
    expect(ON_OFFER).toHaveLength(35);
    expect(ON_OFFER).toEqual(CATALOGUE.filter((e) => e.id !== 'streaming-video'));
    expect(Object.isFrozen(ON_OFFER)).toBe(true);
    expect(Object.fromEntries(SECTOR_IDS.map((s) => [s, ON_OFFER.filter((e) => e.sectors.includes(s)).length])))
      .toEqual({ XLK: 4, XLV: 3, XLF: 3, XLE: 3, XLY: 4, XLP: 3, XLI: 4, XLB: 3, XLU: 3, XLRE: 3, XLC: 2 });
    expect(heldProblemsOf()).toEqual([]);
  });
  it('the catalogue\'s own check stays on all 36: the 35 handed to it alone would not make a whole rotation', () => {
    expect(catalogueProblemsOf()).toEqual([]);
    expect(catalogueProblemsOf(ON_OFFER)).toEqual(['rotation: not_every_entry_once']);
  });
  it.each([
    ['a second entry of Communication Services', ['streaming-video', 'mobile-and-home-internet'], ['XLC: fewer_than_two_on_offer']],
    ['the other one', ['streaming-video', 'online-ads-and-social-media'], ['XLC: fewer_than_two_on_offer']],
    ['an id the catalogue does not hold', ['streaming-video', 'streaming-music'], ['streaming-music: held_unknown']],
    ['an id named twice', ['streaming-video', 'streaming-video'], ['streaming-video: held_twice']],
  ])('planted, held as well: %s', (_what, held, expected) => {
    expect(heldProblemsOf(held)).toEqual(expected);
  });
  it('any one entry can be held, alone, and of the 35 beside streaming-video only those two cannot', () => {
    expect(CATALOGUE.map((e) => e.id).filter((id) => heldProblemsOf([id]).length > 0)).toEqual([]);
    expect(ON_OFFER.map((e) => e.id).filter((id) => heldProblemsOf(['streaming-video', id]).length > 0)).toEqual(['mobile-and-home-internet', 'online-ads-and-social-media']);
  });
});
