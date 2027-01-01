// src/data/ideaPictures.js
//
// THE PICTURES OF WHAT A PLAN'S IDEA IS ABOUT: 54 drawings for a followed plan's idea. In components/CommandCenter, hub/monitorPictures.js picks them,
// hub/monitorDrawings.js places them and sections/MonitorPicture.jsx draws them. Approved by the founder on December 25, 2026, and drawn here to the
// last number as they were approved.
// AND THE EIGHT OF THE PLACES ON THE CONNECTIONS TAB that have none among the 54, approved by the founder on December 30, 2026: a list of its own, so
// that no plan's idea is ever given one. sections/PlacePicture.jsx draws them, and the 54, in a place's circle.
//   - THIS FILE KEEPS ITS OWN COLORS. It is the only exception to the app-colors rule (docs/BUILD_RULES.md section 10), approved by the founder on
//     December 28, 2026 and, for the eight, on December 30, 2026. src/theme/tokens.guard.test.js holds these colors and that no other file has the
//     exception.
//   - A picture stands on a ground line at y = 0, is about 200 wide and up to 147 tall (up is negative).
//       label       its name under it, for a player to read. It is fixed: nothing about a picture is stored on a plan
//       words       what calls it from a sentence, in small letters
//       industries  the industries it stands for, by the names of the two stock lists; `symbols` the stocks whose industry is too broad for that
//       wires       where a wire meets it on its left (x, y) and on its right (x, y), measured from the drawing, and so is
//       box         how far it reaches: left, right, top
//   - A shape is a row. What a row leaves out at its end, or holds as null, it does not have:
//       ['r', x, y, width, height, corner, fill, opacity, stroke, width of the stroke]
//       ['c', x, y, radius, fill, stroke, width of the stroke]                ['e', x, y, radius across, radius down, fill, stroke, width of the stroke]
//       ['p', d, fill, stroke, width of the stroke, opacity, 'butt']          a line's ends and corners are round, its ends flat with 'butt'
//       ['g', transform, shapes]
// Data alone: no React, no read, and nothing is worked out here.

const DARK_1 = '#222836';
const DARK_2 = '#2b3242';
const DARK_3 = '#3a4358';
const GREY = '#7b8299';
const GREY_LIGHT = '#a9b0c6';
const WHITE = '#e8eaf2';
const BLUE = '#4f8ef7';
const BLUE_LIGHT = '#7fb0ff';
const BLUE_DEEP = '#2f5fb8';
const NAVY = '#16233d';
const TEAL = '#5eead4';
const TEAL_DEEP = '#2d4a52';
const GOLD = '#f0c75e';
const GOLD_DEEP = '#d9ad3f';
const ORANGE = '#ff9d5c';
const WOOD = '#c08a55';
const WOOD_LIGHT = '#e0b27e';
const GREEN = '#3f9f7a';
const NIGHT = '#0d1117';
const SKIN = '#e8c9a8';
const AMBER_GLASS = '#d9814a';
const PAPER = '#f0cfa3';
const BUN = '#d99a4e';
const BEEF = '#6b4630';
const SEED = '#f7dcae';
const ORANGE_DEEP = '#d97a3c';
const GREEN_LIGHT = '#57bd94';
const WOOD_DEEP = '#9a6a3c';
const BOARD = '#1f5b4c';
const BOARD_LIGHT = '#2b7a66';
const DARK_GLASS = '#12201f';
const ICE = '#bfe6ff';
const COPPER = '#c56f3a';

/** The drawings by their id. The first 36 are the ready-made directions', by the directions' own ids; the others are what the stock lists need beyond them. */
export const IDEA_PICTURES = /* @__PURE__ */ Object.freeze({
  'ai-data-center-chips': {
    label: 'Chips', wires: [35, -106, 165, -106], box: [14, 186, -128],
    words: ['ai chips', 'memory chips', 'chip factories', 'chip plants', 'chip makers', 'chipmakers', 'chips', 'chip', 'semiconductors', 'semiconductor', 'processors', 'gpus'],
    industries: ['Semiconductors', 'Semiconductors & Semiconductor Equipment', 'Electronic Components'],
    shapes: [
      ['r', 14, -12, 172, 12, 3, DARK_2], ['p', 'M36 -104H50M150 -104H164M60 -126V-114M60 -14V-6', null, GREY, 4],
      ['p', 'M36 -84H50M150 -84H164M80 -126V-114M80 -14V-6', null, GREY, 4], ['p', 'M36 -64H50M150 -64H164M100 -126V-114M100 -14V-6', null, GREY, 4],
      ['p', 'M36 -44H50M150 -44H164M120 -126V-114M120 -14V-6', null, GREY, 4], ['p', 'M36 -24H50M150 -24H164M140 -126V-114M140 -14V-6', null, GREY, 4],
      ['r', 48, -116, 104, 104, 7, DARK_3], ['r', 68, -96, 64, 64, 5, BLUE], ['r', 78, -86, 44, 44, 3, NAVY], ['r', 83, -79, 6.5, 3, 1.5, TEAL, 0.55],
      ['r', 83, -69, 6.5, 3, 1.5, TEAL_DEEP, 0.75], ['r', 83, -59, 6.5, 3, 1.5, TEAL, 0.95], ['r', 83, -49, 6.5, 3, 1.5, TEAL, 0.55], ['r', 95.5, -79, 6.5, 3, 1.5, TEAL, 0.75],
      ['r', 95.5, -69, 6.5, 3, 1.5, TEAL, 0.95], ['r', 95.5, -59, 6.5, 3, 1.5, TEAL_DEEP, 0.55], ['r', 95.5, -49, 6.5, 3, 1.5, TEAL_DEEP, 0.75],
      ['r', 108, -79, 6.5, 3, 1.5, TEAL_DEEP, 0.95], ['r', 108, -69, 6.5, 3, 1.5, TEAL_DEEP, 0.55], ['r', 108, -59, 6.5, 3, 1.5, TEAL, 0.75], ['r', 108, -49, 6.5, 3, 1.5, TEAL, 0.95],
    ],
  },
  'prescription-medicines': {
    label: 'Medicines', wires: [29, -119, 105, -119], box: [28, 186, -120],
    words: ['medicines', 'medicine', 'drugs', 'drug', 'pills', 'prescriptions', 'prescription', 'weight-loss', 'obesity'],
    industries: ['Drug Manufacturers - Specialty & Generic', 'Drug Manufacturers - General', 'Pharmaceuticals', 'Medical Distribution'],
    symbols: ['WBA'],
    shapes: [
      ['r', 34, -98, 68, 98, 8, AMBER_GLASS], ['r', 28, -120, 80, 24, 5, WHITE], ['p', 'M38 -115V-102', null, GREY_LIGHT, 2], ['p', 'M50 -115V-102', null, GREY_LIGHT, 2],
      ['p', 'M62 -115V-102', null, GREY_LIGHT, 2], ['p', 'M74 -115V-102', null, GREY_LIGHT, 2], ['p', 'M86 -115V-102', null, GREY_LIGHT, 2],
      ['p', 'M98 -115V-102', null, GREY_LIGHT, 2], ['r', 42, -76, 52, 50, 3, WHITE], ['r', 48, -68, 30, 5, 2, BLUE], ['r', 48, -57, 40, 4, 2, GREY_LIGHT],
      ['r', 48, -47, 34, 4, 2, GREY_LIGHT], ['r', 118, -24, 68, 24, 12, BLUE], ['p', 'M152 -24h22a12 12 0 010 24h-22z', WHITE], ['c', 136, -40, 13, WHITE],
      ['p', 'M127 -40h18', null, GREY_LIGHT, 2.5], ['c', 168, -36, 10, ORANGE],
    ],
  },
  'oil-and-gas-production': {
    label: 'Oil and gas wells', wires: [23, -110, 169, -78], box: [4, 188, -118],
    words: ['oil production', 'oil prices', 'oil wells', 'drilling', 'shale', 'crude', 'natural gas', 'oil and gas', 'oil'],
    industries: ['Oil & Gas E&P', 'Oil & Gas Integrated', 'Oil & Gas Drilling', 'Oil & Gas Equipment & Services', 'Energy Equipment & Services', 'Oil, Gas & Consumable Fuels'],
    shapes: [
      ['r', 4, -6, 26, 6, 3, GREY], ['r', 9, -22, 16, 16, 3, DARK_3], ['p', 'M17 -84V-22', null, GREY_LIGHT, 3], ['p', 'M70 0L98 -84L126 0M81 -34H115', null, GREY, 6],
      ['p', 'M34 -104L166 -74', null, BLUE, 11], ['p', 'M40 -118Q12 -112 8 -80L24 -78Q26 -92 42 -92Z', BLUE_LIGHT], ['c', 98, -88, 7, WHITE], ['p', 'M162 -74L152 -34', null, GREY, 5],
      ['p', 'M136 -46h32v22h-32z', GOLD_DEEP], ['r', 132, -22, 56, 22, 3, DARK_3], ['c', 152, -34, 6, WHITE],
    ],
  },
  'online-shopping': {
    label: 'Online shopping', wires: [31, -120, 185, -63], box: [28, 186, -122],
    words: ['online shopping', 'online orders', 'shop online', 'shopping online', 'e-commerce', 'online stores', 'packages'],
    industries: ['Internet Retail', 'Broadline Retail'],
    symbols: ['SHOP'],
    shapes: [
      ['r', 28, -122, 62, 122, 10, DARK_3], ['r', 34, -112, 50, 100, 5, NAVY], ['p', 'M42 -88h7l7 27h19l6 -19H52', null, TEAL, 3.4], ['c', 58, -53, 3.4, TEAL],
      ['c', 72, -53, 3.4, TEAL], ['r', 42, -36, 34, 13, 6.5, BLUE], ['r', 102, -64, 84, 64, 3, WOOD], ['r', 136, -64, 16, 64, 0, WOOD_LIGHT],
      ['p', 'M136 -64h16v18l-4 -4l-4 4l-4 -4l-4 4z', PAPER], ['r', 112, -18, 16, 9, 1, WHITE],
    ],
  },
  'defense-systems': {
    label: 'Defense systems', wires: [51, -126, 153, -131], box: [30, 190, -137],
    words: ['defense', 'military', 'missiles', 'missile', 'weapons', 'army', 'drones', 'radar'],
    symbols: ['LMT', 'NOC', 'GD', 'RTX', 'RKLB'],
    shapes: [
      ['r', 30, -34, 134, 18, 4, DARK_3], ['p', 'M164 -16v-34h16l10 16v18z', BLUE], ['p', 'M168 -46h9l6 11h-15z', NAVY], ['c', 50, -10, 9, NIGHT, GREY, 4],
      ['c', 78, -10, 9, NIGHT, GREY, 4], ['c', 106, -10, 9, NIGHT, GREY, 4], ['c', 172, -10, 9, NIGHT, GREY, 4], ['r', 88, -62, 12, 30, 3, GREY],
      ['p', 'M52 -124A56 56 0 00130 -58Z', BLUE], ['p', 'M52 -124L130 -58', null, BLUE_LIGHT, 4], ['p', 'M90 -90L118 -116', null, GREY_LIGHT, 4], ['c', 120, -118, 5.5, GOLD],
      ['p', 'M136 -124a20 20 0 0112 14M142 -136a34 34 0 0122 24', null, TEAL, 3],
    ],
  },
  'fertilizer-and-crop-chemicals': {
    label: 'Farming', wires: [6, -55, 155, -101], box: [6, 196, -101],
    words: ['fertilizer', 'crops', 'farmers', 'farms', 'farming', 'corn', 'wheat', 'tractors'],
    industries: ['Agricultural Inputs', 'Farm Products'],
    symbols: ['CF', 'CTVA', 'MOS', 'FMC'],
    shapes: [
      ['p', 'M14 0V-40', null, GOLD_DEEP, 3], ['p', 'M14 -26q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['p', 'M14 -35q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD],
      ['p', 'M14 -44q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['p', 'M30 0V-40', null, GOLD_DEEP, 3], ['p', 'M30 -26q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD],
      ['p', 'M30 -35q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['p', 'M30 -44q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['p', 'M188 0V-40', null, GOLD_DEEP, 3],
      ['p', 'M188 -26q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['p', 'M188 -35q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD],
      ['p', 'M188 -44q-9 -2 -8 -11q8 1 8 11q0 -10 8 -11q1 9 -8 11', GOLD], ['r', 62, -60, 60, 32, 6, BLUE], ['r', 56, -52, 10, 18, 3, BLUE_LIGHT], ['r', 72, -86, 6, 28, 3, GREY],
      ['p', 'M108 -58V-100H154V-44H122Z', DARK_3, GREY, 3], ['p', 'M116 -92H147V-62H116Z', NAVY], ['c', 140, -29, 25, NIGHT, GREY, 8], ['c', 140, -29, 9, GOLD],
      ['c', 76, -16, 13, NIGHT, GREY, 6],
    ],
  },
  'data-centers-and-cell-towers': {
    label: 'Data centers', wires: [6, -73, 186, -107], box: [4, 188, -118],
    words: ['data centers', 'data center', 'ai needs', 'artificial intelligence', 'cloud computing', 'ai', 'cloud'],
    industries: ['REIT - Specialty', 'Specialized REITs'],
    symbols: ['CRWV'],
    shapes: [
      ['r', 4, -74, 130, 74, 4, DARK_1], ['r', 104, -108, 84, 108, 4, DARK_2], ['r', 15, -60, 7.8, 3, 1.5, TEAL, 0.55], ['r', 15, -46, 7.8, 3, 1.5, TEAL_DEEP, 0.75],
      ['r', 15, -32, 7.8, 3, 1.5, TEAL, 0.95], ['r', 15, -18, 7.8, 3, 1.5, TEAL, 0.55], ['r', 30, -60, 7.8, 3, 1.5, TEAL, 0.75], ['r', 30, -46, 7.8, 3, 1.5, TEAL, 0.95],
      ['r', 30, -32, 7.8, 3, 1.5, TEAL_DEEP, 0.55], ['r', 30, -18, 7.8, 3, 1.5, TEAL_DEEP, 0.75], ['r', 45, -60, 7.8, 3, 1.5, TEAL_DEEP, 0.95],
      ['r', 45, -46, 7.8, 3, 1.5, TEAL_DEEP, 0.55], ['r', 45, -32, 7.8, 3, 1.5, TEAL, 0.75], ['r', 45, -18, 7.8, 3, 1.5, TEAL, 0.95], ['r', 60, -60, 7.8, 3, 1.5, TEAL, 0.55],
      ['r', 60, -46, 7.8, 3, 1.5, TEAL, 0.75], ['r', 60, -32, 7.8, 3, 1.5, TEAL_DEEP, 0.95], ['r', 60, -18, 7.8, 3, 1.5, TEAL, 0.55], ['r', 75, -60, 7.8, 3, 1.5, TEAL_DEEP, 0.75],
      ['r', 75, -46, 7.8, 3, 1.5, TEAL, 0.95], ['r', 75, -32, 7.8, 3, 1.5, TEAL, 0.55], ['r', 75, -18, 7.8, 3, 1.5, TEAL_DEEP, 0.75], ['r', 90, -60, 7.8, 3, 1.5, TEAL, 0.95],
      ['r', 90, -46, 7.8, 3, 1.5, TEAL_DEEP, 0.55], ['r', 90, -32, 7.8, 3, 1.5, TEAL_DEEP, 0.75], ['r', 90, -18, 7.8, 3, 1.5, TEAL, 0.95], ['r', 116, -92, 11.4, 3, 1.5, TEAL, 0.55],
      ['r', 116, -78, 11.4, 3, 1.5, TEAL_DEEP, 0.75], ['r', 116, -64, 11.4, 3, 1.5, TEAL, 0.95], ['r', 116, -50, 11.4, 3, 1.5, TEAL, 0.55],
      ['r', 116, -36, 11.4, 3, 1.5, TEAL_DEEP, 0.75], ['r', 116, -22, 11.4, 3, 1.5, TEAL_DEEP, 0.95], ['r', 138, -92, 11.4, 3, 1.5, TEAL, 0.75],
      ['r', 138, -78, 11.4, 3, 1.5, TEAL, 0.95], ['r', 138, -64, 11.4, 3, 1.5, TEAL_DEEP, 0.55], ['r', 138, -50, 11.4, 3, 1.5, TEAL_DEEP, 0.75],
      ['r', 138, -36, 11.4, 3, 1.5, TEAL, 0.95], ['r', 138, -22, 11.4, 3, 1.5, TEAL, 0.55], ['r', 160, -92, 11.4, 3, 1.5, TEAL_DEEP, 0.95],
      ['r', 160, -78, 11.4, 3, 1.5, TEAL_DEEP, 0.55], ['r', 160, -64, 11.4, 3, 1.5, TEAL, 0.75], ['r', 160, -50, 11.4, 3, 1.5, TEAL, 0.95],
      ['r', 160, -36, 11.4, 3, 1.5, TEAL_DEEP, 0.55], ['r', 160, -22, 11.4, 3, 1.5, TEAL, 0.75], ['p', 'M22 -74v-9h22v9M60 -74v-9h22v9M122 -108v-10h44v10', DARK_3],
    ],
  },
  'online-ads-and-social-media': {
    label: 'Apps and ads', wires: [11, -112, 188, -78], box: [8, 192, -126],
    words: ['online ads', 'ads', 'advertising', 'social media', 'social apps'],
    industries: ['Internet Content & Information', 'Interactive Media & Services', 'Advertising Agencies'],
    symbols: ['IPG', 'OMC'],
    shapes: [
      ['r', 68, -126, 64, 126, 10, DARK_3], ['r', 74, -116, 52, 104, 5, NAVY], ['r', 79, -110, 42, 40, 4, TEAL_DEEP], ['p', 'M83 -78l11 -14l8 9l6 -6l10 11z', TEAL],
      ['g', 'translate(87 -56) scale(0.55)', [['p', 'M0 14C-20 0 -16 -14 -7 -14Q-2 -14 0 -8Q2 -14 7 -14C16 -14 20 0 0 14Z', ORANGE]]], ['r', 98, -60, 22, 4, 2, GREY_LIGHT],
      ['r', 79, -44, 42, 4, 2, DARK_3], ['r', 79, -34, 30, 4, 2, DARK_3], ['p', 'M8 -104q0 -10 10 -10h34q10 0 10 10v16q0 10 -10 10h-8l-10 11v-11h-16q-10 0 -10 -10z', BLUE],
      ['g', 'translate(35 -96) scale(0.75)', [['p', 'M0 14C-20 0 -16 -14 -7 -14Q-2 -14 0 -8Q2 -14 7 -14C16 -14 20 0 0 14Z', WHITE]]],
      ['p', 'M138 -70q0 -10 10 -10h34q10 0 10 10v14q0 10 -10 10h-24l-10 11v-11q-10 0 -10 -10z', GOLD], ['r', 148, -70, 34, 4, 2, NAVY], ['r', 148, -60, 22, 4, 2, NAVY],
    ],
  },
  'surgery-devices': {
    label: 'Surgery devices', wires: [37, -134, 182, -127], box: [18, 194, -134],
    words: ['surgery', 'surgeries', 'surgical robots', 'surgery robots', 'operations', 'operating rooms', 'medical devices'],
    industries: ['Medical Devices', 'Medical Instruments & Supplies', 'Health Care Equipment & Supplies'],
    shapes: [
      ['r', 22, -34, 136, 9, 3, GREY_LIGHT], ['r', 36, -25, 8, 25, 3, GREY], ['r', 132, -25, 8, 25, 3, GREY], ['r', 26, -46, 128, 12, 5, BLUE_DEEP],
      ['p', 'M48 -46Q88 -78 146 -46Z', BLUE], ['c', 36, -54, 9, SKIN], ['r', 170, -128, 14, 128, 4, DARK_3], ['r', 160, -8, 34, 8, 3, GREY],
      ['p', 'M176 -116L132 -120L104 -92', null, WHITE, 8], ['c', 176, -116, 7, BLUE], ['c', 132, -120, 7, BLUE], ['c', 104, -92, 6, BLUE], ['p', 'M104 -88V-68', null, TEAL, 4],
      ['p', 'M38 -132V-118', null, GREY, 4], ['p', 'M18 -104a20 14 0 0140 0z', GOLD], ['p', 'M20 -100L8 -62M56 -100L66 -72', null, GOLD, 1.5, 0.45],
    ],
  },
  'exchanges-and-brokerages': {
    label: 'Markets and investing', wires: [13, -92, 187, -92], box: [12, 188, -128],
    words: ['stock exchanges', 'exchanges', 'brokers', 'brokerages', 'traders', 'stock market', 'asset managers'],
    industries: ['Capital Markets', 'Asset Management', 'Financial Data & Stock Exchanges', 'Financial Services', 'Financial Conglomerates'],
    shapes: [
      ['r', 12, -12, 176, 12, 3, DARK_3], ['p', 'M14 -90L100 -128L186 -90Z', DARK_3], ['p', 'M14 -90H186', null, GREY, 4], ['c', 100, -104, 8, GOLD],
      ['p', 'M40 -86V-14', null, GREY, 2.5], ['r', 32, -70, 16, 44, 2, TEAL], ['p', 'M70 -86V-14', null, GREY, 2.5], ['r', 62, -50, 16, 30, 2, ORANGE],
      ['p', 'M100 -86V-14', null, GREY, 2.5], ['r', 92, -78, 16, 50, 2, TEAL], ['p', 'M130 -86V-14', null, GREY, 2.5], ['r', 122, -64, 16, 34, 2, ORANGE],
      ['p', 'M160 -86V-14', null, GREY, 2.5], ['r', 152, -82, 16, 56, 2, TEAL],
    ],
  },
  'home-building-and-improvement': {
    label: 'Home building', wires: [14, -62, 157, -94], box: [10, 193, -108],
    words: ['home building', 'home improvement', 'new homes', 'homes', 'a house', 'house prices', 'housing', 'home builders', 'houses', 'mortgage rates', 'renovation'],
    industries: [
      'Residential Construction', 'Building Products & Equipment', 'Building Materials', 'Home Improvement Retail', 'Lumber & Wood Production', 'Household Durables',
      'Furnishings, Fixtures & Appliances', 'Construction Materials', 'Real Estate - Development',
    ],
    symbols: ['HD', 'LOW', 'WY'],
    shapes: [
      ['r', 22, -62, 84, 62, 3, DARK_3], ['p', 'M10 -58L64 -108L118 -58Z', BLUE], ['r', 54, -36, 20, 36, 3, NAVY], ['c', 69, -18, 2, GOLD], ['r', 30, -50, 16, 16, 2, GOLD],
      ['r', 82, -50, 16, 16, 2, GOLD], ['p', 'M118 0V-58M140 0V-76M162 0V-76M184 0V-58M112 -58H190M112 -58L151 -96L190 -58M118 -30H184', null, WOOD, 6],
      ['p', 'M118 -58L140 -30M184 -58L162 -30', null, WOOD_LIGHT, 3],
    ],
  },
  'household-goods': {
    label: 'Household goods', wires: [30, -104, 187, -70], box: [22, 190, -106],
    words: ['household goods', 'cleaning', 'soap', 'detergent', 'diapers', 'shampoo'],
    industries: ['Household & Personal Products', 'Household Products', 'Tobacco', 'Paper & Paper Products'],
    shapes: [
      ['p', 'M22 0V-52Q22 -64 34 -70V-86H56V-70Q68 -64 68 -52V0Z', BLUE], ['p', 'M30 -86V-104H78L84 -92H60V-86Z', WHITE], ['p', 'M66 -92q2 12 -6 14', null, GREY_LIGHT, 3],
      ['p', 'M92 -100l10 -5M92 -96h11M91 -91l10 4', null, TEAL, 2.5], ['r', 28, -44, 34, 26, 3, WHITE], ['p', 'M86 0V-62Q86 -76 100 -76H124Q138 -76 138 -62V0Z', ORANGE],
      ['r', 100, -92, 24, 18, 3, WHITE], ['r', 94, -54, 36, 34, 4, WHITE], ['c', 112, -37, 9, BLUE], ['r', 150, -66, 40, 66, 4, WHITE], ['e', 170, -66, 20, 8, GREY_LIGHT],
      ['e', 170, -66, 7, 3, DARK_2],
    ],
  },
  'industrial-gases-and-chemicals': {
    label: 'Chemicals and gases', wires: [19, -112, 185, -100], box: [12, 188, -116],
    words: ['chemicals', 'industrial gases', 'hydrogen', 'helium', 'plastics'],
    industries: ['Specialty Chemicals', 'Chemicals'],
    shapes: [
      ['r', 12, -116, 40, 116, 19, DARK_3], ['r', 12, -60, 40, 60, 2, DARK_3], ['r', 12, -78, 40, 8, 0, BLUE], ['p', 'M52 -92H78V-62M52 -30H78', null, GREY, 5],
      ['p', 'M84 0L92 -30M140 0L132 -30M112 0V-20', null, GREY, 5], ['c', 112, -52, 34, GREY_LIGHT], ['p', 'M78 -52H146', null, GREY, 3],
      ['p', 'M96 -76a28 28 0 0120 -7', null, WHITE, 4], ['r', 160, -84, 28, 84, 13, BLUE], ['r', 160, -40, 28, 40, 2, BLUE], ['r', 170, -98, 8, 14, 3, GREY],
      ['p', 'M164 -98H184', null, GOLD, 5],
    ],
  },
  'nuclear-power': {
    label: 'Nuclear power', wires: [43, -132, 172, -75], box: [12, 184, -142],
    words: ['nuclear plants', 'electricity from nuclear', 'nuclear power', 'nuclear', 'uranium', 'reactors', 'reactor'],
    industries: ['Uranium'],
    symbols: ['CEG'],
    shapes: [
      ['c', 48, -124, 9, GREY_LIGHT], ['c', 62, -131, 11, GREY_LIGHT], ['c', 78, -126, 9, GREY_LIGHT], ['p', 'M12 0Q38 -56 28 -112H96Q86 -56 112 0Z', DARK_3],
      ['p', 'M28 -112H96', null, GREY_LIGHT, 4], ['p', 'M22 -24Q62 -16 102 -24', null, GREY, 2], ['p', 'M120 0V-50A32 32 0 01184 -50V0Z', BLUE], ['r', 120, -28, 64, 7, 0, BLUE_DEEP],
      ['c', 152, -54, 13, GOLD], ['c', 152, -54, 3.4, NAVY],
      ['g', 'rotate(0 152 -54)', [['p', 'M148.5 -60.5L145.5 -65.6A13 13 0 01158.5 -65.6L155.5 -60.5A7 7 0 00148.5 -60.5Z', NAVY]]],
      ['g', 'rotate(120 152 -54)', [['p', 'M148.5 -60.5L145.5 -65.6A13 13 0 01158.5 -65.6L155.5 -60.5A7 7 0 00148.5 -60.5Z', NAVY]]],
      ['g', 'rotate(240 152 -54)', [['p', 'M148.5 -60.5L145.5 -65.6A13 13 0 01158.5 -65.6L155.5 -60.5A7 7 0 00148.5 -60.5Z', NAVY]]],
    ],
  },
  'mobile-and-home-internet': {
    label: 'Phones and internet', wires: [0, -54, 189, -131], box: [-2, 197, -131],
    words: ['mobile phones', 'phone plans', 'internet', 'broadband', '5g', 'wireless', 'fiber'],
    industries: ['Telecom Services', 'Communication Equipment', 'Communications Equipment', 'Diversified Telecommunication Services', 'Wireless Telecommunication Services'],
    symbols: ['AMT', 'CCI', 'SBAC', 'CHTR', 'CMCSA'],
    shapes: [
      ['r', 8, -56, 86, 56, 3, DARK_3], ['p', 'M-2 -52L51 -96L104 -52Z', BLUE_DEEP], ['r', 40, -32, 20, 32, 3, NAVY], ['r', 18, -44, 14, 14, 2, GOLD], ['r', 70, -44, 14, 14, 2, GOLD],
      ['p', 'M136 0L156 -100L176 0M141 -26H171M145 -50H167M150 -74H162M141 -26L167 -50M171 -26L145 -50', null, GREY, 3.4], ['r', 147, -118, 7, 24, 3, BLUE],
      ['r', 158, -118, 7, 24, 3, BLUE], ['p', 'M136 -122a26 26 0 000 32M124 -130a42 42 0 000 48M176 -122a26 26 0 010 32M188 -130a42 42 0 010 48', null, TEAL, 3],
    ],
  },
  'cybersecurity-software': {
    label: 'Online security', wires: [17, -103, 183, -103], box: [14, 186, -124],
    words: ['cybersecurity', 'hackers', 'cyberattacks', 'cyber attacks', 'online security'],
    industries: ['Security & Protection Services'],
    symbols: ['CRWD', 'PANW', 'ZS'],
    shapes: [
      ['r', 14, -104, 172, 88, 7, DARK_2], ['r', 14, -104, 172, 14, 7, DARK_3], ['c', 25, -97, 3, ORANGE], ['c', 35, -97, 3, GOLD], ['c', 45, -97, 3, TEAL],
      ['r', 26, -78, 34, 4, 2, TEAL_DEEP], ['r', 148, -78, 26, 4, 2, TEAL_DEEP], ['r', 26, -64, 22, 4, 2, TEAL_DEEP], ['r', 148, -64, 18, 4, 2, TEAL_DEEP],
      ['r', 26, -50, 30, 4, 2, TEAL_DEEP], ['r', 148, -50, 28, 4, 2, TEAL_DEEP], ['r', 26, -36, 18, 4, 2, TEAL_DEEP], ['r', 148, -36, 22, 4, 2, TEAL_DEEP],
      ['r', 80, -16, 40, 8, 0, GREY], ['r', 62, -8, 76, 8, 3, GREY], ['p', 'M100 -124L146 -106V-68Q146 -34 100 -14Q54 -34 54 -68V-106Z', BLUE],
      ['p', 'M100 -114L137 -99V-68Q137 -40 100 -24Z', BLUE_DEEP], ['r', 83, -74, 34, 28, 5, WHITE], ['p', 'M89 -74v-10a11 11 0 0122 0v10', null, WHITE, 5], ['c', 100, -61, 4, NAVY],
    ],
  },
  'card-payments': {
    label: 'Payments', wires: [8, -71, 172, -111], box: [5, 176, -112],
    words: ['card payments', 'payments', 'credit cards', 'credit card', 'debit cards', 'tap to pay'],
    industries: ['Credit Services', 'Consumer Finance'],
    symbols: ['V', 'MA', 'AFRM'],
    shapes: [
      ['r', 104, -112, 72, 112, 9, DARK_3], ['r', 113, -103, 54, 32, 4, NAVY], ['p', 'M128 -87l8 8l16 -16', null, TEAL, 5], ['r', 115, -60, 13, 9, 2.5, GREY],
      ['r', 115, -45, 13, 9, 2.5, GREY], ['r', 115, -30, 13, 9, 2.5, GREY], ['r', 133, -60, 13, 9, 2.5, GREY], ['r', 133, -45, 13, 9, 2.5, GREY], ['r', 133, -30, 13, 9, 2.5, GREY],
      ['r', 151, -60, 13, 9, 2.5, GREY], ['r', 151, -45, 13, 9, 2.5, GREY], ['r', 151, -30, 13, 9, 2.5, TEAL],
      ['g', 'rotate(-13 66 -50)', [['r', 10, -84, 104, 66, 8, BLUE], ['r', 10, -72, 104, 13, 0, NAVY], ['r', 22, -48, 18, 14, 3, GOLD], ['r', 48, -32, 54, 5, 2, BLUE_LIGHT]]],
    ],
  },
  'fast-food-and-coffee': {
    label: 'Restaurants', wires: [27, -77, 165, -131], box: [6, 194, -131],
    words: ['restaurants', 'fast food', 'coffee', 'eating out', 'burgers', 'pizza'],
    industries: ['Restaurants', 'Hotels, Restaurants & Leisure'],
    shapes: [
      ['r', 6, -7, 188, 7, 3, GREY], ['r', 18, -26, 96, 19, 8, BUN], ['r', 14, -40, 104, 14, 6, BEEF], ['p', 'M16 -42H116L100 -32L86 -42Z', GOLD], ['r', 12, -50, 108, 9, 4, GREEN],
      ['p', 'M18 -52Q18 -88 66 -88T114 -52Z', BUN], ['e', 46, -72, 3, 1.8, SEED], ['e', 62, -78, 3, 1.8, SEED], ['e', 80, -74, 3, 1.8, SEED], ['e', 92, -64, 3, 1.8, SEED],
      ['e', 36, -62, 3, 1.8, SEED], ['p', 'M134 -96H182L175 -7H141Z', WHITE], ['p', 'M137 -66H179L176 -34H140Z', BLUE], ['c', 158, -50, 8, WHITE], ['r', 130, -108, 56, 13, 4, GREY],
      ['p', 'M148 -116q-6 -8 0 -14M164 -116q-6 -8 0 -14', null, GREY_LIGHT, 3],
    ],
  },
  'packaged-food-and-snacks': {
    label: 'Packaged food', wires: [15, -117, 186, -96], box: [14, 194, -118],
    words: ['snacks', 'snack', 'packaged food', 'groceries', 'cereal', 'food prices', 'cocoa', 'candy'],
    industries: ['Packaged Foods', 'Confectioners', 'Food Products', 'Food Distribution', 'Packaging & Containers', 'Containers & Packaging'],
    symbols: ['SYY'],
    shapes: [
      ['r', 14, -118, 62, 118, 3, BLUE], ['p', 'M24 -46H66Q64 -18 45 -18T24 -46Z', WHITE], ['c', 36, -49, 5, GOLD], ['c', 46, -52, 5, ORANGE], ['c', 56, -49, 5, GOLD],
      ['r', 22, -106, 46, 16, 3, WHITE], ['r', 22, -82, 30, 5, 2, BLUE_LIGHT], ['r', 90, -68, 44, 68, 6, GREY_LIGHT], ['r', 90, -56, 44, 42, 0, ORANGE], ['c', 112, -35, 12, WHITE],
      ['p', 'M90 -62H134', null, GREY, 2], ['p', 'M148 0L144 -88L152 -96H186L194 -88L190 0Z', GOLD], ['p', 'M146 -84H192M148 -8H190', null, GOLD_DEEP, 3],
      ['p', 'M150 -60L188 -44L187 -24L151 -40Z', BLUE_DEEP],
    ],
  },
  'factory-automation': {
    label: 'Factory robots', wires: [25, -82, 183, -46], box: [14, 196, -123],
    words: ['factories', 'factory', 'robots', 'robot', 'automation', 'manufacturing'],
    industries: ['Specialty Industrial Machinery', 'Machinery', 'Industrial Distribution', 'Conglomerates', 'Industrial Conglomerates', 'Metal Fabrication', 'Tools & Accessories'],
    shapes: [
      ['r', 14, -18, 60, 18, 4, DARK_3], ['p', 'M44 -18L30 -74L94 -114L126 -82', null, BLUE, 14], ['c', 44, -20, 9, WHITE], ['c', 30, -74, 9, WHITE], ['c', 94, -114, 9, WHITE],
      ['p', 'M126 -82V-70M114 -56V-70H138V-56', null, GREY_LIGHT, 5], ['r', 82, -22, 114, 11, 5.5, GREY], ['c', 92, -16.5, 3, NIGHT], ['c', 112, -16.5, 3, NIGHT],
      ['c', 132, -16.5, 3, NIGHT], ['c', 152, -16.5, 3, NIGHT], ['c', 172, -16.5, 3, NIGHT], ['c', 186, -16.5, 3, NIGHT], ['p', 'M96 -11V0M182 -11V0', null, GREY, 5],
      ['r', 112, -52, 28, 30, 2, WOOD], ['r', 122, -52, 7, 30, 0, WOOD_LIGHT], ['r', 158, -46, 26, 24, 2, WOOD], ['r', 168, -46, 6, 24, 0, WOOD_LIGHT],
    ],
  },
  'data-center-electricity': {
    label: 'Power plants', wires: [9, -63, 185, -124], box: [8, 189, -147],
    words: ['electricity demand', 'power plants', 'power plant', 'gas turbines', 'generators', 'electricity', 'power demand'],
    industries: ['Utilities - Independent Power Producers', 'Independent Power and Renewable Electricity Producers', 'Utilities - Diversified', 'Multi-Utilities'],
    shapes: [
      ['r', 8, -62, 104, 62, 3, DARK_3], ['p', 'M8 -62L34 -80V-62L60 -80V-62L86 -80V-62L112 -80V-62Z', DARK_2], ['c', 42, -30, 21, NAVY, GREY, 4],
      ['g', 'rotate(0 42 -30)', [['p', 'M42 -47V-13', null, GREY_LIGHT, 5]]], ['g', 'rotate(60 42 -30)', [['p', 'M42 -47V-13', null, GREY_LIGHT, 5]]],
      ['g', 'rotate(120 42 -30)', [['p', 'M42 -47V-13', null, GREY_LIGHT, 5]]], ['c', 42, -30, 5, WHITE], ['p', 'M92 -52L78 -28H90L84 -8L104 -36H92L98 -52Z', GOLD],
      ['r', 128, -124, 18, 124, 2, GREY], ['r', 158, -104, 18, 104, 2, GREY], ['r', 128, -108, 18, 9, 0, BLUE], ['r', 158, -88, 18, 9, 0, BLUE], ['c', 141, -131, 7, GREY_LIGHT],
      ['c', 152, -138, 9, GREY_LIGHT], ['c', 171, -111, 6, GREY_LIGHT], ['c', 181, -117, 8, GREY_LIGHT], ['p', 'M112 -20H128', null, GREY_LIGHT, 5],
    ],
  },
  'streaming-video': {
    label: 'Shows and movies', wires: [17, -121, 182, -121], box: [14, 188, -122],
    words: ['streaming', 'tv shows', 'movies', 'television', 'video'],
    industries: ['Entertainment', 'Broadcasting', 'Media', 'Publishing'],
    shapes: [
      ['r', 14, -122, 172, 100, 8, DARK_3], ['r', 21, -115, 158, 86, 4, NAVY], ['p', 'M86 -94L122 -72L86 -50Z', WHITE], ['r', 33, -40, 134, 4, 2, DARK_3],
      ['r', 33, -40, 62, 4, 2, TEAL], ['c', 95, -38, 5, WHITE], ['p', 'M80 -22L70 0M120 -22L130 0', null, GREY, 6], ['r', 150, -9, 38, 9, 4, DARK_3], ['c', 159, -4.5, 2, ORANGE],
    ],
  },
  'business-software': {
    label: 'Business software', wires: [31, -115, 168, -115], box: [8, 192, -116],
    words: ['business software', 'software'],
    industries: ['Software - Application', 'Software - Infrastructure', 'Software', 'Information Technology Services', 'IT Services', 'Health Information Services'],
    shapes: [
      ['r', 28, -116, 144, 98, 8, DARK_3], ['r', 36, -108, 128, 82, 4, NAVY], ['r', 44, -100, 34, 30, 3, TEAL_DEEP], ['p', 'M48 -78l8 -9l7 5l10 -13', null, TEAL, 3],
      ['r', 90, -84, 9, 14, 2, BLUE], ['r', 104, -92, 9, 22, 2, BLUE], ['r', 118, -88, 9, 18, 2, BLUE], ['r', 132, -100, 9, 30, 2, BLUE_LIGHT], ['r', 146, -96, 9, 26, 2, BLUE],
      ['r', 44, -60, 112, 5, 2, DARK_3], ['r', 44, -50, 86, 5, 2, DARK_3], ['r', 44, -40, 98, 5, 2, DARK_3], ['p', 'M8 -18H192L184 -4Q182 0 176 0H24Q18 0 16 -4Z', GREY],
      ['r', 82, -18, 36, 5, 2, DARK_2],
    ],
  },
  'banking-and-lending': {
    label: 'Banks', wires: [21, -123, 142, -123], box: [18, 199, -124],
    words: ['banks', 'bank', 'loans', 'lending', 'interest rates', 'deposits', 'borrowing'],
    industries: ['Banks - Regional', 'Banks - Diversified', 'Banks', 'Mortgage Finance', 'REIT - Mortgage'],
    shapes: [
      ['r', 18, -124, 128, 118, 8, DARK_2], ['r', 26, -6, 16, 6, 3, GREY], ['r', 122, -6, 16, 6, 3, GREY], ['c', 82, -65, 46, DARK_3, GREY, 5], ['c', 82, -65, 34, null, GREY, 2],
      ['g', 'rotate(0 82 -65)', [['p', 'M82 -88V-42', null, BLUE, 7]]], ['g', 'rotate(60 82 -65)', [['p', 'M82 -88V-42', null, BLUE, 7]]],
      ['g', 'rotate(120 82 -65)', [['p', 'M82 -88V-42', null, BLUE, 7]]], ['c', 82, -65, 10, WHITE], ['g', 'rotate(0 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]],
      ['g', 'rotate(45 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]], ['g', 'rotate(90 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]],
      ['g', 'rotate(135 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]], ['g', 'rotate(180 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]],
      ['g', 'rotate(225 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]], ['g', 'rotate(270 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]],
      ['g', 'rotate(315 82 -65)', [['c', 82, -105, 2.6, GREY_LIGHT]]], ['e', 168, -6, 21, 6, GOLD], ['e', 168, -16, 21, 6, GOLD_DEEP], ['e', 168, -26, 21, 6, GOLD],
      ['e', 168, -36, 21, 6, GOLD_DEEP], ['e', 168, -46, 21, 6, GOLD], ['e', 190, -4, 9, 4, GOLD_DEEP], ['e', 190, -12, 9, 4, GOLD],
    ],
  },
  'fuel-refining': {
    label: 'Refineries', wires: [17, -112, 89, -141], box: [14, 188, -142],
    words: ['refineries', 'refining', 'gasoline', 'diesel', 'jet fuel', 'fuel'],
    industries: ['Oil & Gas Refining & Marketing'],
    symbols: ['MPC', 'PSX', 'VLO'],
    shapes: [
      ['r', 14, -114, 24, 114, 10, GREY], ['r', 14, -90, 24, 6, 0, DARK_2], ['r', 14, -60, 24, 6, 0, DARK_2], ['r', 50, -88, 22, 88, 9, DARK_3],
      ['p', 'M38 -74H50M38 -30H50M72 -60H88V-20M72 -20H104', null, GREY_LIGHT, 4], ['r', 84, -120, 8, 82, 2, GREY], ['p', 'M88 -142q-12 12 -4 22h8q9 -10 -4 -22z', ORANGE],
      ['r', 104, -54, 84, 54, 6, DARK_3], ['r', 104, -40, 84, 9, 0, BLUE], ['e', 146, -54, 42, 8, GREY],
      ['p', 'M176 -46V0M182 -46V0M176 -34h6M176 -22h6M176 -10h6', null, GREY_LIGHT, 2],
    ],
  },
  'supermarkets-and-discount-stores': {
    label: 'Stores', wires: [14, -84, 186, -84], box: [14, 186, -112],
    words: ['supermarkets', 'grocery stores', 'stores', 'shoppers', 'discount stores', 'retailers'],
    industries: ['Discount Stores', 'Grocery Stores', 'Specialty Retail', 'Department Stores', 'REIT - Retail', 'Retail REITs', 'Consumer Staples Distribution & Retail'],
    shapes: [
      ['r', 14, -84, 172, 84, 3, DARK_2], ['r', 56, -112, 88, 30, 5, BLUE], ['r', 70, -100, 60, 6, 3, WHITE], ['p', 'M14 -84h21.5v18a10.7 10.7 0 01-21.5 0z', BLUE],
      ['p', 'M35.5 -84h21.5v18a10.7 10.7 0 01-21.5 0z', WHITE], ['p', 'M57 -84h21.5v18a10.7 10.7 0 01-21.5 0z', BLUE], ['p', 'M78.5 -84h21.5v18a10.7 10.7 0 01-21.5 0z', WHITE],
      ['p', 'M100 -84h21.5v18a10.7 10.7 0 01-21.5 0z', BLUE], ['p', 'M121.5 -84h21.5v18a10.7 10.7 0 01-21.5 0z', WHITE], ['p', 'M143 -84h21.5v18a10.7 10.7 0 01-21.5 0z', BLUE],
      ['p', 'M164.5 -84h21.5v18a10.7 10.7 0 01-21.5 0z', WHITE], ['r', 26, -46, 52, 36, 3, TEAL_DEEP], ['r', 32, -34, 12, 24, 2, TEAL, 0.5], ['r', 48, -28, 10, 18, 2, GOLD],
      ['r', 62, -38, 10, 28, 2, ORANGE], ['r', 88, -50, 32, 50, 2, NAVY], ['p', 'M104 -50V0', null, GREY, 2], ['p', 'M130 -44h8l8 26h30l6 -20H142', null, GREY_LIGHT, 4],
      ['c', 150, -8, 5, NIGHT, GREY_LIGHT, 3], ['c', 172, -8, 5, NIGHT, GREY_LIGHT, 3],
    ],
  },
  'electric-grid-equipment': {
    label: 'Grid equipment', wires: [46, -112, 179, -114], box: [20, 202, -117],
    words: ['transformers', 'transformer', 'grid equipment', 'electric grid', 'power grid', 'the grid'],
    industries: ['Electrical Equipment & Parts', 'Electrical Equipment'],
    shapes: [
      ['r', 20, -8, 120, 8, 3, GREY], ['r', 28, -70, 104, 62, 5, DARK_3], ['r', 36, -60, 6, 42, 2, GREY], ['r', 49.5, -60, 6, 42, 2, GREY], ['r', 63, -60, 6, 42, 2, GREY],
      ['r', 76.5, -60, 6, 42, 2, GREY], ['r', 90, -60, 6, 42, 2, GREY], ['r', 103.5, -60, 6, 42, 2, GREY], ['r', 117, -60, 6, 42, 2, GREY], ['r', 45, -104, 6, 36, 3, GREY_LIGHT],
      ['r', 39, -100, 18, 4, 2, BLUE], ['r', 39, -92, 18, 4, 2, BLUE], ['r', 39, -84, 18, 4, 2, BLUE], ['r', 39, -76, 18, 4, 2, BLUE], ['c', 48, -108, 4.5, TEAL],
      ['r', 77, -104, 6, 36, 3, GREY_LIGHT], ['r', 71, -100, 18, 4, 2, BLUE], ['r', 71, -92, 18, 4, 2, BLUE], ['r', 71, -84, 18, 4, 2, BLUE], ['r', 71, -76, 18, 4, 2, BLUE],
      ['c', 80, -108, 4.5, TEAL], ['r', 109, -104, 6, 36, 3, GREY_LIGHT], ['r', 103, -100, 18, 4, 2, BLUE], ['r', 103, -92, 18, 4, 2, BLUE], ['r', 103, -84, 18, 4, 2, BLUE],
      ['r', 103, -76, 18, 4, 2, BLUE], ['c', 112, -108, 4.5, TEAL], ['p', 'M48 -108Q64 -98 80 -108T112 -108Q136 -120 162 -112', null, TEAL, 3],
      ['p', 'M146 0V-112H178M162 -112V0', null, GREY, 5], ['p', 'M184 -34L166 -6H202Z', GOLD], ['p', 'M185 -25l-5 9h8l-5 8', null, NAVY, 2.4],
    ],
  },
  'electric-utilities': {
    label: 'Power lines', wires: [11, -115, 188, -115], box: [7, 189, -133],
    words: ['electric power companies', 'power companies', 'power lines', 'power line', 'electric utilities', 'utilities', 'transmission lines'],
    industries: ['Utilities - Regulated Electric', 'Electric Utilities'],
    shapes: [
      ['g', 'translate(44 0) scale(1)', [['p', 'M-20 0L-6 -92L-5 -132H5L6 -92L20 0M-15 -34L11 -62M15 -34L-11 -62M-18 -14L15 -34M18 -14L-15 -34M-9 -74L6 -92M9 -74L-6 -92M-32 -114H32L5 -127M-32 -114L-5 -127M-25 -94H25', null, GREY, 2.8], ['p', 'M-32 -114v7M32 -114v7', null, TEAL, 2.8]]],
      ['g', 'translate(156 0) scale(1)', [['p', 'M-20 0L-6 -92L-5 -132H5L6 -92L20 0M-15 -34L11 -62M15 -34L-11 -62M-18 -14L15 -34M18 -14L-15 -34M-9 -74L6 -92M9 -74L-6 -92M-32 -114H32L5 -127M-32 -114L-5 -127M-25 -94H25', null, GREY, 2.8], ['p', 'M-32 -114v7M32 -114v7', null, TEAL, 2.8]]],
      ['p', 'M76 -107Q100 -92 124 -107M8 -107Q10 -107 12 -107M69 -94Q100 -80 131 -94', null, TEAL, 2.6],
    ],
  },
  'apartments-and-senior-housing': {
    label: 'Apartments', wires: [21, -128, 178, -87], box: [20, 204, -134],
    words: ['apartments', 'renters', 'rent', 'senior housing', 'retirement homes'],
    industries: ['REIT - Residential', 'Residential REITs', 'REIT - Healthcare Facilities', 'Real Estate - Diversified', 'REIT - Diversified', 'Diversified REITs'],
    shapes: [
      ['r', 20, -128, 80, 128, 4, DARK_3], ['r', 30, -118, 11, 11, 1.5, GOLD, 0.9], ['r', 30, -100, 11, 11, 1.5, NAVY], ['r', 30, -82, 11, 11, 1.5, NAVY],
      ['r', 30, -64, 11, 11, 1.5, GOLD, 0.9], ['r', 30, -46, 11, 11, 1.5, NAVY], ['r', 47, -118, 11, 11, 1.5, NAVY], ['r', 47, -100, 11, 11, 1.5, GOLD, 0.9],
      ['r', 47, -82, 11, 11, 1.5, NAVY], ['r', 47, -64, 11, 11, 1.5, GOLD, 0.9], ['r', 47, -46, 11, 11, 1.5, NAVY], ['r', 64, -118, 11, 11, 1.5, NAVY],
      ['r', 64, -100, 11, 11, 1.5, NAVY], ['r', 64, -82, 11, 11, 1.5, GOLD, 0.9], ['r', 64, -64, 11, 11, 1.5, NAVY], ['r', 64, -46, 11, 11, 1.5, GOLD, 0.9],
      ['r', 81, -118, 11, 11, 1.5, GOLD, 0.9], ['r', 81, -100, 11, 11, 1.5, NAVY], ['r', 81, -82, 11, 11, 1.5, GOLD, 0.9], ['r', 81, -64, 11, 11, 1.5, NAVY],
      ['r', 81, -46, 11, 11, 1.5, NAVY], ['r', 50, -18, 20, 18, 3, NAVY], ['r', 106, -88, 74, 88, 4, DARK_2], ['r', 115, -78, 13, 11, 1.5, TEAL, 0.9],
      ['r', 115, -59, 13, 11, 1.5, NAVY], ['r', 115, -40, 13, 11, 1.5, NAVY], ['r', 136, -78, 13, 11, 1.5, NAVY], ['r', 136, -59, 13, 11, 1.5, TEAL, 0.9],
      ['r', 136, -40, 13, 11, 1.5, NAVY], ['r', 157, -78, 13, 11, 1.5, NAVY], ['r', 157, -59, 13, 11, 1.5, NAVY], ['r', 157, -40, 13, 11, 1.5, TEAL, 0.9],
      ['r', 134, -16, 18, 16, 3, NAVY], ['p', 'M100 -128L60 -134L20 -128Z', GREY], ['p', 'M190 0V-24', null, WOOD, 5], ['c', 190, -36, 14, GREEN],
    ],
  },
  'chip-making-equipment': {
    label: 'Chip-making machines', wires: [13, -99, 183, -64], box: [10, 196, -100],
    words: ['equipment used to make computer chips', 'make computer chips', 'chip machines', 'chipmaking machines', 'chip-making machines', 'chip equipment'],
    industries: ['Semiconductor Equipment & Materials'],
    symbols: ['AMAT', 'KLAC', 'LRCX'],
    shapes: [
      ['r', 10, -100, 118, 100, 7, WHITE], ['r', 10, -100, 118, 16, 7, GREY_LIGHT], ['r', 20, -74, 66, 48, 4, NAVY], ['p', 'M53 -74V-54', null, GREY_LIGHT, 7],
      ['p', 'M46 -54H60L56 -46H50Z', BLUE], ['p', 'M53 -46L38 -32H68Z', TEAL, null, null, 0.55], ['r', 32, -32, 42, 4, 3, TEAL], ['r', 94, -72, 26, 16, 3, NAVY],
      ['r', 98, -67, 14, 2.5, 1, TEAL], ['r', 98, -62, 9, 2.5, 1, TEAL], ['c', 101, -46, 3.4, TEAL], ['c', 112, -46, 3.4, ORANGE], ['r', 18, -6, 18, 6, 3, GREY],
      ['r', 102, -6, 18, 6, 3, GREY], ['c', 160, -36, 35, DARK_3, TEAL, 3], ['p', 'M160 -70V-2M126 -36H194M143 -65V-7M177 -65V-7M131 -53H189M131 -19H189', null, TEAL, 1.4, 0.7],
      ['p', 'M134 -58a34 34 0 0122 -12', null, BLUE_LIGHT, 4],
    ],
  },
  'health-insurance': {
    label: 'Health plans', wires: [23, -117, 182, -84], box: [20, 188, -126],
    words: ['health insurance', 'health insurers', 'health plans', 'medicare', 'medicaid'],
    industries: ['Healthcare Plans', 'Health Care Providers & Services'],
    shapes: [
      ['r', 20, -118, 92, 118, 8, DARK_3], ['r', 29, -106, 74, 98, 3, WHITE], ['r', 48, -126, 36, 16, 5, GREY], ['r', 38, -90, 36, 5, 2, BLUE],
      ['p', 'M39 -72l3 3l6 -7', null, GREEN, 3], ['r', 54, -73, 40, 4, 2, GREY_LIGHT], ['p', 'M39 -56l3 3l6 -7', null, GREEN, 3], ['r', 54, -57, 32, 4, 2, GREY_LIGHT],
      ['p', 'M39 -40l3 3l6 -7', null, GREEN, 3], ['r', 54, -41, 38, 4, 2, GREY_LIGHT], ['p', 'M39 -24l3 3l6 -7', null, GREEN, 3], ['r', 54, -25, 26, 4, 2, GREY_LIGHT],
      ['g', 'translate(152 -52) scale(2.55)', [['p', 'M0 14C-20 0 -16 -14 -7 -14Q-2 -14 0 -8Q2 -14 7 -14C16 -14 20 0 0 14Z', BLUE]]],
      ['p', 'M152 -76V-36M132 -56H172', null, WHITE, 9],
    ],
  },
  'oil-and-gas-pipelines': {
    label: 'Pipelines', wires: [0, -57, 200, -57], box: [0, 200, -119],
    words: ['pipelines', 'pipeline', 'lng', 'gas exports'],
    industries: ['Oil & Gas Midstream', 'Utilities - Regulated Gas'],
    symbols: ['KMI', 'OKE', 'TRGP', 'WMB'],
    shapes: [
      ['p', 'M30 0L38 -26H54L62 0ZM138 0L146 -26H162L170 0Z', DARK_3], ['p', 'M0 -44H200', null, GREY, 26, null, 'butt'], ['p', 'M0 -51H200', null, GREY_LIGHT, 4, 0.5, 'butt'],
      ['r', 20, -62, 9, 36, 2, GREY_LIGHT], ['r', 74, -62, 9, 36, 2, GREY_LIGHT], ['r', 118, -62, 9, 36, 2, GREY_LIGHT], ['r', 176, -62, 9, 36, 2, GREY_LIGHT],
      ['r', 92, -84, 17, 28, 3, BLUE], ['p', 'M100 -84V-104', null, GREY_LIGHT, 6], ['e', 100, -108, 25, 8, null, ORANGE, 6], ['c', 48, -72, 11, WHITE, GREY, 3],
      ['p', 'M48 -72l5 -5', null, ORANGE, 2.6], ['p', 'M48 -61V-56', null, GREY, 4],
    ],
  },
  'cars-and-electric-vehicles': {
    label: 'Cars', wires: [10, -45, 193, -87], box: [5, 196, -88],
    words: ['electric cars', 'electric vehicles', 'evs', 'pickup trucks', 'cars', 'car', 'automakers', 'carmakers'],
    industries: ['Auto Manufacturers', 'Auto Parts', 'Auto & Truck Dealerships', 'Automobiles', 'Recreational Vehicles'],
    symbols: ['AZO', 'ORLY'],
    shapes: [
      ['p', 'M6 -16V-38Q8 -48 26 -50L52 -76Q58 -82 68 -82H104Q114 -82 121 -75L142 -52Q160 -50 163 -36V-16Z', BLUE],
      ['p', 'M42 -51L60 -70Q63 -73 69 -73H79V-51ZM87 -73H102Q109 -73 113 -69L129 -51H87Z', NAVY], ['p', 'M83 -48V-20M92 -40H102', null, BLUE_DEEP, 3], ['r', 154, -40, 10, 8, 2, GOLD],
      ['r', 5, -38, 8, 8, 2, ORANGE], ['c', 40, -15, 14, NIGHT, GREY, 6], ['c', 130, -15, 14, NIGHT, GREY, 6], ['r', 174, -88, 22, 88, 5, DARK_3], ['r', 178, -80, 14, 20, 2, NAVY],
      ['p', 'M187 -78l-5 8h6l-4 7', null, TEAL, 2.4], ['p', 'M174 -44Q166 -44 166 -34', null, TEAL, 3.4],
    ],
  },
  'railroads-and-delivery': {
    label: 'Railroads', wires: [17, -85, 166, -102], box: [-2, 202, -104],
    words: ['railroads', 'railroad', 'trains', 'freight', 'rail'],
    industries: ['Railroads', 'Ground Transportation'],
    shapes: [
      ['p', 'M0 -2H200', null, GREY, 4], ['p', 'M10 -14H190V-24H10Z', DARK_3], ['p', 'M14 -24V-78Q14 -86 22 -86H128V-104H160Q168 -104 170 -96L180 -56Q190 -52 190 -40V-24Z', BLUE],
      ['p', 'M136 -96H158Q162 -96 163 -92L170 -66H136Z', NAVY], ['r', 14, -46, 176, 8, 0, GOLD], ['r', 30, -74, 14, 18, 2, BLUE_DEEP], ['r', 52, -74, 14, 18, 2, BLUE_DEEP],
      ['r', 74, -74, 14, 18, 2, BLUE_DEEP], ['r', 96, -74, 14, 18, 2, BLUE_DEEP], ['r', 40, -96, 24, 10, 2, GREY], ['c', 30, -12, 9, NIGHT, GREY, 4],
      ['c', 56, -12, 9, NIGHT, GREY, 4], ['c', 82, -12, 9, NIGHT, GREY, 4], ['c', 122, -12, 9, NIGHT, GREY, 4], ['c', 148, -12, 9, NIGHT, GREY, 4], ['c', 174, -12, 9, NIGHT, GREY, 4],
      ['c', 186, -52, 4, GOLD],
    ],
  },
  'copper-gold-and-steel': {
    label: 'Mining and metals', wires: [8, -84, 178, -95], box: [8, 180, -109],
    words: ['copper', 'gold', 'steel', 'mines', 'mining', 'metals', 'silver', 'aluminum', 'coal'],
    industries: [
      'Gold', 'Silver', 'Copper', 'Steel', 'Aluminum', 'Other Industrial Metals & Mining', 'Other Precious Metals & Mining', 'Coking Coal', 'Thermal Coal', 'Metals & Mining',
    ],
    shapes: [
      ['c', 48, -84, 14, WOOD], ['c', 70, -92, 17, GOLD_DEEP], ['c', 94, -86, 15, WOOD], ['c', 112, -80, 11, GREY], ['c', 32, -78, 10, GREY], ['p', 'M8 -84H132L116 -36H40Z', GOLD],
      ['p', 'M34 -84L50 -38M62 -84L68 -38M92 -84L88 -38', null, GOLD_DEEP, 4], ['p', 'M118 -30V-84H166L176 -56V-30Z', GOLD_DEEP], ['p', 'M136 -76H160L167 -56H136Z', NAVY],
      ['p', 'M112 -92H176', null, GOLD, 7], ['r', 30, -38, 150, 10, 3, DARK_3], ['c', 62, -23, 20, NIGHT, GREY, 8], ['c', 62, -23, 6, GOLD], ['c', 152, -23, 20, NIGHT, GREY, 8],
      ['c', 152, -23, 6, GOLD],
    ],
  },
  'warehouses-and-self-storage': {
    label: 'Warehouses', wires: [1, -82, 199, -82], box: [0, 200, -118],
    words: ['warehouses', 'warehouse', 'warehouse space', 'storage units', 'self-storage'],
    industries: ['REIT - Industrial'],
    symbols: ['EXR', 'PSA', 'PLD'],
    shapes: [
      ['r', 8, -84, 184, 84, 2, DARK_2], ['p', 'M2 -80L100 -116L198 -80Z', DARK_3], ['p', 'M2 -80L100 -116L198 -80', null, GREY, 4], ['r', 22, -54, 42, 54, 2, GREY],
      ['p', 'M22 -44H64', null, DARK_2, 2], ['p', 'M22 -34H64', null, DARK_2, 2], ['p', 'M22 -24H64', null, DARK_2, 2], ['p', 'M22 -14H64', null, DARK_2, 2],
      ['p', 'M22 -4H64', null, DARK_2, 2], ['r', 80, -54, 42, 54, 2, NAVY], ['r', 138, -54, 42, 54, 2, GREY], ['p', 'M138 -44H180', null, DARK_2, 2],
      ['p', 'M138 -34H180', null, DARK_2, 2], ['p', 'M138 -24H180', null, DARK_2, 2], ['p', 'M138 -14H180', null, DARK_2, 2], ['p', 'M138 -4H180', null, DARK_2, 2],
      ['r', 86, -24, 16, 24, 1, WOOD], ['r', 104, -18, 14, 18, 1, WOOD_LIGHT], ['r', 88, -40, 14, 15, 1, WOOD_LIGHT], ['r', 84, -100, 32, 11, 3, BLUE], ['c', 43, -66, 3, GOLD],
      ['c', 159, -66, 3, GOLD],
    ],
  },
  'biotech-labs': {
    label: 'New treatments', wires: [36, -117, 182, -128], box: [10, 183, -129],
    words: ['biotech', 'gene therapy', 'cancer', 'vaccines', 'vaccine', 'clinical trials', 'treatments', 'treatment'],
    industries: ['Biotechnology'],
    shapes: [
      ['p', 'M44 -112V-72L14 -14Q8 0 24 0H98Q114 0 108 -14L78 -72V-112Z', DARK_2, GREY_LIGHT, 4], ['p', 'M36 -48H86L106 -13Q110 -4 98 -4H24Q12 -4 16 -13Z', TEAL, null, null, 0.75],
      ['c', 52, -26, 5, WHITE], ['c', 72, -34, 3.6, WHITE], ['c', 66, -16, 3, WHITE], ['p', 'M38 -114H84', null, GREY_LIGHT, 7], ['p', 'M142 -114H170', null, GREY, 3.4],
      ['p', 'M131 -93H181', null, GREY, 3.4], ['p', 'M142 -72H170', null, GREY, 3.4], ['p', 'M142 -51H170', null, GREY, 3.4], ['p', 'M131 -30H181', null, GREY, 3.4],
      ['p', 'M142 -9H170', null, GREY, 3.4], ['p', 'M132 -126C132 -98 180 -92 180 -62S132 -28 132 0', null, BLUE, 6],
      ['p', 'M180 -126C180 -98 132 -92 132 -62S180 -28 180 0', null, GOLD, 6],
    ],
  },
  airplanes: {
    label: 'Airplanes', wires: [13, -65, 192, -118], box: [-1, 201, -118],
    words: ['airlines', 'airline', 'planes', 'air travel', 'flights', 'jets', 'aircraft', 'airports'],
    industries: ['Airlines', 'Aerospace & Defense', 'Airports & Air Services'],
    shapes: [
      ['p', 'M0 -1H200', null, GREY, 3], ['p', 'M62 -40V-12M118 -40V-12', null, GREY, 5], ['c', 62, -8, 7, NIGHT, GREY_LIGHT, 4], ['c', 118, -8, 7, NIGHT, GREY_LIGHT, 4],
      ['p', 'M4 -52Q14 -74 48 -76H146L172 -118H192L184 -66Q180 -40 150 -40H34Q8 -40 4 -52Z', WHITE], ['p', 'M172 -118H192L186 -78L150 -76Z', BLUE],
      ['p', 'M14 -62Q20 -70 34 -71V-60Z', NAVY], ['r', 46, -68, 6, 8, 3, BLUE_DEEP], ['r', 58, -68, 6, 8, 3, BLUE_DEEP], ['r', 70, -68, 6, 8, 3, BLUE_DEEP],
      ['r', 82, -68, 6, 8, 3, BLUE_DEEP], ['r', 94, -68, 6, 8, 3, BLUE_DEEP], ['r', 106, -68, 6, 8, 3, BLUE_DEEP], ['r', 118, -68, 6, 8, 3, BLUE_DEEP],
      ['r', 130, -68, 6, 8, 3, BLUE_DEEP], ['r', 142, -68, 6, 8, 3, BLUE_DEEP], ['p', 'M72 -52H122L150 -26H132Z', GREY_LIGHT], ['r', 88, -40, 30, 14, 7, BLUE],
      ['p', 'M6 -50H182', null, BLUE, 3],
    ],
  },
  hospitals: {
    label: 'Hospitals', wires: [13, -85, 187, -85], box: [12, 188, -128],
    words: ['hospitals', 'hospital', 'clinics', 'doctors', 'nurses'],
    industries: ['Medical Care Facilities'],
    shapes: [
      ['r', 12, -86, 176, 86, 3, DARK_2], ['r', 56, -128, 88, 128, 4, DARK_3], ['r', 80, -118, 40, 40, 6, WHITE], ['p', 'M100 -112V-84M86 -98H114', null, BLUE, 10],
      ['r', 20, -76, 10, 10, 1.5, TEAL, 0.9], ['r', 20, -58, 10, 10, 1.5, NAVY], ['r', 20, -40, 10, 10, 1.5, NAVY], ['r', 20, -22, 10, 10, 1.5, TEAL, 0.9],
      ['r', 37, -76, 10, 10, 1.5, NAVY], ['r', 37, -58, 10, 10, 1.5, TEAL, 0.9], ['r', 37, -40, 10, 10, 1.5, NAVY], ['r', 37, -22, 10, 10, 1.5, TEAL, 0.9],
      ['r', 154, -76, 10, 10, 1.5, TEAL, 0.9], ['r', 154, -58, 10, 10, 1.5, NAVY], ['r', 154, -40, 10, 10, 1.5, NAVY], ['r', 154, -22, 10, 10, 1.5, TEAL, 0.9],
      ['r', 171, -76, 10, 10, 1.5, NAVY], ['r', 171, -58, 10, 10, 1.5, TEAL, 0.9], ['r', 171, -40, 10, 10, 1.5, NAVY], ['r', 171, -22, 10, 10, 1.5, TEAL, 0.9],
      ['r', 66, -64, 9, 10, 1.5, GOLD, 0.9], ['r', 80, -64, 9, 10, 1.5, NAVY], ['r', 111, -64, 9, 10, 1.5, GOLD, 0.9], ['r', 125, -64, 9, 10, 1.5, NAVY],
      ['r', 82, -34, 36, 34, 2, NAVY], ['p', 'M100 -34V0', null, GREY, 2], ['r', 74, -42, 52, 8, 2, BLUE],
    ],
  },
  insurance: {
    label: 'Insurance', wires: [29, -104, 171, -104], box: [10, 190, -136],
    words: ['insurance', 'insurers', 'insurance premiums'],
    industries: [
      'Insurance - Property & Casualty', 'Insurance - Life', 'Insurance - Diversified', 'Insurance - Specialty', 'Insurance - Reinsurance', 'Insurance Brokers', 'Insurance',
    ],
    symbols: ['BRK-B', 'BRK.B'],
    shapes: [
      ['p', 'M100 -124V-134', null, GREY, 5], ['p', 'M10 -66A90 62 0 01190 -66Q175 -80 160 -66Q145 -80 130 -66Q115 -80 100 -66Q85 -80 70 -66Q55 -80 40 -66Q25 -80 10 -66Z', BLUE],
      ['p', 'M100 -128Q58 -104 40 -66Q55 -80 70 -66Q80 -108 100 -128ZM100 -128Q120 -108 130 -66Q145 -80 160 -66Q142 -104 100 -128Z', BLUE_LIGHT],
      ['p', 'M100 -70V-14a10 10 0 0020 0', null, GREY_LIGHT, 5], ['r', 22, -32, 52, 32, 3, DARK_3], ['p', 'M14 -30L48 -56L82 -30Z', ORANGE], ['r', 42, -20, 13, 20, 3, NAVY],
      ['p', 'M132 -8V-18L142 -20L150 -31H168L177 -20L190 -17V-8Z', GOLD], ['c', 147, -7, 7, NIGHT, GREY, 4], ['c', 176, -7, 7, NIGHT, GREY, 4],
    ],
  },
  'hotels-and-travel': {
    label: 'Hotels and travel', wires: [72, -137, 116, -137], box: [0, 192, -138],
    words: ['travel', 'hotels', 'tourists', 'vacations', 'cruises', 'casinos'],
    industries: ['Resorts & Casinos', 'Travel Services', 'Lodging', 'Leisure', 'REIT - Hotel & Motel'],
    symbols: ['BKNG', 'MAR', 'VICI'],
    shapes: [
      ['r', 56, -124, 76, 124, 4, DARK_3], ['r', 66, -108, 9, 9, 1.5, GOLD, 0.9], ['r', 66, -92, 9, 9, 1.5, NAVY], ['r', 66, -76, 9, 9, 1.5, NAVY],
      ['r', 66, -60, 9, 9, 1.5, GOLD, 0.9], ['r', 66, -44, 9, 9, 1.5, NAVY], ['r', 66, -28, 9, 9, 1.5, GOLD, 0.9], ['r', 81, -108, 9, 9, 1.5, NAVY],
      ['r', 81, -92, 9, 9, 1.5, GOLD, 0.9], ['r', 81, -76, 9, 9, 1.5, NAVY], ['r', 81, -60, 9, 9, 1.5, GOLD, 0.9], ['r', 81, -44, 9, 9, 1.5, NAVY], ['r', 81, -28, 9, 9, 1.5, NAVY],
      ['r', 96, -108, 9, 9, 1.5, NAVY], ['r', 96, -92, 9, 9, 1.5, NAVY], ['r', 96, -76, 9, 9, 1.5, GOLD, 0.9], ['r', 96, -60, 9, 9, 1.5, NAVY], ['r', 96, -44, 9, 9, 1.5, GOLD, 0.9],
      ['r', 96, -28, 9, 9, 1.5, NAVY], ['r', 111, -108, 9, 9, 1.5, GOLD, 0.9], ['r', 111, -92, 9, 9, 1.5, NAVY], ['r', 111, -76, 9, 9, 1.5, GOLD, 0.9],
      ['r', 111, -60, 9, 9, 1.5, NAVY], ['r', 111, -44, 9, 9, 1.5, NAVY], ['r', 111, -28, 9, 9, 1.5, GOLD, 0.9], ['r', 70, -138, 48, 16, 4, BLUE], ['r', 78, -132, 32, 4, 2, WHITE],
      ['r', 82, -12, 24, 12, 3, NAVY], ['p', 'M30 0Q24 -40 34 -70', null, WOOD, 7],
      ['p', 'M34 -72Q10 -92 0 -62Q16 -76 34 -72Q14 -66 10 -42Q22 -62 34 -72Q40 -96 62 -88Q46 -82 34 -72Q58 -72 60 -48Q50 -64 34 -72Z', GREEN], ['r', 144, -52, 48, 46, 6, ORANGE],
      ['p', 'M156 -52V-6M180 -52V-6', null, ORANGE_DEEP, 4], ['p', 'M158 -52V-66H178V-52', null, GREY_LIGHT, 4], ['c', 154, -4, 4, GREY], ['c', 182, -4, 4, GREY],
    ],
  },
  'building-crews': {
    label: 'Building crews', wires: [-6, -115, 180, -54], box: [-7, 192, -143],
    words: ['construction', 'electrical work', 'roads', 'bridges', 'infrastructure', 'builders', 'contractors'],
    industries: ['Engineering & Construction', 'Construction & Engineering'],
    shapes: [
      ['p', 'M12 0V-126M-5 -113H29', null, GREY, 4], ['p', 'M130 -40L96 -84L34 -102', null, BLUE, 7], ['p', 'M20 -120h26v22h-26z', BLUE], ['c', 33, -132, 7, SKIN],
      ['p', 'M24 -134a9 9 0 0118 0z', GOLD], ['r', 26, -125, 14, 6, 0, ORANGE], ['r', 72, -42, 92, 28, 4, BLUE], ['p', 'M164 -14v-40h16l12 20v20z', BLUE_LIGHT],
      ['p', 'M168 -48h9l8 13h-17z', NAVY], ['c', 94, -10, 9, NIGHT, GREY, 4], ['c', 178, -10, 9, NIGHT, GREY, 4],
    ],
  },
  clothing: {
    label: 'Clothing and shoes', wires: [44, -106, 86, -134], box: [20, 196, -136],
    words: ['clothes', 'clothing', 'fashion', 'sneakers', 'shoes', 'luxury'],
    industries: ['Apparel Manufacturing', 'Apparel Retail', 'Footwear & Accessories', 'Luxury Goods', 'Textile Manufacturing', 'Textiles, Apparel & Luxury Goods'],
    shapes: [
      ['p', 'M76 -122V-128a6 6 0 116 6', null, GREY_LIGHT, 3.4], ['p', 'M44 -106L70 -118Q80 -106 90 -118L116 -106L140 -78L122 -64L112 -74V-20H48V-74L38 -64L20 -78Z', BLUE],
      ['p', 'M48 -52H112V-40H48Z', WHITE], ['p', 'M106 0V-12Q104 -34 120 -36Q126 -22 146 -20Q152 -18 160 -16Q190 -12 192 0Z', WHITE], ['p', 'M104 -4H192', null, ORANGE, 8],
      ['p', 'M126 -22l8 -6M134 -18l8 -6M142 -16l7 -5', null, BLUE, 3],
    ],
  },
  'games-and-events': {
    label: 'Games and betting', wires: [17, -53, 166, -89], box: [0, 190, -91],
    words: ['video games', 'video game', 'sports betting', 'betting'],
    industries: ['Electronic Gaming & Multimedia', 'Gambling'],
    symbols: ['GME', 'DKNG', 'EA', 'TTWO'],
    shapes: [
      ['g', 'translate(-4 0) scale(.72)', [['p', 'M44 -82Q100 -96 156 -82Q186 -72 194 -20Q192 0 176 -2Q164 -6 146 -32H54Q36 -6 24 -2Q8 0 6 -20Q14 -72 44 -82Z', BLUE], ['p', 'M58 -74V-48M45 -61H71', null, WHITE, 9], ['c', 134, -61, 5.4, TEAL], ['c', 156, -61, 5.4, ORANGE], ['c', 145, -72, 5.4, GOLD], ['c', 145, -50, 5.4, WHITE], ['r', 88, -68, 10, 5, 2.5, NAVY], ['r', 104, -68, 10, 5, 2.5, NAVY]]],
      ['r', 146, -44, 44, 44, 8, WHITE], ['c', 157, -33, 4.4, NAVY], ['c', 179, -33, 4.4, NAVY], ['c', 168, -22, 4.4, NAVY], ['c', 157, -11, 4.4, NAVY], ['c', 179, -11, 4.4, NAVY],
      ['g', 'rotate(-14 150 -74)', [['r', 132, -88, 38, 38, 7, ORANGE], ['c', 142, -78, 4, WHITE], ['c', 160, -60, 4, WHITE], ['c', 151, -69, 4, WHITE]]],
    ],
  },
  ships: {
    label: 'Ships', wires: [28, -114, 198, -44], box: [-2, 201, -114],
    words: ['ships', 'ocean shipping', 'ports', 'containers', 'tankers'],
    industries: ['Marine Shipping'],
    shapes: [
      ['p', 'M2 -44H198L178 -6H28Z', BLUE], ['p', 'M8 -34H193', null, BLUE_LIGHT, 3], ['r', 18, -96, 28, 52, 3, WHITE], ['r', 22, -88, 20, 9, 2, NAVY],
      ['r', 27, -114, 10, 18, 2, ORANGE], ['r', 56, -62, 28, 17, 1.5, ORANGE], ['p', 'M64 -59v11M70 -59v11M76 -59v11', null, NIGHT, 1.6, 0.35], ['r', 86, -62, 28, 17, 1.5, TEAL],
      ['p', 'M94 -59v11M100 -59v11M106 -59v11', null, NIGHT, 1.6, 0.35], ['r', 116, -62, 28, 17, 1.5, GOLD], ['p', 'M124 -59v11M130 -59v11M136 -59v11', null, NIGHT, 1.6, 0.35],
      ['r', 146, -62, 28, 17, 1.5, GREY_LIGHT], ['p', 'M154 -59v11M160 -59v11M166 -59v11', null, NIGHT, 1.6, 0.35], ['r', 56, -80, 28, 17, 1.5, GOLD],
      ['p', 'M64 -77v11M70 -77v11M76 -77v11', null, NIGHT, 1.6, 0.35], ['r', 86, -80, 28, 17, 1.5, GREY_LIGHT], ['p', 'M94 -77v11M100 -77v11M106 -77v11', null, NIGHT, 1.6, 0.35],
      ['r', 116, -80, 28, 17, 1.5, ORANGE], ['p', 'M124 -77v11M130 -77v11M136 -77v11', null, NIGHT, 1.6, 0.35], ['r', 86, -98, 28, 17, 1.5, BLUE_LIGHT],
      ['p', 'M94 -95v11M100 -95v11M106 -95v11', null, NIGHT, 1.6, 0.35], ['p', 'M0 -3q10 -8 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0', null, TEAL, 3.4],
    ],
  },
  'wind-and-solar': {
    label: 'Wind and solar', wires: [65, -141, 179, -124], box: [11, 201, -141],
    words: ['solar', 'wind power', 'wind farms', 'clean energy', 'renewables', 'renewable energy'],
    industries: ['Solar', 'Utilities - Renewable'],
    shapes: [
      ['p', 'M50 0L54 -92H58L62 0Z', GREY_LIGHT], ['g', 'rotate(10 56 -94)', [['p', 'M53 -98Q50 -130 57 -142Q63 -124 60 -98Z', WHITE]]],
      ['g', 'rotate(130 56 -94)', [['p', 'M53 -98Q50 -130 57 -142Q63 -124 60 -98Z', WHITE]]], ['g', 'rotate(250 56 -94)', [['p', 'M53 -98Q50 -130 57 -142Q63 -124 60 -98Z', WHITE]]],
      ['c', 56, -94, 6, BLUE],
      ['g', 'translate(0 0)', [['p', 'M88 -6L100 -52H140L128 -6Z', BLUE_DEEP, BLUE_LIGHT, 2.4], ['p', 'M92 -21H132M96 -37H136M108 -6L120 -52', null, BLUE_LIGHT, 1.8]]],
      ['g', 'translate(2 0)', [['p', 'M146 -6L158 -52H198L186 -6Z', BLUE_DEEP, BLUE_LIGHT, 2.4], ['p', 'M150 -21H190M154 -37H194M166 -6L178 -52', null, BLUE_LIGHT, 1.8]]],
      ['p', 'M112 -6V0M170 -6V0', null, GREY, 5], ['c', 160, -104, 14, GOLD], ['g', 'rotate(0 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]],
      ['g', 'rotate(45 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]], ['g', 'rotate(90 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]],
      ['g', 'rotate(135 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]], ['g', 'rotate(180 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]],
      ['g', 'rotate(225 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]], ['g', 'rotate(270 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]],
      ['g', 'rotate(315 160 -104)', [['p', 'M160 -124V-130', null, GOLD, 3.4]]],
    ],
  },
  'water-and-waste': {
    label: 'Water and waste', wires: [32, -121, 195, -73], box: [23, 196, -132],
    words: ['water', 'sewage', 'trash', 'waste', 'recycling', 'clean water'],
    industries: ['Utilities - Regulated Water', 'Water Utilities', 'Waste Management', 'Pollution & Treatment Controls'],
    symbols: ['WM'],
    shapes: [
      ['p', 'M34 0L46 -66M98 0L86 -66M66 0V-66M39 -28H93', null, GREY, 5], ['p', 'M24 -104Q24 -128 66 -132Q108 -128 108 -104V-84Q108 -64 66 -62Q24 -64 24 -84Z', BLUE],
      ['p', 'M24 -100Q66 -90 108 -100', null, BLUE_LIGHT, 3], ['p', 'M66 -116q-11 14 -11 21a11 11 0 0022 0q0 -7 -11 -21z', WHITE], ['p', 'M134 -62H190L184 0H140Z', GREEN],
      ['r', 128, -74, 68, 12, 3, GREEN_LIGHT], ['r', 150, -82, 24, 8, 3, GREEN_LIGHT], ['p', 'M150 -28l12 -18l12 18M150 -28h7M174 -28h-7M162 -46l0 0', null, WHITE, 4.4],
      ['c', 150, -3, 5, NIGHT, GREY, 3], ['c', 176, -3, 5, NIGHT, GREY, 3],
    ],
  },
  'offices-and-services': {
    label: 'Offices and services', wires: [25, -133, 153, -103], box: [24, 190, -134],
    words: ['offices', 'office buildings', 'hiring', 'staffing'],
    industries: [
      'REIT - Office', 'Real Estate Services', 'Staffing & Employment Services', 'Consulting Services', 'Specialty Business Services', 'Education & Training Services',
      'Personal Services', 'Professional Services', 'Commercial Services & Supplies',
    ],
    shapes: [
      ['r', 24, -134, 60, 134, 3, DARK_3], ['r', 33, -122, 10, 8, 1.5, TEAL, 0.9], ['r', 33, -108, 10, 8, 1.5, NAVY], ['r', 33, -94, 10, 8, 1.5, NAVY],
      ['r', 33, -80, 10, 8, 1.5, TEAL, 0.9], ['r', 33, -66, 10, 8, 1.5, NAVY], ['r', 33, -52, 10, 8, 1.5, TEAL, 0.9], ['r', 33, -38, 10, 8, 1.5, NAVY],
      ['r', 49, -122, 10, 8, 1.5, NAVY], ['r', 49, -108, 10, 8, 1.5, TEAL, 0.9], ['r', 49, -94, 10, 8, 1.5, NAVY], ['r', 49, -80, 10, 8, 1.5, TEAL, 0.9],
      ['r', 49, -66, 10, 8, 1.5, NAVY], ['r', 49, -52, 10, 8, 1.5, NAVY], ['r', 49, -38, 10, 8, 1.5, TEAL, 0.9], ['r', 65, -122, 10, 8, 1.5, NAVY], ['r', 65, -108, 10, 8, 1.5, NAVY],
      ['r', 65, -94, 10, 8, 1.5, TEAL, 0.9], ['r', 65, -80, 10, 8, 1.5, NAVY], ['r', 65, -66, 10, 8, 1.5, TEAL, 0.9], ['r', 65, -52, 10, 8, 1.5, NAVY],
      ['r', 65, -38, 10, 8, 1.5, TEAL, 0.9], ['r', 92, -104, 62, 104, 3, DARK_2], ['r', 101, -93, 10, 9, 1.5, GOLD, 0.9], ['r', 101, -78, 10, 9, 1.5, NAVY],
      ['r', 101, -63, 10, 9, 1.5, NAVY], ['r', 101, -48, 10, 9, 1.5, GOLD, 0.9], ['r', 101, -33, 10, 9, 1.5, NAVY], ['r', 117, -93, 10, 9, 1.5, NAVY],
      ['r', 117, -78, 10, 9, 1.5, GOLD, 0.9], ['r', 117, -63, 10, 9, 1.5, NAVY], ['r', 117, -48, 10, 9, 1.5, GOLD, 0.9], ['r', 117, -33, 10, 9, 1.5, NAVY],
      ['r', 133, -93, 10, 9, 1.5, NAVY], ['r', 133, -78, 10, 9, 1.5, NAVY], ['r', 133, -63, 10, 9, 1.5, GOLD, 0.9], ['r', 133, -48, 10, 9, 1.5, NAVY],
      ['r', 133, -33, 10, 9, 1.5, GOLD, 0.9], ['r', 46, -14, 16, 14, 3, NAVY], ['r', 130, -42, 60, 42, 6, WOOD], ['r', 130, -26, 60, 6, 0, WOOD_DEEP],
      ['r', 154, -30, 12, 13, 2, GOLD], ['p', 'M148 -42V-54H172V-42', null, WOOD_DEEP, 5],
    ],
  },
  drinks: {
    label: 'Drinks', wires: [37, -126, 191, -85], box: [28, 191, -126],
    words: ['drinks', 'soda', 'beer', 'wine', 'energy drinks', 'alcohol'],
    industries: ['Beverages - Non-Alcoholic', 'Beverages - Brewers', 'Beverages - Wineries & Distilleries', 'Beverages'],
    shapes: [
      ['p', 'M28 0V-66Q28 -80 38 -88V-118H56V-88Q66 -80 66 -66V0Z', GREEN], ['r', 36, -126, 22, 10, 2, GOLD], ['r', 28, -54, 38, 34, 0, WHITE], ['c', 47, -37, 9, ORANGE],
      ['r', 82, -78, 42, 78, 7, BLUE], ['r', 86, -84, 34, 8, 3, GREY_LIGHT], ['p', 'M82 -52Q103 -38 124 -52V-30Q103 -16 82 -30Z', WHITE],
      ['p', 'M142 -84H190L182 0H150Z', TEAL_DEEP, GREY_LIGHT, 3], ['p', 'M144 -64H188L181 -3H151Z', GOLD],
      ['p', 'M142 -66q0 -14 12 -12q6 -10 16 -4q14 -4 18 8q4 10 -6 10h-34q-6 0 -6 -2z', WHITE], ['c', 160, -40, 2.6, WHITE], ['c', 170, -26, 2.6, WHITE], ['c', 163, -16, 2, WHITE],
    ],
  },
  'heavy-machines': {
    label: 'Heavy machines', wires: [52, -106, 142, -129], box: [10, 190, -130],
    words: ['excavators', 'heavy equipment', 'construction machines', 'bulldozers', 'rental equipment'],
    industries: ['Farm & Heavy Construction Machinery', 'Rental & Leasing Services'],
    symbols: ['CAT', 'DE'],
    shapes: [
      ['r', 10, -24, 108, 24, 12, DARK_3], ['c', 24, -12, 6.5, NIGHT, GREY, 3], ['c', 44, -12, 6.5, NIGHT, GREY, 3], ['c', 64, -12, 6.5, NIGHT, GREY, 3],
      ['c', 84, -12, 6.5, NIGHT, GREY, 3], ['c', 104, -12, 6.5, NIGHT, GREY, 3], ['r', 28, -32, 72, 9, 2, GREY], ['p', 'M14 -32V-60Q14 -66 22 -66H106V-32Z', GOLD],
      ['p', 'M52 -66V-106H92L102 -66Z', GOLD_DEEP], ['p', 'M60 -98H87L95 -70H60Z', NAVY], ['p', 'M100 -52L138 -124L176 -78', null, GOLD, 12],
      ['p', 'M110 -62L132 -96', null, GREY_LIGHT, 5], ['c', 138, -122, 6, WHITE], ['p', 'M164 -84L190 -74L184 -40Q160 -34 152 -56Z', GREY_LIGHT],
      ['p', 'M154 -52l-6 8M164 -44l-4 9M175 -40v9', null, GREY_LIGHT, 4],
    ],
  },
  'lab-tools': {
    label: 'Lab tools', wires: [39, -140, 186, -76], box: [18, 194, -143],
    words: ['lab tools', 'laboratories', 'labs', 'blood tests', 'research labs'],
    industries: ['Diagnostics & Research', 'Scientific & Technical Instruments', 'Life Sciences Tools & Services'],
    symbols: ['ARE', 'DHR'],
    shapes: [
      ['p', 'M18 0Q18 -12 32 -12H100Q114 -12 114 0Z', GREY], ['p', 'M92 -12Q128 -58 78 -98', null, GREY_LIGHT, 11], ['r', 28, -42, 56, 7, 2, GREY],
      ['g', 'rotate(-24 66 -86)', [['r', 56, -132, 22, 62, 5, BLUE], ['r', 60, -146, 14, 16, 3, WHITE], ['r', 60, -70, 14, 14, 2, WHITE]]], ['r', 38, -46, 24, 4, 1, TEAL],
      ['c', 100, -46, 8, BLUE_LIGHT], ['r', 128, -22, 66, 22, 4, DARK_3], ['r', 134, -76, 14, 68, 7, DARK_2, null, GREY_LIGHT, 2.4], ['r', 136.5, -46, 9, 35, 4.5, TEAL],
      ['r', 154, -76, 14, 68, 7, DARK_2, null, GREY_LIGHT, 2.4], ['r', 156.5, -46, 9, 35, 4.5, ORANGE], ['r', 174, -76, 14, 68, 7, DARK_2, null, GREY_LIGHT, 2.4],
      ['r', 176.5, -46, 9, 35, 4.5, BLUE_LIGHT], ['r', 128, -34, 66, 8, 2, DARK_3],
    ],
  },
  'delivery-trucks': {
    label: 'Delivery trucks', wires: [8, -103, 165, -77], box: [6, 190, -104],
    words: ['trucking', 'trucks', 'truck drivers', 'truckers', 'delivery', 'deliveries', 'shipping', 'shipments'],
    industries: ['Trucking', 'Integrated Freight & Logistics', 'Air Freight & Logistics'],
    shapes: [
      ['r', 6, -104, 122, 86, 4, WHITE], ['r', 6, -46, 122, 12, 0, BLUE], ['p', 'M40 -76H78M66 -88L80 -76L66 -64', null, BLUE, 7], ['r', 6, -20, 182, 8, 3, DARK_3],
      ['p', 'M132 -18V-78H160Q166 -78 169 -72L184 -46Q190 -44 190 -34V-18Z', BLUE], ['p', 'M142 -70H159L172 -46H142Z', NAVY], ['c', 186, -30, 4, GOLD],
      ['c', 34, -13, 13, NIGHT, GREY, 6], ['c', 62, -13, 13, NIGHT, GREY, 6], ['c', 156, -13, 13, NIGHT, GREY, 6],
    ],
  },
  'computers-and-phones': {
    label: 'Computers and phones', wires: [14, -127, 188, -87], box: [10, 192, -128],
    words: ['computers', 'laptops', 'smartphones', 'phones', 'phone upgrades', 'phone makers', 'iphones', 'iphone', 'gadgets', 'headphones'],
    industries: ['Computer Hardware', 'Consumer Electronics', 'Technology Hardware, Storage & Peripherals', 'Electronics & Computer Distribution', 'Business Equipment & Supplies'],
    shapes: [
      ['r', 12, -128, 122, 84, 6, DARK_3], ['r', 19, -121, 108, 66, 3, NAVY], ['p', 'M19 -72Q46 -98 72 -78T127 -86V-58a3 3 0 01-3 3H22a3 3 0 01-3 -3Z', BLUE],
      ['p', 'M64 -44h18l4 28h-26z', GREY], ['r', 46, -16, 54, 6, 3, GREY_LIGHT], ['r', 10, -8, 100, 8, 3, GREY], ['r', 144, -88, 48, 88, 8, WHITE], ['r', 149, -81, 38, 70, 4, NAVY],
      ['r', 154, -74, 7, 8, 2, TEAL], ['r', 154, -61, 7, 8, 2, ORANGE], ['r', 154, -48, 7, 8, 2, GOLD], ['r', 165, -74, 7, 8, 2, BLUE_LIGHT], ['r', 165, -61, 7, 8, 2, WHITE],
      ['r', 165, -48, 7, 8, 2, TEAL], ['r', 176, -74, 7, 8, 2, GOLD], ['r', 176, -61, 7, 8, 2, BLUE_LIGHT], ['r', 176, -48, 7, 8, 2, ORANGE], ['r', 160, -7.5, 16, 3, 1.5, GREY_LIGHT],
    ],
  },
  plain: {
    label: 'The company', wires: [35, -103, 165, -103], box: [8, 194, -134],
    shapes: [
      ['r', 34, -104, 132, 104, 4, DARK_3], ['r', 34, -104, 132, 12, 4, DARK_2], ['r', 46, -82, 14, 13, 1.5, GOLD, 0.9], ['r', 46, -60, 14, 13, 1.5, NAVY],
      ['r', 69, -82, 14, 13, 1.5, NAVY], ['r', 69, -60, 14, 13, 1.5, GOLD, 0.9], ['r', 92, -82, 14, 13, 1.5, NAVY], ['r', 92, -60, 14, 13, 1.5, NAVY],
      ['r', 115, -82, 14, 13, 1.5, GOLD, 0.9], ['r', 115, -60, 14, 13, 1.5, NAVY], ['r', 138, -82, 14, 13, 1.5, NAVY], ['r', 138, -60, 14, 13, 1.5, GOLD, 0.9],
      ['r', 64, -34, 72, 34, 3, NAVY], ['p', 'M100 -34V0', null, GREY, 2.4], ['r', 56, -42, 88, 9, 2, BLUE], ['p', 'M100 -104V-132', null, GREY, 4],
      ['p', 'M102 -132H132L124 -122L132 -112H102Z', BLUE], ['c', 20, -14, 12, GREEN], ['c', 182, -14, 12, GREEN],
    ],
  },
});

/** The places' own, by their id in the Connections file. They stand on the same ground line, and have no name here: a place's name is that file's. */
export const PLACE_PICTURES = /* @__PURE__ */ Object.freeze({
  memory: {
    shapes: [
      ['g', 'rotate(-7 100 -60)', [
        ['r', 4, -100, 192, 64, 6, BOARD], ['r', 4, -100, 192, 9, 4, BOARD_LIGHT], ['r', 17, -84, 34, 30, 3, DARK_1], ['r', 21, -80, 26, 4, 2, GREY], ['r', 21, -73, 16, 3, 1.5, GREY],
        ['r', 61, -84, 34, 30, 3, DARK_1], ['r', 65, -80, 26, 4, 2, GREY], ['r', 65, -73, 16, 3, 1.5, GREY], ['r', 105, -84, 34, 30, 3, DARK_1], ['r', 109, -80, 26, 4, 2, GREY],
        ['r', 109, -73, 16, 3, 1.5, GREY], ['r', 149, -84, 34, 30, 3, DARK_1], ['r', 153, -80, 26, 4, 2, GREY], ['r', 153, -73, 16, 3, 1.5, GREY], ['r', 8, -36, 84, 13, 0, BOARD],
        ['r', 104, -36, 88, 13, 0, BOARD], ['r', 12, -35, 6, 11, 1, GOLD], ['r', 22, -35, 6, 11, 1, GOLD], ['r', 32, -35, 6, 11, 1, GOLD], ['r', 42, -35, 6, 11, 1, GOLD],
        ['r', 52, -35, 6, 11, 1, GOLD], ['r', 62, -35, 6, 11, 1, GOLD], ['r', 72, -35, 6, 11, 1, GOLD], ['r', 82, -35, 6, 11, 1, GOLD], ['r', 109, -35, 6, 11, 1, GOLD],
        ['r', 119, -35, 6, 11, 1, GOLD], ['r', 129, -35, 6, 11, 1, GOLD], ['r', 139, -35, 6, 11, 1, GOLD], ['r', 149, -35, 6, 11, 1, GOLD], ['r', 159, -35, 6, 11, 1, GOLD],
        ['r', 169, -35, 6, 11, 1, GOLD], ['r', 179, -35, 6, 11, 1, GOLD], ['c', 12, -68, 4, NIGHT], ['c', 188, -68, 4, NIGHT],
      ]],
      ['r', 28, -10, 144, 10, 4, DARK_2], ['p', 'M44 -10V-20M156 -10V-22', null, GREY, 5],
    ],
  },
  testing: {
    shapes: [
      ['r', 18, -14, 164, 14, 4, DARK_3], ['r', 60, -26, 80, 12, 3, GREY],
      ['g', 'translate(100 -52) scale(0.92)', [
        ['p', 'M-32 -21H-24M24 -21H32M-21 -32V-24M-21 24V32', null, GREY, 4], ['p', 'M-32 -7H-24M24 -7H32M-7 -32V-24M-7 24V32', null, GREY, 4],
        ['p', 'M-32 7H-24M24 7H32M7 -32V-24M7 24V32', null, GREY, 4], ['p', 'M-32 21H-24M24 21H32M21 -32V-24M21 24V32', null, GREY, 4], ['r', -25, -25, 50, 50, 5, DARK_3],
        ['r', -15, -15, 30, 30, 3, BLUE], ['r', -9, -9, 18, 18, 2, NAVY],
      ]],
      ['p', 'M14 -128H186V-116H14Z', DARK_3], ['p', 'M40 -116V-98L78 -74', null, GOLD, 3], ['c', 78, -73, 3, GOLD], ['p', 'M64 -116V-98L90 -74', null, GOLD, 3], ['c', 90, -73, 3, GOLD],
      ['p', 'M136 -116V-98L110 -74', null, GOLD, 3], ['c', 110, -73, 3, GOLD], ['p', 'M160 -116V-98L122 -74', null, GOLD, 3], ['c', 122, -73, 3, GOLD],
      ['c', 166, -44, 18, DARK_GLASS, TEAL, 3], ['p', 'M157 -44l6 7l12 -13', null, TEAL, 4],
    ],
  },
  design: {
    shapes: [
      ['r', 78, -18, 44, 12, 2, GREY], ['r', 58, -8, 84, 8, 4, DARK_3], ['r', 8, -128, 184, 112, 9, DARK_3], ['r', 16, -120, 168, 96, 5, NAVY], ['p', 'M40 -120V-24', null, TEAL_DEEP, 1],
      ['p', 'M62 -120V-24', null, TEAL_DEEP, 1], ['p', 'M84 -120V-24', null, TEAL_DEEP, 1], ['p', 'M106 -120V-24', null, TEAL_DEEP, 1], ['p', 'M128 -120V-24', null, TEAL_DEEP, 1],
      ['p', 'M150 -120V-24', null, TEAL_DEEP, 1], ['p', 'M172 -120V-24', null, TEAL_DEEP, 1], ['p', 'M16 -96H184', null, TEAL_DEEP, 1], ['p', 'M16 -72H184', null, TEAL_DEEP, 1],
      ['p', 'M16 -48H184', null, TEAL_DEEP, 1], ['p', 'M70 -98h60v52h-60z', null, BLUE_LIGHT, 3], ['p', 'M84 -86h32v28h-32z', BLUE], ['p', 'M70 -88H40V-100M130 -88H160V-102', null, TEAL, 2],
      ['p', 'M70 -72H40V-78M130 -72H160V-78', null, TEAL, 2], ['p', 'M70 -56H40V-56M130 -56H160V-54', null, TEAL, 2], ['p', 'M150 -52l24 12l-10 3l-4 10z', WHITE],
    ],
  },
  links: {
    shapes: [
      ['r', 4, -116, 58, 116, 5, DARK_2], ['r', 138, -116, 58, 116, 5, DARK_2], ['r', 11, -108, 44, 14, 2, DARK_1], ['c', 18, -101, 2.4, GOLD], ['r', 145, -108, 44, 14, 2, DARK_1],
      ['c', 182, -101, 2.4, TEAL], ['r', 11, -87, 44, 14, 2, DARK_1], ['c', 18, -80, 2.4, TEAL], ['r', 145, -87, 44, 14, 2, DARK_1], ['c', 182, -80, 2.4, GOLD],
      ['r', 11, -66, 44, 14, 2, DARK_1], ['c', 18, -59, 2.4, GOLD], ['r', 145, -66, 44, 14, 2, DARK_1], ['c', 182, -59, 2.4, TEAL], ['r', 11, -45, 44, 14, 2, DARK_1],
      ['c', 18, -38, 2.4, TEAL], ['r', 145, -45, 44, 14, 2, DARK_1], ['c', 182, -38, 2.4, GOLD], ['r', 11, -24, 44, 14, 2, DARK_1], ['c', 18, -17, 2.4, GOLD],
      ['r', 145, -24, 44, 14, 2, DARK_1], ['c', 182, -17, 2.4, TEAL], ['p', 'M55 -101C92 -101 108 -80 145 -80', null, TEAL, 6, 0.22],
      ['p', 'M55 -101C92 -101 108 -80 145 -80', null, TEAL, 2.6], ['p', 'M55 -80C92 -80 108 -101 145 -101', null, BLUE_LIGHT, 6, 0.22],
      ['p', 'M55 -80C92 -80 108 -101 145 -101', null, BLUE_LIGHT, 2.6], ['p', 'M55 -59C92 -59 108 -38 145 -38', null, GOLD, 6, 0.22],
      ['p', 'M55 -59C92 -59 108 -38 145 -38', null, GOLD, 2.6], ['p', 'M55 -38C92 -38 108 -59 145 -59', null, TEAL, 6, 0.22], ['p', 'M55 -38C92 -38 108 -59 145 -59', null, TEAL, 2.6],
      ['p', 'M55 -17C92 -17 108 -17 145 -17', null, BLUE_LIGHT, 6, 0.22], ['p', 'M55 -17C92 -17 108 -17 145 -17', null, BLUE_LIGHT, 2.6],
    ],
  },
  cooling: {
    shapes: [
      ['r', 12, -112, 120, 104, 8, DARK_3], ['r', 20, -8, 12, 8, 1, GREY], ['r', 112, -8, 12, 8, 1, GREY], ['c', 72, -60, 42, DARK_1, GREY, 3],
      ['g', 'rotate(0 72 -60)', [['p', 'M72 -60C66 -78 74 -94 90 -96C96 -84 88 -68 72 -60Z', BLUE_LIGHT]]],
      ['g', 'rotate(72 72 -60)', [['p', 'M72 -60C66 -78 74 -94 90 -96C96 -84 88 -68 72 -60Z', BLUE_LIGHT]]],
      ['g', 'rotate(144 72 -60)', [['p', 'M72 -60C66 -78 74 -94 90 -96C96 -84 88 -68 72 -60Z', BLUE_LIGHT]]],
      ['g', 'rotate(216 72 -60)', [['p', 'M72 -60C66 -78 74 -94 90 -96C96 -84 88 -68 72 -60Z', BLUE_LIGHT]]],
      ['g', 'rotate(288 72 -60)', [['p', 'M72 -60C66 -78 74 -94 90 -96C96 -84 88 -68 72 -60Z', BLUE_LIGHT]]], ['c', 72, -60, 8, WHITE],
      ['p', 'M132 -90H166Q178 -90 178 -78V0', null, BLUE, 9], ['p', 'M132 -34H146Q156 -34 156 -24V0', null, BLUE_DEEP, 9], ['p', 'M184 -128v22M175 -122l18 10M193 -122l-18 10', null, ICE, 3],
    ],
  },
  parts: {
    shapes: [
      ['g', 'rotate(0 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]], ['g', 'rotate(45 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]],
      ['g', 'rotate(90 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]], ['g', 'rotate(135 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]],
      ['g', 'rotate(180 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]], ['g', 'rotate(225 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]],
      ['g', 'rotate(270 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]], ['g', 'rotate(315 62 -66)', [['r', 56.22, -108.5, 11.56, 17, 3, GREY_LIGHT]]],
      ['c', 62, -66, 34, GREY_LIGHT], ['c', 62, -66, 14.28, DARK_1], ['g', 'rotate(0 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]],
      ['g', 'rotate(45 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]], ['g', 'rotate(90 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]],
      ['g', 'rotate(135 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]], ['g', 'rotate(180 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]],
      ['g', 'rotate(225 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]], ['g', 'rotate(270 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]],
      ['g', 'rotate(315 120 -30)', [['r', 116.6, -55, 6.8, 10, 3, GREY]]], ['c', 120, -30, 20, GREY], ['c', 120, -30, 8.4, DARK_1], ['r', 20, -10, 160, 10, 4, DARK_2],
      ['p', 'M112 -112H150Q166 -112 166 -96V-10', null, BLUE, 11], ['r', 154, -70, 24, 12, 3, WHITE], ['r', 154, -34, 24, 12, 3, WHITE], ['r', 100, -122, 14, 20, 3, WHITE],
      ['c', 166, -64, 0, GOLD], ['p', 'M150 -52H182', null, ORANGE, 5],
    ],
  },
  factory: {
    shapes: [
      ['r', 2, -70, 196, 70, 4, DARK_2], ['r', 2, -70, 196, 10, 3, DARK_3], ['r', 120, -104, 64, 34, 4, DARK_3], ['r', 128, -96, 11, 18, 2, NAVY], ['r', 146, -96, 11, 18, 2, NAVY],
      ['r', 164, -96, 11, 18, 2, NAVY], ['p', 'M24 -70V-96M42 -70V-104M60 -70V-96', null, GREY, 7], ['p', 'M42 -112q-6 -8 2 -14M60 -104q6 -8 -1 -15', null, GREY_LIGHT, 3, 0.55],
      ['g', 'translate(52 -30) scale(0.62)', [
        ['p', 'M-32 -21H-24M24 -21H32M-21 -32V-24M-21 24V32', null, GREY, 4], ['p', 'M-32 -7H-24M24 -7H32M-7 -32V-24M-7 24V32', null, GREY, 4],
        ['p', 'M-32 7H-24M24 7H32M7 -32V-24M7 24V32', null, GREY, 4], ['p', 'M-32 21H-24M24 21H32M21 -32V-24M21 24V32', null, GREY, 4], ['r', -25, -25, 50, 50, 5, DARK_3],
        ['r', -15, -15, 30, 30, 3, BLUE], ['r', -9, -9, 18, 18, 2, NAVY],
      ]],
      ['r', 88, -46, 13, 13, 2, GOLD, 0.85], ['r', 108, -46, 13, 13, 2, NAVY], ['r', 128, -46, 13, 13, 2, GOLD, 0.85], ['r', 148, -46, 13, 13, 2, NAVY],
      ['r', 168, -46, 13, 13, 2, GOLD, 0.85], ['r', 92, -22, 36, 22, 2, BLUE_DEEP], ['r', 140, -22, 36, 22, 2, BLUE_DEEP], ['p', 'M110 -22V0M158 -22V0', null, NAVY, 2],
    ],
  },
  copper: {
    shapes: [
      ['p', 'M0 0L22 -34L52 -44L76 -28L98 0Z', DARK_3], ['p', 'M22 -34L52 -44L44 -20Z', AMBER_GLASS], ['c', 136, -54, 48, DARK_2, AMBER_GLASS, 9], ['c', 136, -54, 33, null, COPPER, 8],
      ['c', 136, -54, 18, NIGHT, AMBER_GLASS, 8], ['r', 84, -6, 104, 6, 2, GREY], ['p', 'M184 -54Q196 -30 190 -6', null, AMBER_GLASS, 5],
    ],
  },
});
