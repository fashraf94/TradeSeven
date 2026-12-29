// api/_utils/offeredDirections/lines.js
//
// Pilot build S2 — EVERY LINE A PLAYER CAN READ, in this one file (rule 11): the 36 offered directions, the two reason
// lines with their blanks, the footnote, and the names of the sectors, the weekdays and the months. Data only: no
// import. catalogue.js looks an entry up; words.js fills a line's blanks. The wording is the founder's.
//
// RULE 2. An offered direction states an area and nothing else: no advice, no forecast, no price, no odds, no company's
// name or ticker, no figure with a unit, no event word. A reason line states a stored fact and nothing else, in percent
// only. catalogue.test.js holds every offered text to that through the research form's own checks, on the game's list
// and on the research list. words.test.js holds the reason lines and the footnote to no word of advice, no money and no
// fund's symbol: they never go through the form, and their only blanks are a sector's name from this file, a day, a
// percent and two counts, so no company can be in one.
//
// AN ID IS KEPT. Once an id has been offered it stays in this list with its sectors, so a start by that id still finds
// its words, unless the entry is held (model.js HELD_IDS: a held id starts nothing). To reword an entry, change its text;
// to stop offering one, hold it; to drop one, ask first (the rotation is sized for 36).

/** The wording's version: a stored night records the one it was made under. */
export const LINES_VERSION = 'offered-lines/1';

const entries = (rows) => Object.freeze(rows.map(([id, text, ...sectors]) => Object.freeze({ id, text, sectors: Object.freeze(sectors) })));

/** The catalogue, in sector blocks (the rotation in catalogue.js steps across the blocks). */
export const CATALOGUE = entries([
  ['ai-data-center-chips', 'Computer chips for AI and data centers', 'XLK'],
  ['chip-making-equipment', 'Equipment used to make computer chips', 'XLK'],
  ['business-software', 'Software that companies run their work on', 'XLK'],
  ['cybersecurity-software', 'Cybersecurity software', 'XLK'],
  ['surgery-devices', 'Medical devices used in surgery', 'XLV'],
  ['prescription-medicines', 'Prescription medicines', 'XLV'],
  ['health-insurance', 'Health insurance plans', 'XLV'],
  ['banking-and-lending', 'Everyday banking and lending', 'XLF'],
  ['card-payments', 'Card payments', 'XLF'],
  ['exchanges-and-brokerages', 'Stock exchanges and brokerages', 'XLF'],
  ['oil-and-gas-production', 'Oil and natural gas production', 'XLE'],
  ['oil-and-gas-pipelines', 'Pipelines for oil and natural gas', 'XLE'],
  ['fuel-refining', 'Refineries that make gasoline and diesel', 'XLE'],
  ['fast-food-and-coffee', 'Fast food and coffee chains', 'XLY'],
  ['home-building-and-improvement', 'Home building and home improvement', 'XLY'],
  ['online-shopping', 'Online shopping', 'XLY'],
  ['cars-and-electric-vehicles', 'Cars and electric vehicles', 'XLY'],
  ['supermarkets-and-discount-stores', 'Supermarkets and discount stores', 'XLP'],
  ['packaged-food-and-snacks', 'Packaged food and snacks', 'XLP'],
  ['household-goods', 'Soap, toothpaste and household goods', 'XLP'],
  ['defense-systems', 'Weapons and defense systems', 'XLI'],
  ['railroads-and-delivery', 'Railroads and package delivery', 'XLI'],
  ['electric-grid-equipment', 'Equipment for the electric grid', 'XLI'],
  ['factory-automation', 'Factory equipment and automation', 'XLI'],
  ['industrial-gases-and-chemicals', 'Industrial gases and chemicals', 'XLB'],
  ['fertilizer-and-crop-chemicals', 'Fertilizer and crop chemicals', 'XLB'],
  ['copper-gold-and-steel', 'Copper, gold and steel', 'XLB'],
  ['electric-utilities', 'Electric power companies', 'XLU'],
  ['data-center-electricity', 'Electricity supply for data centers', 'XLU'],
  ['nuclear-power', 'Electricity from nuclear plants', 'XLU'],
  ['data-centers-and-cell-towers', 'Data center and cell tower owners', 'XLRE'],
  ['warehouses-and-self-storage', 'Warehouses and self-storage', 'XLRE'],
  ['apartments-and-senior-housing', 'Apartments and senior housing', 'XLRE'],
  ['streaming-video', 'Streaming video and movies', 'XLC'],
  ['mobile-and-home-internet', 'Mobile phone and home internet service', 'XLC'],
  ['online-ads-and-social-media', 'Online advertising and social media', 'XLC'],
]);

/** A sector's name, by its id (the id is the sector fund's symbol; the names are the app's own, pinned by a test). */
export const SECTOR_NAMES = Object.freeze({
  XLK: 'Technology',
  XLV: 'Healthcare',
  XLF: 'Financials',
  XLE: 'Energy',
  XLY: 'Consumer Discretionary',
  XLP: 'Consumer Staples',
  XLI: 'Industrials',
  XLB: 'Materials',
  XLU: 'Utilities',
  XLRE: 'Real Estate',
  XLC: 'Communication Services',
});

/**
 * The reason lines, by code, each with its blanks in braces.
 *   sector_move    slot one: the sector fund's move and the market fund's, over the 20 market days to the night
 *   unusual_moves  slot two: how many of the sector's listed stocks are marked for an unusually large move that night
 * Slot three has no line.
 */
export const WHY_LINES = Object.freeze({
  sector_move: 'The {sector} sector fund moved {sectorMove} over the 20 market days to {day}. The market fund moved {marketMove}.',
  unusual_moves: '{count} of the {listed} {sector} stocks we follow made an unusually large move on {day}.',
});

/** The fixed footnote to slot two's line, for the screen to place. */
export const UNUSUAL_MOVE_FOOTNOTE = "Unusually large means larger, up or down, than all but two of that stock's daily moves over the 120 market days before. A stock with less history is not counted.";

/** A market night in words: a weekday, a month and the day of the month. */
export const DAY_LINE = '{weekday}, {month} {day}';
export const WEEKDAY_NAMES = Object.freeze(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
export const MONTH_NAMES = Object.freeze(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);

/** A move in percent, to one decimal: a sign (none for a move of zero as shown), the whole part and the tenth. */
export const PERCENT_LINE = '{sign}{whole}.{tenth}%';
export const SIGNS = Object.freeze({ up: '+', down: '−', none: '' });
