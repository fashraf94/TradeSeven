// src/components/CommandCenter/hub/connectionsSlots.test.js
//
// Connections — where everything stands, on the map and on the first screen (connectionsSlots.js). The numbers are typed here from the two approved
// drawings, and the 50 px of a map with nothing below from the plan thread's page of Jan 1, 2027.

import { describe, expect, it } from 'vitest';
import { BOX_WIDTH, MAP_HEIGHTS, formOf, isOutOfSight, lineOf, mapHeightOf, pairOf, pathOf, pointsOn, shelfOf, slotsOf } from './connectionsSlots';

/** `n`, `b` and `w` rows, named by their group and number. */
const rowsWith = (n, b, w) => [['needs', n], ['boughtBy', b], ['goesWith', w]].flatMap(([group, many]) => Array.from({ length: many }, (_, i) => ({ group, to: `${group}${i}` })));
const at = (slots, group) => Object.entries(slots.at).filter(([to]) => to.startsWith(group)).map(([, place]) => place);
/** The wide map beside the box in the hub's widest panel, 932 px: 296 of them are the box, and 2 the edge. */
const WIDE = 634;

it('the three forms, by the tab\'s own width: the box beside the map from 900 px, under it from 620 px, and under that a phone\'s', () => {
  const is = (width) => { const { isBeside, isPhone, map } = formOf(width); return [isBeside ? 'beside' : isPhone ? 'phone' : 'under', map]; };
  expect([1200, 932, 900, 899, 786, 640, 636, 620, 619, 362, 332, 292].map((width) => [width, ...is(width)])).toEqual([
    [1200, 'beside', 902], [WIDE + 298, 'beside', WIDE], [900, 'beside', 602], [899, 'under', 897], [786, 'under', 784], [640, 'under', 638], [636, 'under', 634], [620, 'under', 618],
    [619, 'phone', 617], [362, 'phone', 360], [332, 'phone', 330], [292, 'phone', 290],
  ]);
  expect(BOX_WIDTH).toBe(296);
});

describe('a group of the first screen', () => {
  it('stands in one row from 900 px; under that five and six are rows of three; a phone has rows of two', () => {
    const inARow = (width) => [1, 2, 3, 4, 5, 6].map((count) => shelfOf(width, count).inARow);
    expect([932, 900].map(inARow)).toEqual([[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]);
    expect([899, 620].map(inARow)).toEqual([[1, 2, 3, 4, 3, 3], [1, 2, 3, 4, 3, 3]]);
    expect([619, 362, 292].map(inARow)).toEqual([[2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2]]);
  });

  it('has pictures of 136, 120 and 94 px, whatever it holds, and smaller names on the narrowest phone', () => {
    const sizes = (width) => [...new Set([3, 4, 5, 6].map((count) => { const { picture, name } = shelfOf(width, count); return `${picture} ${name}`; }))];
    expect([932, 900, 899, 620, 619, 352, 351, 292].map((width) => [width, ...sizes(width)])).toEqual([
      [932, '136 15.5'], [900, '136 15.5'], [899, '120 14.5'], [620, '120 14.5'], [619, '94 14'], [352, '94 14'], [351, '94 13'], [292, '94 13'],
    ]);
  });
});

it('after a step: out of sight is a walk that begins over the upper edge, or a heading that ends under the lower one; both wholly in view, or off by less than a pixel, is not', () => {
  const sight = { top: 56, bottom: 780 };
  expect([[56, 780], [300, 420], [55.2, 780.8]].map(([way, heading]) => isOutOfSight(sight, way, heading))).toEqual([false, false, false]);
  expect([[54, 420], [-90, 420], [300, 782], [300, 900], [-90, 900]].map(([way, heading]) => isOutOfSight(sight, way, heading))).toEqual([true, true, true, true, true]);
});

describe('the wide map', () => {
  it('the place in the middle, what it needs on the left, who buys it on the right, what goes with it in a row below', () => {
    const slots = slotsOf({ width: WIDE, rows: rowsWith(4, 3, 4), isPhone: false });
    expect([slots.cx, slots.cy, slots.R, slots.r, slots.isLow]).toEqual([317, 184, 66, 33, false]);
    expect(at(slots, 'needs')).toEqual([[169, 84], [169, 154], [169, 224], [169, 294]]);
    expect(at(slots, 'boughtBy')).toEqual([[465, 100], [465, 184], [465, 268]]);
    expect(at(slots, 'goesWith')).toEqual([[89, 396], [241, 396], [393, 396], [545, 396]]);
  });

  it('one on a side stands level with the middle, two around it', () => {
    const slots = slotsOf({ width: WIDE, rows: rowsWith(1, 2, 1), isPhone: false });
    expect(at(slots, 'needs')).toEqual([[169, 184]]);
    expect(at(slots, 'boughtBy')).toEqual([[465, 128], [465, 240]]);
    expect(at(slots, 'goesWith')).toEqual([[317, 396]]);
  });

  it('with nothing below, the middle and both sides stand 50 px lower, and nothing else of the map changes', () => {
    const rows = rowsWith(4, 3, 0);
    const [low, with1] = [slotsOf({ width: WIDE, rows, isPhone: false }), slotsOf({ width: WIDE, rows: [...rows, ...rowsWith(0, 0, 1)], isPhone: false })];
    expect([low.cy, low.isLow]).toEqual([234, true]);
    expect(at(low, 'needs')).toEqual([[169, 134], [169, 204], [169, 274], [169, 344]]);
    for (const { to } of rows) expect(low.at[to]).toEqual([with1.at[to][0], with1.at[to][1] + 50]);
    expect([low.cx, low.R, low.r]).toEqual([with1.cx, with1.R, with1.r]);
    expect([mapHeightOf(rows, false), mapHeightOf(rowsWith(1, 0, 4), false)]).toEqual([512, 512]);
  });

  it('on a wider map the sides stay 214 px from the middle, and the row below 152 px apart; on a narrow one the row shares the width', () => {
    const wide = slotsOf({ width: 896, rows: rowsWith(1, 1, 4), isPhone: false });
    expect([wide.at.needs0, wide.at.boughtBy0]).toEqual([[234, 184], [662, 184]]);
    expect(at(wide, 'goesWith').map(([x]) => x)).toEqual([220, 372, 524, 676]);
    const narrow = slotsOf({ width: 600, rows: rowsWith(1, 1, 4), isPhone: false });
    expect([narrow.at.needs0[0], narrow.at.boughtBy0[0]]).toEqual([169, 431]);
    expect(at(narrow, 'goesWith').map(([x]) => x)).toEqual([75, 225, 375, 525]);
  });

  it('the lines, as the drawing writes them: from a need to the middle, from the middle to a buyer, and down to what goes with it', () => {
    const rows = rowsWith(2, 1, 2);
    const slots = slotsOf({ width: WIDE, rows, isPhone: false });
    const d = Object.fromEntries(rows.map((row) => [row.to, pathOf(lineOf(row, slots, false))]));
    expect(d.needs0).toBe('M202 128C236 128 220.15 163.84 254.15 163.84');
    expect(d.boughtBy0).toBe('M383 184C417 184 398 184 432 184');
    expect(d.goesWith0).toBe('M317 284C317 318 241 315.6 241 363');
  });
});

describe('a long name in the middle', () => {
  const rows = rowsWith(2, 1, 2);
  const down = (name, more = {}) => { const slots = slotsOf({ width: WIDE, rows, isPhone: false, name, ...more }); return [slots.isLong, slots.under, lineOf(rows.at(-1), slots, false).from[1]]; };

  it('of more than 16 letters it stands on two lines, and the lines down begin 18 px lower; one of 16 does not', () => {
    expect([down('Testing machine'), down('Sixteen letters.'), down('Seventeen letters'), down('Chip-making machines')]).toEqual([[false, 100, 284], [false, 100, 284], [true, 118, 302], [true, 118, 302]]);
    expect(['Sixteen letters.', 'Seventeen letters', 'Electrometallurgy'].map((name) => name.length)).toEqual([16, 17, 17]);
    // One word is as long as two.
    expect(down('Electrometallurgy')).toEqual(down('Seventeen letters'));
    expect(pathOf(lineOf(rows[3], slotsOf({ width: WIDE, rows, isPhone: false, name: 'Chip-making machines' }), false))).toBe('M317 302C317 336 241 326.4 241 363');
  });

  it('moves nothing else of the map', () => {
    const [short, long] = ['Chips', 'Chip-making machines'].map((name) => slotsOf({ width: WIDE, rows, isPhone: false, name }));
    expect(long).toEqual({ ...short, isLong: true, under: 118 });
    for (const row of rows.slice(0, 3)) expect(lineOf(row, long, false), row.to).toEqual(lineOf(row, short, false));
  });

  it('is on one line on a phone, and its lines begin where they did', () => {
    const shown = rowsWith(2, 0, 0);
    const [short, long] = ['Chips', 'Chip-making machines'].map((name) => slotsOf({ width: 400, rows: shown, isPhone: true, name }));
    expect(long).toEqual(short);
    expect([long.isLong, lineOf(shown[0], long, true).from]).toEqual([false, [200, 152]]);
  });
});

describe('a phone\'s map', () => {
  const phone = (width, n) => slotsOf({ width, rows: rowsWith(n, 0, 0), isPhone: true });

  it('one group under the place, by how many there are', () => {
    expect([phone(400, 1).cx, phone(400, 1).cy, phone(400, 1).R, phone(400, 1).r]).toEqual([200, 66, 50, 37]);
    expect(at(phone(400, 1), 'needs')).toEqual([[200, 235]]);
    expect(at(phone(400, 2), 'needs')).toEqual([[104, 235], [296, 235]]);
    expect(at(phone(400, 3), 'needs')).toEqual([[96, 205], [304, 205], [200, 336]]);
    expect(at(phone(400, 4), 'needs')).toEqual([[104, 205], [296, 205], [104, 338], [296, 338]]);
  });

  it('its middle stands where it does with nothing below: the 50 px are the wide map\'s alone', () => {
    for (const rows of [rowsWith(2, 1, 0), rowsWith(2, 1, 1)]) {
      const shown = rows.filter((row) => row.group === 'needs');
      expect([slotsOf({ width: 400, rows: shown, isPhone: true }).cy, slotsOf({ width: 400, rows: shown, isPhone: true }).isLow]).toEqual([66, false]);
    }
  });

  it('one height for all groups of a place: 336 px where none has more than two, 432 px otherwise', () => {
    expect(MAP_HEIGHTS).toEqual({ wide: 512, tall: 432, short: 336, pair: 172 });
    expect([rowsWith(2, 2, 2), rowsWith(1, 0, 0), rowsWith(0, 1, 2)].map((rows) => mapHeightOf(rows, true))).toEqual([336, 336, 336]);
    expect([rowsWith(3, 1, 1), rowsWith(1, 1, 4), rowsWith(0, 3, 0)].map((rows) => mapHeightOf(rows, true))).toEqual([432, 432, 432]);
  });

  it('the lines: a curve down to one and two; with three and four, down the middle and off to the side', () => {
    const line = (n, i) => pathOf(lineOf({ group: 'needs', to: `needs${i}` }, phone(400, n), true));
    expect(line(1, 0)).toBe('M200 152C200 186 200 170.4 200 198');
    expect(line(2, 0)).toBe('M200 152C200 186 104 170.4 104 198');
    expect(line(4, 0)).toBe('M200 152L200 159C200 193 200 205 141 205');
    expect(line(4, 3)).toBe('M200 152L200 292C200 326 200 338 259 338');
    // The third of three stands in the middle: straight down.
    expect(line(3, 2)).toBe('M200 152C200 186 200 210.8 200 299');
  });

  it('a stop open: the two side by side, and the line runs to the one that buys', () => {
    const buys = pairOf({ width: 400, row: { group: 'boughtBy', to: 'x' } });
    expect([buys.cx, buys.cy, buys.R, buys.r, buys.at.x]).toEqual([96, 66, 48, 48, [304, 66]]);
    expect(pathOf(buys.line)).toBe('M144 66C144 66 256 66 256 66');
    expect(pathOf(pairOf({ width: 400, row: { group: 'goesWith', to: 'x' } }).line)).toBe('M144 66C144 66 256 66 256 66');
    expect(pathOf(pairOf({ width: 400, row: { group: 'needs', to: 'x' } }).line)).toBe('M256 66C256 66 144 66 144 66');
  });
});

describe('no two circles touch, and none leaves the map, at any width the tab can have', () => {
  const clear = (slots, width, height) => {
    const all = [[slots.cx, slots.cy, slots.R], ...Object.values(slots.at).map(([x, y]) => [x, y, slots.r])];
    return all.every(([x, y, r], i) => x - r >= 0 && x + r <= width && y - r >= 0 && y + r <= height
      && all.every(([a, b, s], j) => i === j || Math.hypot(x - a, y - b) > r + s));
  };
  const counts = [0, 1, 2, 3, 4];

  it('wide, from 602 px beside the box to 897 px over it, with every number of rows', () => {
    let drawn = 0;
    for (let width = 602; width <= 897; width += 5) {
      for (const n of counts) for (const b of counts) for (const w of counts) {
        const rows = rowsWith(n, b, w);
        if (rows.length === 0) continue;
        drawn += 1;
        expect(clear(slotsOf({ width, rows, isPhone: false }), width, MAP_HEIGHTS.wide), `${width}: ${n} ${b} ${w}`).toBe(true);
      }
    }
    expect(drawn).toBe(60 * 124);
  });

  it('on a phone, from 290 to 617 px, with one to four, and with one open', () => {
    for (let width = 290; width <= 617; width += 1) {
      for (const n of [1, 2, 3, 4]) {
        const rows = rowsWith(n, 0, 0);
        expect(clear(slotsOf({ width, rows, isPhone: true }), width, mapHeightOf(rows, true)), `${width}: ${n}`).toBe(true);
      }
      expect(clear(pairOf({ width, row: rowsWith(1, 0, 0)[0] }), width, MAP_HEIGHTS.pair), `${width}: open`).toBe(true);
    }
  });
});

describe('the places a light goes through', () => {
  const far = (points) => points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));

  it.each([
    ['a need', { group: 'needs', to: 'needs0' }, false],
    ['a buyer', { group: 'boughtBy', to: 'boughtBy1' }, false],
    ['below', { group: 'goesWith', to: 'goesWith3' }, false],
    ['a phone\'s first of four, with its turn', { group: 'needs', to: 'needs0' }, true],
    ['a phone\'s last of four, with its turn', { group: 'needs', to: 'needs3' }, true],
  ])('%s: thirteen, from the line\'s first place to its last, as far from each other all along', (_, row, isPhone) => {
    const rows = isPhone ? rowsWith(4, 0, 0) : rowsWith(3, 3, 4);
    const line = lineOf(row, slotsOf({ width: isPhone ? 400 : WIDE, rows, isPhone }), isPhone);
    const points = pointsOn(line);
    expect(points).toHaveLength(13);
    const near = (a, b) => a.forEach((v, k) => expect(v).toBeCloseTo(b[k], 1));
    near(points[0], line.from);
    near(points.at(-1), line.to);
    const steps = far(points);
    // A step over the turn or along a bend is a little shorter than the way along the line.
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.25);
  });

  it('on a straight line they lie even, both ways', () => {
    const { line } = pairOf({ width: 400, row: { group: 'needs', to: 'x' } });
    const xs = pointsOn(line).map(([x]) => x);
    expect([xs[0], xs.at(-1)]).toEqual([256, 144]);
    xs.slice(1).forEach((x, i) => expect(xs[i] - x).toBeCloseTo(112 / 12, 1));
  });
});
