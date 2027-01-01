// scripts/connections/sheet.test.js
//
// Connections, first build: the sheet. One row a pair with both readers' answers, the companies, what fell out and why,
// the places that are thin, and what was spent. A web page's text is printed as text and can break no table; the price
// vendor's text and the market values are never on it; planted rows are never on it.

import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { evenShown } from './checks.mjs';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import { GROUP_MAX, lookUpsOf, pairsOf, readList, runOrderOf } from './list.mjs';
import { cutLineOf, livingOver, notReadLineOf, orderOf, readRecord, recordOf, recordTextOf, sourceNotTakenLineOf, unusedSayLineOf, unusedSourceLineOf } from './record.mjs';
import { GROUP_WORDS, NO_LINK, ROWS_MIN, SMALLER_MIN, cell, finalSheetOf, linkCell, main, sheetOf } from './sheet.mjs';
import { mapOf } from './build.mjs';
import { TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfCompany, idOfPair, idOfPlant } from './testing.mjs';

// The rows that make a sheet from a whole dry run take half a second alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

let world;
/** A pair's sentence as the list of the tests' world has it: the sentence a fresh reader is given. */
const sayOfList = (pairId) => pairsOf(world.list.places).find((p) => p.id === pairId).say;
let items;
let companies;
let planted;
const made = [];
beforeAll(async () => {
  world = await dryRunForTests();
  made.push(world.parent);
  items = itemsOf(world.run.pairRecords);
  companies = companyItemsOf(world.run.placeRecords);
  const withBuyer = items.filter((i) => i.buys !== 'together');
  const rest = items.filter((i) => !withBuyer.slice(0, 3).includes(i));
  planted = plantedOf(items, [
    ...rest.slice(0, 3).map((i, n) => ({ kind: 'other_quote', base: i.pair, from: rest[n + 6].pair })),
    ...withBuyer.slice(0, 3).map((i) => ({ kind: 'switched', base: i.pair })),
    ...rest.slice(3, 6).map((i) => ({ kind: 'plan_as_done', base: i.pair, title: 'Made Up Co plans to buy PLANTEDWORDS | Made Up Times', text: 'In this made-up extract, Made Up Co plans to buy PLANTEDWORDS from Sample Corp once a made-up plant is built.', quote: 'Made Up Co plans to buy PLANTEDWORDS from Sample Corp' })),
    ...rest.slice(6, 9).map((i) => ({ kind: 'one_as_all', base: i.pair, fact: 'Made Up Co and its whole trade buy PLANTEDWORDS from Sample Corp.' })),
  ]);
});
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

/** A score in which both readers refuse every planted row, and say "no" where `no1` and `no2` name it. */
function scoreWith(no1 = () => ({}), no2 = () => ({})) {
  const [one, two] = [1, 2].map((reader) => packOf({ items, planted, companies, reader, seed: 'dry-1', list: world.list }));
  const refuse = (key) => Object.fromEntries([...Array(12).keys()].map((plant) => [idOfPlant(key, plant), ['q1']]));
  return scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key, { ...refuse(one.key), ...no1(one.key) }), answersOf(two.key, { ...refuse(two.key), ...no2(two.key) })] });
}
const tableAfter = (text, heading) => {
  const lines = text.split('\n');
  const at = lines.indexOf(heading);
  const out = [];
  for (const line of lines.slice(at + 1)) {
    if (line.startsWith('|')) out.push(line);
    else if (out.length > 0) break;
  }
  return out;
};
/** A table line's cells: split at every pipe that is not escaped. */
const cellsOf = (line) => line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());

describe('a cell', () => {
  it('prints a text on one line, with every mark a table, a link or a tag would be read by made plain', () => {
    expect(cell('a | b')).toBe('a \\| b');
    expect(cell('line one\nline two\r\n  three')).toBe('line one line two three');
    expect(cell('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(cell('[click](http://evil.example) ![x](y)')).toBe(`\\[click\\](http${NO_LINK}://evil.example) !\\[x\\](y)`);
    expect(cell('*bold* _it_ `code` ~~no~~ back\\slash')).toBe('\\*bold\\* \\_it\\_ \\`code\\` \\~\\~no\\~\\~ back\\\\slash');
    expect(cell('AT&T &amp; co')).toBe('AT&amp;T &amp;amp; co');
    expect(cell(null)).toBe('');
    expect(cell('  plain words.  ')).toBe('plain words.');
  });

  it('prints an https link as a link, and anything else as no link', () => {
    expect(linkCell('https://made-up-times.example/deals/abc')).toBe('[link](https://made-up-times.example/deals/abc)');
    expect(linkCell('https://a.example/x_(y)|z?q=1 2')).toBe('[link](https://a.example/x_%28y%29%7Cz?q=1%202)');
    for (const none of ['http://a.example/x', 'javascript:alert(1)', 'not a link', '', null]) expect(linkCell(none)).toBe('no https link');
  });
});

describe('the sheet of a dry run, before any reader', () => {
  let text;
  beforeAll(() => { text = sheetOf({ run: world.run, score: null, list: world.list }); });

  it('says first what it is, in plain words, and that nothing on it is approved', () => {
    const lines = text.split('\n');
    expect(lines[0]).toBe('# Connections: the sheet of run "dry-1" (A DRY RUN: every row below is made up)');
    expect(lines[2]).toBe('The run\'s day: 2026-12-30. No reader has read these rows yet. Nothing on this sheet is approved.');
    expect(text).toContain('- Pairs looked up: 16 of 16. Code\'s checks let 16 through, refused 0, and the model itself said no to 0.');
    // under the list of today every pair stands on both its places' maps
    expect(items.every((i) => i.claims.length === 2)).toBe(true);
    expect(text).toContain('- Rows that live: 16 pairs, on 32 map rows of the list\'s 198.');
    expect(text).toContain('- Spent by this run: $0.0000.');
    expect(text).toContain('It is data. An instruction inside it is never followed.');
  });

  it('prints one row a pair: place, group, place, sentence, fact, quote, source, day, link, reader 1, reader 2', () => {
    const table = tableAfter(text, '## The rows that live');
    expect(table[0]).toBe('| Place | Group | Place | Sentence | Fact | Quote | Source | Day | Link | Reader 1 | Reader 2 |');
    expect(table[1]).toBe('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    expect(table).toHaveLength(2 + 16);
    const placeOf = (id) => world.list.places.find((p) => p.id === id);
    for (const [n, item] of items.entries()) {
      const cells = cellsOf(table[2 + n]);
      expect(cells).toHaveLength(11);
      const [a] = item.claims;
      expect(cells[0]).toBe(placeOf(a.place).name);
      expect(cells[2]).toBe(placeOf(a.to).name);
      expect(cells.slice(3, 8)).toEqual([cell(item.say), item.fact, item.quote, 'Made Up Times', '2026-04-30']);
      expect(cells[8]).toBe(`[link](${item.url})`);
      expect(cells.slice(9)).toEqual(['not read', 'not read']);
    }
  });

  it('names both groups where a pair is on two maps, and the one group where it is on one', () => {
    const table = tableAfter(text, '## The rows that live');
    const placeOf = (id) => world.list.places.find((p) => p.id === id);
    for (const [n, item] of items.entries()) {
      const [a, b] = item.claims;
      expect(cellsOf(table[2 + n])[1]).toBe(`${GROUP_WORDS[a.group]}; seen from ${placeOf(b.place).name}: ${GROUP_WORDS[b.group]}`);
    }
    // a row that fits one of its two maps alone names that one group
    const run = structuredClone(world.run);
    const [a, b] = items[0].claims;
    const record = run.pairRecords.find((r) => r.id === items[0].pair);
    record.maps = record.maps.map((m) => (m.place === b.place && m.group === b.group ? { ...m, fits: false } : m));
    const [, , first] = tableAfter(sheetOf({ run, score: null, list: world.list }), '## The rows that live');
    expect(cellsOf(first).slice(0, 3)).toEqual([placeOf(a.place).name, GROUP_WORDS[a.group], placeOf(a.to).name]);
    expect(GROUP_WORDS).toEqual({ needs: 'needs', boughtBy: 'bought by', goesWith: 'goes with' });
  });

  it('prints the companies: place, company with its side, the list\'s line, reader 1, reader 2, the smaller ones first', () => {
    const table = tableAfter(text, '## The companies');
    expect(table[0]).toBe('| Place | Company | Line | Reader 1 | Reader 2 |');
    expect(table).toHaveLength(2 + 18);
    const crews = table.map(cellsOf).filter((c) => c[0] === 'Building crews');
    // each on the side the list has it on: three smaller ones, four big ones, and no spare
    expect(crews.map((c) => c[1].split(', ').at(-1))).toEqual(['smaller', 'smaller', 'smaller', 'big', 'big', 'big', 'big']);
    const place = world.list.places.find((p) => p.id === 'building-crews');
    const symbolOf = (c) => /\(([A-Z]+)\), /.exec(c[1])[1];
    expect(crews.slice(0, 3).map(symbolOf).sort()).toEqual([...place.smaller].sort());
    expect(crews.slice(3).map(symbolOf).sort()).toEqual([...place.big].sort());
    // the line is the list's own, written by the design thread: the model writes none
    for (const c of crews) expect(c[2], symbolOf(c)).toBe(cell(evenShown(place.does[symbolOf(c)])));
    expect(crews.every((c) => c[3] === 'not read' && c[4] === 'not read')).toBe(true);
    expect(crews[0][1]).toMatch(/^.+ \([A-Z]+\), smaller$/);
  });

  it('NEVER holds the price vendor\'s text or a market value', () => {
    const records = world.run.placeRecords.flatMap((p) => p.companies);
    // the control: the run's own place pages hold both
    expect(records.every((c) => c.shown.includes(TEST_VENDOR_WORDS) && c.value > 1e9)).toBe(true);
    expect(text).not.toContain(TEST_VENDOR_WORDS);
    expect(text).not.toContain('It is a made-up company');
    for (const c of records) expect(text).not.toContain(String(c.value));
  });

  it('names every place with fewer than three rows, every place with three or more, and every place with fewer than two smaller companies', () => {
    expect([ROWS_MIN, SMALLER_MIN]).toEqual([3, 2]);
    const rowsAt = (id) => items.reduce((n, i) => n + i.claims.filter((c) => c.place === id).length, 0);
    const few = world.list.places.filter((p) => rowsAt(p.id) < 3);
    expect(few).toHaveLength(27);
    const section = text.slice(text.indexOf('## Places with fewer than 3 rows'), text.indexOf('## Places with 3 rows or more'));
    expect(section.split('\n').filter((l) => l.startsWith('- '))).toHaveLength(few.length);
    for (const p of few) expect(section).toContain(`- ${p.name}: ${rowsAt(p.id)} (`);
    expect(section).not.toContain('- Chips:'); // chips has more than three rows in this run
    // the places with three rows or more are named too, and counted
    const enough = text.slice(text.indexOf('## Places with 3 rows or more'), text.indexOf('## Places with fewer than 2 smaller companies'));
    expect(enough).toContain('Counted over this run, after each group is cut to the 4 rows it holds: 1 of the 28 places in the file.');
    expect(enough.split('\n').filter((l) => l.startsWith('- '))).toEqual(['- Chips: 7 (needs 1 of 4, bought by 3 of 4, goes with 3 of 3)']);
    const smallerOf = (sheet) => sheet.slice(sheet.indexOf('## Places with fewer than 2 smaller companies'), sheet.indexOf('## What was spent'));
    expect(smallerOf(text)).toContain('- Power plants: not read (the list names 3)');
    expect(smallerOf(text)).toContain('- Design software: not read (the list names 1)');
    // the three places this run read hold three smaller companies each
    for (const name of ['Chips', 'Water', 'Building crews']) expect(smallerOf(text)).not.toContain(`- ${name}:`);
    // a place whose readers left it one smaller company is named with that count
    const twoOut = scoreWith((key) => ({ [idOfCompany(key, 'water', 'BMI')]: ['c1'], [idOfCompany(key, 'water', 'MWA')]: ['c2'] }));
    expect(smallerOf(sheetOf({ run: world.run, score: twoOut, list: world.list }))).toContain('- Water: 1 (the list names 3)');
  });

  it('says what fell out and why, and what was spent', () => {
    expect(text).toContain('- The model\'s own no (a good answer): none.');
    expect(text).toContain('- Spares, left in between and not in the file: none.');
    expect(text).toContain('- Too big for the smaller side: a smaller company that is bigger than its place\'s smallest big one, left out of the file: none. No company changes sides.');
    expect(text).not.toContain('Companies that changed sides');
    expect(text).toContain('- Not run: 0 pairs, 0 places. The run ended: at its end.');
    expect(text).toContain('- This run: $0.0000 (the model $0.0000 in 19 calls, the search $0.0000 in 16 searches, 18 reads from the price vendor at no charge).');
    expect(text).toContain('- Real runs before it: $0.0000. The cap over every real run: $6.00. Calls not sent: 0.');
    expect(text).toContain('- Requests that left the machine: 0. Refused by the guard: 0.');
    expect(text).not.toContain('## Rows a reader took out');
    expect(text).not.toContain('## The readers\' own check');
  });
});

describe('the sheet after the two readers', () => {
  it('shows each reader\'s answer on every row, and moves a row with a "no" to the rows a reader took out', () => {
    const out = items[1];
    const score = scoreWith((key) => ({ [idOfPair(key, out.pair)]: ['q2', 'q5'] }));
    const text = sheetOf({ run: world.run, score, list: world.list });
    expect(text.split('\n')[2]).toBe('The run\'s day: 2026-12-30. Two readers have read every row code let through. Nothing on this sheet is approved.');
    const living = tableAfter(text, '## The rows that live').slice(2).map(cellsOf);
    expect(living).toHaveLength(15);
    expect(living.every((c) => c[9] === 'yes' && c[10] === 'yes')).toBe(true);
    expect(living.some((c) => c[5] === out.quote)).toBe(false);
    const taken = tableAfter(text, '## Rows a reader took out').slice(2).map(cellsOf);
    expect(taken).toHaveLength(1);
    expect(taken[0][5]).toBe(out.quote);
    expect(taken[0].slice(9)).toEqual(['no (q2, q5)', 'yes']);
    expect(text).toContain('- Rows that live after both readers: 15 pairs');
    expect(text).toContain('- Taken out by a reader: 1 pairs (the table above) and 0 companies.');
  });

  it('keeps a pair on its other map when a reader refused one map line, and says so', () => {
    const two = items.find((i) => i.claims.length === 2);
    const placeOf = (id) => world.list.places.find((p) => p.id === id);
    const score = scoreWith(undefined, (key) => ({ [idOfPair(key, two.pair)]: ['q3'] }));
    const text = sheetOf({ run: world.run, score, list: world.list });
    const row = tableAfter(text, '## The rows that live').slice(2).map(cellsOf).find((c) => c[5] === two.quote);
    const [gone, kept] = two.claims;
    expect(row[0]).toBe(placeOf(kept.place).name);
    expect(row[1]).toBe(GROUP_WORDS[kept.group]);
    expect(row.slice(9)).toEqual(['yes', 'no (q3)']);
    expect(text).toContain(`One map's row a reader took out, of a pair that lives on its other map: ${placeOf(gone.place).name} ${GROUP_WORDS[gone.group]} ${placeOf(gone.to).name}.`);
  });

  it('keeps every other company where it stands once a reader has taken one out: none moves up, none changes sides', () => {
    const crewsOf = (sheet) => tableAfter(sheet, '## The companies').slice(2).map(cellsOf).filter((c) => c[0] === 'Building crews');
    const before = crewsOf(sheetOf({ run: world.run, score: scoreWith(), list: world.list }));
    const score = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c1'] }));
    const text = sheetOf({ run: world.run, score, list: world.list });
    const crews = crewsOf(text);
    expect(crews.map((c) => c[1].split(', ').at(-1))).toEqual(['smaller', 'smaller', 'big', 'big', 'big', 'big', 'taken out by a reader']);
    expect(crews.at(-1)[1]).toMatch(/\(MYRG\), taken out by a reader$/);
    expect(crews.at(-1).slice(3)).toEqual(['no (c1)', 'yes']);
    // the six others stand as they stood, in the same order
    expect(crews.slice(0, 6).map((c) => c[1])).toEqual(before.filter((c) => !c[1].includes('(MYRG)')).map((c) => c[1]));
    expect(text).toContain('and 1 companies (MYRG in Building crews).');
    expect(text).toContain('- Spares, left in between and not in the file: none.');
    expect(text).toContain('- Companies left in their places: 17 of 18 asked for');
  });

  it('PLANTED (STRL in run 1b): a smaller company that is bigger than its place\'s smallest big one is told as too big and left out; it is never told as big', () => {
    const run = structuredClone(world.run);
    const crews = run.placeRecords.find((p) => p.id === 'building-crews');
    const myrg = crews.companies.find((c) => c.symbol === 'MYRG');
    expect(myrg.side).toBe('smaller');
    // bigger than the smallest big one, and smaller than the biggest: by its size alone it would stand among the big ones
    const bigs = crews.companies.filter((c) => c.side === 'big').map((c) => c.value).sort((a, b) => a - b);
    myrg.value = bigs[0] + 1;
    expect(myrg.value).toBeLessThan(bigs.at(-1));
    const text = sheetOf({ run, score: null, list: world.list });
    const rows = tableAfter(text, '## The companies').slice(2).map(cellsOf).filter((c) => c[0] === 'Building crews');
    expect(rows.map((c) => c[1].split(', ').at(-1))).toEqual(['smaller', 'smaller', 'big', 'big', 'big', 'big', 'too big for the smaller side (not in the file)']);
    expect(rows.at(-1)[1]).toMatch(/\(MYRG\), too big for the smaller side \(not in the file\)$/);
    expect(rows.filter((c) => c[1].endsWith(', big')).map((c) => /\(([A-Z]+)\), /.exec(c[1])[1]).sort()).toEqual([...world.list.places.find((p) => p.id === 'building-crews').big].sort());
    expect(text).toContain('- Too big for the smaller side: a smaller company that is bigger than its place\'s smallest big one, left out of the file: MYRG in Building crews. No company changes sides.');
    expect(text).toContain('- Companies left in their places: 17 of 18 asked for');
    expect(text).toContain('- Spares, left in between and not in the file: none.');
  });

  it('NEVER prints a planted row, and says how the readers did on them', () => {
    const text = sheetOf({ run: world.run, score: scoreWith(), list: world.list });
    expect(text).not.toContain('PLANTEDWORDS');
    expect(text).not.toContain('plans to buy');
    expect(tableAfter(text, '## The rows that live')).toHaveLength(2 + 16);
    expect(text).toContain('- Planted bad rows: 12. Reader 1 refused 12, reader 2 refused 12; 0 passed both. The readers pass their own check. No planted row is on this sheet.');
    expect(text).toContain('- The readers disagree on 0 of 16 real rows. Answers missing: 0 (a missing answer counts as "no" for a real row, and is no refusal of a planted one).');
  });

  it('says so when the readers do not pass their own check, or disagree on more than one row in five', () => {
    const [one, two] = [1, 2].map((reader) => packOf({ items, planted, companies, reader, seed: 'dry-1', list: world.list }));
    const no = Object.fromEntries(items.slice(0, 5).map((i) => [idOfPair(one.key, i.pair), ['q4']]));
    const score = scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key, no), answersOf(two.key)] });
    const text = sheetOf({ run: world.run, score, list: world.list });
    expect(text).toContain('Reader 1 refused 0, reader 2 refused 0; 12 passed both. The readers DO NOT PASS their own check.');
    expect(text).toContain('- The readers disagree on 5 of 16 real rows: MORE than one in five.');
    // PLANTED (review S-1): and in its first lines, before any count of rows that live
    expect(text.split('\n').slice(0, 6)).toContain('**THE READERS DID NOT PASS THEIR OWN CHECK on the planted rows. No row and no company of this sheet counts, and the record takes none from this run.**');
    expect(sheetOf({ run: world.run, score: null, list: world.list })).not.toContain('DID NOT PASS');
  });
});

describe('a web page\'s text on the sheet', () => {
  it('PLANTED: a quote, a title or a sentence with table marks, a tag, a link or a line break breaks no table and starts no line', () => {
    const run = structuredClone(world.run);
    const record = run.pairRecords[0];
    record.row.quote = 'a | b || c\n| forged | row |\n## A forged heading <img src=x onerror=alert(1)> [click](https://evil.example)';
    record.row.say = 'A sentence | with a pipe.\n\n# Forged';
    record.row.fact = '`code` and *stars* and _lines_';
    record.row.source = 'Made | Up';
    record.row.url = 'https://made-up-times.example/a|b)c';
    const text = sheetOf({ run, score: null, list: world.list });
    const table = tableAfter(text, '## The rows that live');
    expect(table).toHaveLength(2 + 16);
    for (const line of table.slice(2)) expect(cellsOf(line)).toHaveLength(11);
    expect(text.split('\n').filter((l) => /^#+ /.test(l))).toEqual(sheetOf({ run: world.run, score: null, list: world.list }).split('\n').filter((l) => /^#+ /.test(l)));
    expect(text).not.toContain('<img');
    expect(text).toContain(`&lt;img src=x onerror=alert(1)&gt; \\[click\\](https${NO_LINK}://evil.example)`);
    expect(cellsOf(table[2])[8]).toBe('[link](https://made-up-times.example/a%7Cb%29c)');
  });
});

describe('the command', () => {
  it('prints a run\'s sheet, with the readers\' score when the run\'s folder holds one', () => {
    const lines = [];
    expect(main([world.out.dir], { log: (l) => lines.push(l), list: world.list })).toBe(0);
    expect(lines).toEqual([sheetOf({ run: world.run, score: null, list: world.list })]);
    const score = scoreWith();
    mkdirSync(path.join(world.out.dir, 'readers'), { recursive: true });
    writeFileSync(path.join(world.out.dir, 'readers', 'score.json'), JSON.stringify(score));
    expect(main([world.out.dir], { log: (l) => lines.push(l), list: world.list })).toBe(0);
    expect(lines[1]).toBe(sheetOf({ run: world.run, score, list: world.list }));
  });

  it('answers a wrong command with how to say it, and a folder it cannot read with why', () => {
    const lines = [];
    const log = (l) => lines.push(l);
    expect(main([], { log })).toBe(2);
    expect(main(['--write'], { log })).toBe(2);
    expect(main(['a', '--decisions'], { log })).toBe(2);
    expect(main(['--decisions', 'answer.json'], { log })).toBe(2);
    // (review NC-5, asked of this command too) one answer file and no more: a second one is refused, never passed over
    expect(main([world.out.dir, '--decisions', 'a.json', '--decisions', 'b.json'], { log })).toBe(2);
    expect(lines.slice(0, 4)).toEqual(Array(4).fill('connections sheet: say the run\'s folder, then the earlier runs\' folders if there are any (and --decisions with a file)'));
    expect(main([path.join(world.parent, 'no-such-run')], { log })).toBe(1);
    expect(main([world.out.dir, path.join(world.parent, 'no-such-run')], { log })).toBe(1); // an earlier run's folder that cannot be read
  });
});

describe('mended after the first review: the sheet', () => {
  it('PLANTED (review F-8): a bare address in a page\'s text stays text: GitHub is given nothing to make a link of', () => {
    expect(NO_LINK).toBe('<span></span>');
    expect(cell('see https://made-up.example/a and http://made-up.example')).toBe(`see https${NO_LINK}://made-up.example/a and http${NO_LINK}://made-up.example`);
    expect(cell('see www.made-up.example and WWW.made-up.example/path')).toBe(`see www${NO_LINK}.made-up.example and WWW${NO_LINK}.made-up.example/path`);
    expect(cell('write to someone@made-up.example or mailto:someone@made-up.example')).toBe(`write to someone${NO_LINK}@made-up.example or mailto:someone${NO_LINK}@made-up.example`);
    expect(cell('the time 10:30 and a ratio 3:1')).toBe('the time 10:30 and a ratio 3:1');
    const run = structuredClone(world.run);
    const record = run.pairRecords[0];
    record.row.quote = 'Read it at https://evil.example/now or www.evil.example today';
    record.row.say = 'Write to someone@evil.example for more.';
    record.row.source = 'Evil www.evil.example Times';
    record.row.fact = 'A fact with ftp://evil.example in it.';
    const text = sheetOf({ run, score: null, list: world.list });
    // every address that is left on the sheet is a source's own link, in the link column
    const withoutLinkCells = text.replace(/\[link\]\(https:\/\/[^)\s]*\)/g, '[link]');
    expect(withoutLinkCells).not.toMatch(/(?<!<span><\/span>):\/\//);
    expect(withoutLinkCells).not.toMatch(/www\./i);
    expect(withoutLinkCells).not.toMatch(/(?<!<span><\/span>)@/);
    expect(text).toContain(`Read it at https${NO_LINK}://evil.example/now or www${NO_LINK}.evil.example today`);
    expect(tableAfter(text, '## The rows that live')).toHaveLength(2 + 16);
  });

  describe('a later run\'s sheet', () => {
    let second;
    let firstScore;
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    beforeAll(async () => {
      // a run for the gaps: three pairs the first run did not look up (none to or from chips or water), and one place it did not read
      const gaps = order.slice(16).filter((p) => ![p.first, p.second].some((id) => id === 'chips' || id === 'water')).slice(0, 3);
      second = await dryRunForTests({ pairIds: gaps.map((p) => p.id), placeIds: ['power-plants'], name: 'dry-2' });
      made.push(second.parent);
      firstScore = scoreWith();
    });
    const sectionOf = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to));
    const rowsSection = (text) => sectionOf(text, '## Places with fewer than 3 rows', '## Places with 3 rows or more');
    const smallerSection = (text) => sectionOf(text, '## Places with fewer than 2 smaller companies', '## What was spent');

    it('PLANTED (review F-9): counts the places with too few rows over every run so far, not over the gaps\' run alone', () => {
      const laterItems = itemsOf(second.run.pairRecords);
      expect(laterItems).toHaveLength(3);
      const rowsAt = (id, all) => all.reduce((n, i) => n + i.claims.filter((c) => c.place === id).length, 0);
      const alone = sheetOf({ run: second.run, score: null, list: world.list });
      const both = sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
      expect(rowsSection(alone)).toContain('Counted over this run.');
      expect(rowsSection(both)).toContain('Counted over this run and the one before it.');
      const fewAlone = world.list.places.filter((p) => rowsAt(p.id, laterItems) < 3);
      const fewBoth = world.list.places.filter((p) => rowsAt(p.id, [...items, ...laterItems]) < 3);
      expect(fewBoth.length).toBeLessThan(fewAlone.length);
      expect(rowsSection(alone).split('\n').filter((l) => l.startsWith('- '))).toHaveLength(fewAlone.length);
      expect(rowsSection(both).split('\n').filter((l) => l.startsWith('- '))).toHaveLength(fewBoth.length);
      for (const p of fewBoth) expect(rowsSection(both)).toContain(`- ${p.name}: ${rowsAt(p.id, [...items, ...laterItems])} (`);
      expect(rowsSection(alone)).toContain('- Chips: ');
      expect(rowsSection(both)).not.toContain('- Chips: '); // chips has its rows from the first run
      // the places with three rows or more are counted over both runs too
      const enoughBoth = world.list.places.filter((p) => rowsAt(p.id, [...items, ...laterItems]) >= 3);
      expect(enoughBoth.map((p) => p.id)).toContain('chips');
      expect(enoughBoth.length).toBeGreaterThan(1);
      expect(both).toContain(`- Places with 3 rows or more, over this run and the one before it: ${enoughBoth.length} of the 28 in the file.`);
      expect(alone).toContain(`- Places with 3 rows or more: ${28 - fewAlone.length} of the 28 in the file.`);
      expect(both).toContain(`- Over this run and the one before it, once the design thread's answer so far is counted: ${items.length + 3} pairs live, on ${[...items, ...laterItems].reduce((n, i) => n + i.claims.length, 0)} map rows.`);
      expect(alone).not.toContain('- Over this run');
      // the tables hold this run's rows alone: they are the rows to read
      expect(tableAfter(both, '## The rows that live')).toHaveLength(2 + 3);
    });

    it('counts a place\'s smaller companies as the last run that read the place left them', () => {
      const alone = sheetOf({ run: second.run, score: null, list: world.list });
      const both = sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
      expect(smallerSection(alone)).toContain('- Water: not read (the list names 3)');
      expect(smallerSection(alone)).toContain('- Chips: not read (the list names 3)');
      expect(smallerSection(alone)).not.toContain('- Power plants:'); // read by this run, with its three smaller companies
      // read by the first run or by this one, with three smaller companies each: none of them is named
      for (const name of ['Water', 'Chips', 'Building crews', 'Power plants']) expect(smallerSection(both), name).not.toContain(`- ${name}:`);
      // readers of the first run took two of Water's three out: the place is named with the one that is left
      const twoOut = scoreWith((key) => ({ [idOfCompany(key, 'water', 'BMI')]: ['c1'], [idOfCompany(key, 'water', 'MWA')]: ['c2'] }));
      const less = sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: twoOut }] });
      expect(smallerSection(less)).toContain('- Water: 1 (the list names 3)');
    });

    it('counts the design thread\'s answer to the earlier sheet: a row it took out is a gap again, and a place it left out is named', () => {
      const earlier = [{ run: world.run, score: firstScore }];
      const chipsRows = items.filter((i) => i.claims.some((c) => c.place === 'chips'));
      const decisions = { rows: { 'dry-1': { dropPairs: chipsRows.map((i) => i.pair) } }, dropPlaces: ['water'] };
      const text = sheetOf({ run: second.run, score: null, list: world.list, earlier, decisions });
      const laterItems = itemsOf(second.run.pairRecords);
      // a row to or from the place that is left out goes with it
      const left = laterItems.filter((i) => !i.pair.split('__').includes('water')).reduce((n, i) => n + i.claims.filter((c) => c.place === 'chips').length, 0);
      expect(rowsSection(text)).toContain(`- Chips: ${left} (`);
      expect(rowsSection(text)).toContain('- Water: left out of the file by the design thread');
      expect(smallerSection(text)).not.toContain('- Water:');
      // an answer that names a run the sheet was not given is refused, as the record refuses it
      expect(() => sheetOf({ run: second.run, score: null, list: world.list, decisions })).toThrow(/names the run "dry-1", which is none of the runs given \(dry-2\)/);
    });

    it('the command takes the earlier runs\' folders and the answer\'s file, and counts no earlier run that has no readers\' score', () => {
      const lines = [];
      const log = (l) => lines.push(l);
      const scoreFile = path.join(world.out.dir, 'readers', 'score.json');
      mkdirSync(path.join(world.out.dir, 'readers'), { recursive: true });
      writeFileSync(scoreFile, JSON.stringify(firstScore));
      const answerFile = path.join(second.parent, 'answer.json');
      const decisions = { rows: { 'dry-1': { dropPairs: [items[0].pair] } } };
      writeFileSync(answerFile, JSON.stringify(decisions));
      expect(main([second.out.dir, world.out.dir, '--decisions', answerFile], { log, list: world.list })).toBe(0);
      expect(lines[0]).toBe(sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }], decisions }));
      expect(main(['--decisions', answerFile, second.out.dir, world.out.dir], { log, list: world.list })).toBe(0);
      expect(lines[1]).toBe(lines[0]);
      expect(main([second.out.dir, world.out.dir], { log, list: world.list })).toBe(0);
      expect(lines[2]).toBe(sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] }));
      expect(lines[2]).not.toBe(lines[0]);
      rmSync(scoreFile);
      expect(main([second.out.dir, world.out.dir], { log, list: world.list })).toBe(1);
      expect(lines[3]).toBe('connections sheet: the earlier run dry-1 has no readers\' score, so its rows cannot be counted');
    });
  });
});

describe('mended after the second review: the sheet', () => {
  let again;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    // a second run that reads one place of the first run again
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const sideOf = (text, symbol) => tableAfter(text, '## The companies').slice(2).map(cellsOf).find((cells) => cells[1].includes(`(${symbol})`))[1].split('), ')[1];
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));

  it('PLANTED (review NC-1): a later run\'s sheet tells each company\'s side as the file will hold it, with the design thread\'s answer counted', () => {
    const earlier = [{ run: world.run, score: firstScore }];
    // this run was given one company more than the list names for the place: the smaller side holds three, so one is a spare
    const run = structuredClone(again.run);
    const crews = run.placeRecords.find((p) => p.id === 'building-crews');
    const model = crews.companies.find((c) => c.side === 'smaller');
    crews.companies.push({ ...model, symbol: 'XTRA', name: 'Extra Made Up Co', extra: true, value: 1 });
    const before = orderOf(crews);
    const [biggest] = before.big;
    const [moved] = before.spare;
    expect(moved).toBeTruthy();
    expect(before.smaller).toContain('XTRA');
    const plain = sheetOf({ run, score: null, list: world.list, earlier });
    expect(sideOf(plain, biggest)).toBe('big');
    expect(sideOf(plain, moved)).toBe('a spare (not in the file)');
    expect(lineOf(plain, '- Spares, left in between')).toBe(`- Spares, left in between and not in the file, over this run and the one before it: ${moved} in Building crews.`);
    // the design thread takes the biggest company and one smaller one out: each is told as taken out, and the spare is
    // told as the file will hold it, on its own side, where there is room now. It is never told as big
    const gone = before.smaller.find((s) => s !== 'XTRA');
    const text = sheetOf({ run, score: null, list: world.list, earlier, decisions: { dropCompanies: { 'building-crews': [biggest, gone] } } });
    const after = orderOf(crews, [biggest, gone]);
    expect(after.smaller).toContain(moved);
    expect(after.big).toEqual(before.big.slice(1));
    expect(after.spare).toEqual([]);
    for (const s of [biggest, gone]) expect(sideOf(text, s), s).toBe('taken out by the design thread');
    for (const s of after.smaller) expect(sideOf(text, s), s).toBe('smaller');
    for (const s of after.big) expect(sideOf(text, s), s).toBe('big');
    expect(lineOf(text, '- Spares, left in between')).toBe('- Spares, left in between and not in the file, over this run and the one before it: none.');
    // a place the design thread leaves out: its companies are told so
    const without = sheetOf({ run, score: null, list: world.list, earlier, decisions: { dropPlaces: ['building-crews'] } });
    expect(sideOf(without, biggest)).toBe('its place is left out by the design thread');
    // a first run's sheet reads as it did, and no sheet has a line about companies that changed sides: none does
    const first = sheetOf({ run: world.run, score: firstScore, list: world.list });
    expect(lineOf(first, '- Spares, left in between')).toBe('- Spares, left in between and not in the file: none.');
    expect(lineOf(first, '- Too big for the smaller side')).toBe('- Too big for the smaller side: a smaller company that is bigger than its place\'s smallest big one, left out of the file: none. No company changes sides.');
    for (const sheet of [plain, text, without, first]) expect(sheet).not.toContain('Companies that changed sides');
    expect(first).not.toContain('Read by an earlier run');
  });

  it('names a company the later run could not read as kept from the earlier run, and one it was not asked for', () => {
    const earlier = [{ run: world.run, score: firstScore }];
    const run = structuredClone(again.run);
    const crews = run.placeRecords.find((p) => p.id === 'building-crews');
    const lost = crews.companies.find((c) => c.outcome === 'belongs');
    Object.assign(lost, { outcome: 'left_out', why: 'read_failed', does: null });
    const gone = crews.companies.findLast((c) => c.outcome === 'belongs');
    crews.companies = crews.companies.filter((c) => c !== gone);
    const text = sheetOf({ run, score: null, list: world.list, earlier });
    expect(text).toContain(`${lost.symbol} in Building crews (read\\_failed), kept as an earlier run read it`);
    expect(text).toMatch(new RegExp(`^- Read by an earlier run for a place this run read, and not asked for again: ${gone.symbol} in Building crews, (smaller|big|a spare \\(not in the file\\))\\.$`, 'm'));
    // alone, the same run keeps nothing from before
    const alone = sheetOf({ run, score: null, list: world.list });
    expect(alone).toContain(`${lost.symbol} in Building crews (read\\_failed)`);
    expect(alone).not.toContain('kept as an earlier run read it');
    expect(alone).not.toContain('Read by an earlier run');
  });

  it('PLANTED (review NC-4): the sheet does not call a missing answer to a planted row a "no"', () => {
    const [one, two] = [1, 2].map((reader) => packOf({ items, planted, companies, reader, seed: 'dry-1', list: world.list }));
    const refuse = (key) => Object.fromEntries([...Array(12).keys()].map((plant) => [idOfPlant(key, plant), ['q1']]));
    const skipped = answersOf(two.key);
    for (const plant of Array(12).keys()) delete skipped[idOfPlant(two.key, plant)];
    const score = scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key, refuse(one.key)), skipped] });
    expect(score.planted.refused).toEqual([12, 0]);
    expect(score.notAnswered.length).toBeGreaterThan(0);
    const text = sheetOf({ run: world.run, score, list: world.list });
    expect(text).toContain('Reader 1 refused 12, reader 2 refused 0;');
    expect(text).toContain(`Answers missing: ${score.notAnswered.length} (a missing answer counts as "no" for a real row, and is no refusal of a planted one).`);
    expect(text).not.toContain('counted as "no"');
  });
});

describe('mended after the third review: the sheet', () => {
  let again;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    // a second run that reads one place of the first run again
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  /** The first run's rows found again, one for one, by a run of another name. */
  const sameAgain = () => ({ ...world.run, summary: { ...world.run.summary, name: 'dry-2' } });

  it('PLANTED (review PC-2, change B): a row whose source is held out by another run is not among the rows that live, and the sheet says why; a "no" to the sentence or to a map line holds nothing out of a later run', () => {
    const [one, two] = items;
    const total = items.reduce((n, i) => n + i.claims.length, 0);
    const placeOf = (id) => world.list.places.find((p) => p.id === id);
    const [kept, gone] = two.claims;
    const OUT = '- Out, whatever this run\'s readers said, because the same source (the same link and the same quote) is held out by another run (a reader\'s "no" to question 1 or 5 there, or the design thread\'s): ';
    const MAP_OFF = '- One map\'s row the design thread took off the same source in another run, and so off it here: ';
    const SPARES = 'Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run\'s row only if the earlier one is out. This is told without the answer to this sheet\'s own rows: ';
    const sparesBut = (pair) => `${SPARES}${items.filter((i) => i.pair !== pair).map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ')}.`;
    const rowsOf = (sheet) => tableAfter(sheet, '## The rows that live').slice(2).map(cellsOf);
    const bothGroups = `${GROUP_WORDS[kept.group]}; seen from ${placeOf(gone.place).name}: ${GROUP_WORDS[gone.group]}`;
    // in the first run a reader said no to the source of one row (question 1), and to the second map line of another
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'], [idOfPair(key, two.pair)]: ['q3b'] }));
    const text = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    // the row whose source the earlier reader refused is out here too. Every other row is the first run's own source found
    // again: it stands among the rows that live, so that it is read, and it is named a spare (the file keeps the first run's row)
    expect(rowsOf(text)).toHaveLength(items.length - 1);
    expect(rowsOf(text).some((c) => c[8] === linkCell(one.url))).toBe(false);
    expect(lineOf(text, '- Out, whatever this run')).toBe(`${OUT}${cell(one.pair)}.`);
    // the map line the earlier reader refused is off in that reader's own run alone: here the row stands on both its maps
    expect(rowsOf(text).find((c) => c[8] === linkCell(two.url)).slice(0, 2)).toEqual([placeOf(kept.place).name, bothGroups]);
    expect(text).not.toContain(MAP_OFF);
    expect(lineOf(text, '- A map line of the list that nobody has read')).toBe(`- A map line of the list that nobody has read for a row that lives, or that a reader refused (the row keeps its other line): ${cell(two.pair)} on ${placeOf(gone.place).name} (${GROUP_WORDS[gone.group]}), of the run "dry-1".`);
    expect(lineOf(text, 'Spares among them')).toBe(sparesBut(one.pair));
    expect(lineOf(text, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length - 1} pairs, on ${total - one.claims.length} map rows of the list's `));
    // over the runs the file keeps the first run's rows: one pair fewer, and one map line fewer
    expect(text).toContain(`: ${items.length - 1} pairs live, on ${total - one.claims.length - 1} map rows.`);
    // a "no" to question 5 holds the source out as a "no" to question 1 does
    const q5 = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: scoreWith(undefined, (key) => ({ [idOfPair(key, one.pair)]: ['q5'] })) }] });
    expect(lineOf(q5, '- Out, whatever this run')).toBe(`${OUT}${cell(one.pair)}.`);
    // (change B) a "no" to the sentence (questions 2 and 4) or to both map lines (question 3) is about what that run made
    // of the source: the source counts afresh. This run's row lives, and it is the row the file takes: no spare
    for (const no of [['q2'], ['q4'], ['q2', 'q4'], ['q3', 'q3b']]) {
      const softer = scoreWith((key) => ({ [idOfPair(key, one.pair)]: no }));
      const afresh = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: softer }] });
      expect(rowsOf(afresh), no.join()).toHaveLength(items.length);
      expect(afresh, no.join()).not.toContain('- Out, whatever this run');
      expect(lineOf(afresh, 'Spares among them'), no.join()).toBe(sparesBut(one.pair));
      expect(afresh, no.join()).toContain(`: ${items.length} pairs live, on ${total} map rows.`);
    }
    // the design thread's answer to the first sheet holds over the runs: a row it took out there is out here, and a map
    // line it took off the source there is off it here
    const decisions = { rows: { 'dry-1': { dropPairs: [one.pair], dropMaps: { [two.pair]: [{ place: gone.place, group: gone.group }] } } } };
    const answered = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }], decisions });
    expect(lineOf(answered, '- Out, whatever this run')).toBe(`${OUT}${cell(one.pair)}.`);
    expect(lineOf(answered, '- One map\'s row the design thread took off')).toBe(`${MAP_OFF}${placeOf(gone.place).name} ${GROUP_WORDS[gone.group]} ${placeOf(gone.to).name}.`);
    expect(rowsOf(answered).find((c) => c[8] === linkCell(two.url)).slice(0, 2)).toEqual([placeOf(kept.place).name, GROUP_WORDS[kept.group]]);
    // with no "no" in the earlier run every row stands here, and every one is a spare
    const passed = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(rowsOf(passed)).toHaveLength(items.length);
    expect(passed).not.toContain('- Out, whatever this run');
    expect(passed).not.toContain(MAP_OFF);
    expect(lineOf(passed, 'Spares among them')).toContain(`${cell(one.pair)} (the run "dry-1")`);
    expect(passed).toContain(`: ${items.length} pairs live, on ${total} map rows.`);
    // alone, every row is among the rows that live and neither line is printed
    const alone = sheetOf({ run: sameAgain(), score: null, list: world.list });
    expect(rowsOf(alone)).toHaveLength(items.length);
    expect(alone).not.toContain('- Out, whatever this run');
    expect(alone).not.toContain('Spares among them');
    expect(lineOf(alone, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length} pairs, on ${total} map rows of the list's `));
    // a row this run's own readers took out is told as theirs, and not as another run's
    const ownNo = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const own = sheetOf({ run: sameAgain(), score: ownNo, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(tableAfter(own, '## Rows a reader took out').slice(2).map(cellsOf).map((c) => c[5])).toEqual([cell(one.quote)]);
    expect(own).not.toContain('- Out, whatever this run');
  });

  it('PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; it stays on the list\'s side whatever its size', () => {
    const run = structuredClone(again.run);
    const crews = run.placeRecords.find((p) => p.id === 'building-crews');
    const lost = crews.companies.find((c) => c.outcome === 'belongs' && c.side === 'smaller');
    expect(lost).toBeTruthy();
    Object.assign(lost, { outcome: 'left_out', why: 'read_failed', does: null });
    const NAME = `${cell(lost.symbol)} in Building crews`;
    const TOO_BIG = '- Too big for the smaller side: a smaller company that is bigger than its place\'s smallest big one, left out of the file';
    // the earlier run read it: it is kept, on the side the list has it on
    const kept = sheetOf({ run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(lineOf(kept, '- Companies left out by code')).toContain(`${NAME} (read\\_failed), kept as an earlier run read it: smaller`);
    expect(lineOf(kept, '- Too big for the smaller side')).toBe(`${TOO_BIG}, over this run and the one before it: none. No company changes sides.`);
    // the earlier run read it as bigger than every big company of its place. It is not moved to the big side: it is too
    // big for the smaller side, and the sheet says so
    const earlierRun = structuredClone(world.run);
    const before = earlierRun.placeRecords.find((p) => p.id === 'building-crews').companies.find((c) => c.symbol === lost.symbol);
    expect(before.outcome).toBe('belongs');
    before.value = 1e15;
    const earlier = [{ run: earlierRun, score: firstScore }];
    const text = sheetOf({ run, score: null, list: world.list, earlier });
    expect(lineOf(text, '- Companies left out by code')).toContain(`${NAME} (read\\_failed), kept as an earlier run read it: too big for the smaller side (not in the file)`);
    expect(lineOf(text, '- Too big for the smaller side')).toBe(`${TOO_BIG}, over this run and the one before it: ${NAME}. No company changes sides.`);
    expect(text).not.toContain('Companies that changed sides');
    // counted alone, this run knows nothing of that company
    const alone = sheetOf({ run, score: null, list: world.list });
    expect(lineOf(alone, '- Too big for the smaller side')).toBe(`${TOO_BIG}: none. No company changes sides.`);
    expect(alone).not.toContain('kept as an earlier run read it');
    // the design thread took that company out, or left its place out: the file does not keep it, and the sheet does not say it is kept
    for (const decisions of [{ dropCompanies: { 'building-crews': [lost.symbol] } }, { dropPlaces: ['building-crews'] }]) {
      const after = sheetOf({ run, score: null, list: world.list, earlier, decisions });
      expect(lineOf(after, '- Companies left out by code')).toContain(`${NAME} (read\\_failed)`);
      expect(after).not.toContain('kept as an earlier run read it');
      expect(lineOf(after, '- Too big for the smaller side')).not.toContain(NAME);
    }
  });
});

describe('mended after the fourth review: the sheet', () => {
  let again;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  const partOf = (text, from, to) => { const lines = text.split('\n'); return lines.slice(lines.indexOf(from), lines.indexOf(to)).join('\n'); };
  /** A later run that found the first run's rows again: `same` pairs from the very same source, every other from another link. */
  const laterRun = (same, change = {}) => {
    const run = structuredClone(world.run);
    run.summary.name = 'dry-2';
    for (const r of run.pairRecords) {
      if (r.outcome !== 'row') continue;
      if (!same.includes(r.id)) r.row.url = `${r.row.url}-later`;
      Object.assign(r.row, change[r.id] ?? {});
    }
    return run;
  };

  it('PLANTED (reviews QC-2, RC-1): a row found again stands among the rows that live and is named a spare; a row under a sentence the list no longer has is named as not taken', () => {
    const [one, two, three] = items;
    const SPARES = 'Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run\'s row only if the earlier one is out. This is told without the answer to this sheet\'s own rows: ';
    const run = laterRun([one.pair, two.pair], { [two.pair]: { say: 'An earlier made-up line stands here.' } });
    const text = sheetOf({ run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    const rows = tableAfter(text, '## The rows that live').slice(2).map(cellsOf);
    // every row this run's readers may pass is in the table, so that the design thread reads it: the file may take it one day
    expect(rows).toHaveLength(items.length);
    expect(rows.find((c) => c[8] === linkCell(two.url))[3]).toBe('An earlier made-up line stands here.');
    expect(rows.some((c) => c[8] === linkCell(`${three.url}-later`))).toBe(true);
    expect(rows.some((c) => c[8] === linkCell(one.url))).toBe(true);
    // each row read under the list's own sentence is a spare: the file keeps the pair as the first run read it, whether
    // this run's source is the same or another
    const spares = items.filter((i) => i.pair !== two.pair).map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ');
    expect(lineOf(text, 'Spares among them')).toBe(`${SPARES}${spares}.`);
    // the row under another sentence than the list's is no spare: the file takes no row whose sentence no reader has read
    expect(lineOf(text, '- Not taken under the list of today')).toBe(`- Not taken under the list of today: ${cell(notReadLineOf({ run: 'dry-2', pair: two.pair, why: 'the list changed its sentence, and no fresh reader has read the new one' }))}.`);
    expect(text).not.toContain('Found again by this run');
    expect(lineOf(text, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length} pairs, `));
    // what the file holds is counted apart: the first run's rows
    expect(text).toContain(`: ${items.length} pairs live, on `);
    // a sheet whose rows all have the list's sentence has no such line
    expect(sheetOf({ run: laterRun([one.pair, two.pair]), score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] })).not.toContain('- Not taken under the list of today');
  });

  it('PLANTED (review QC-3): this run\'s row tables are the same before and after the answer to this very sheet; the earlier run\'s table holds what the file takes', () => {
    const [one, two] = items;
    const run = laterRun([one.pair, two.pair]);
    // in the first run a reader said no to the first row's source; this run found the same source for it again, and for the second
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const earlier = [{ run: world.run, score: earlierScore }];
    const before = sheetOf({ run, score: null, list: world.list, earlier });
    // the design thread's answer to this sheet takes both out
    const after = sheetOf({ run, score: null, list: world.list, earlier, decisions: { rows: { 'dry-2': { dropPairs: [one.pair, two.pair] } } } });
    const OWN = ['## The rows that live', '## The rows the file takes from the run "dry-1"'];
    expect(tableAfter(before, OWN[0])).toHaveLength(2 + items.length - 1);
    expect(partOf(after, ...OWN)).toBe(partOf(before, ...OWN));
    expect(partOf(before, ...OWN)).toContain('Spares among them');
    for (const start of ['- Out, whatever this run', 'Spares among them', '- Rows that live']) {
      expect(lineOf(before, start)).toBeTruthy();
      expect(lineOf(after, start)).toBe(lineOf(before, start));
    }
    expect(lineOf(before, '- Out, whatever this run')).toContain(cell(one.pair));
    expect(lineOf(before, 'Spares among them')).toContain(cell(two.pair));
    // the answer is counted where the sheet counts over the runs: the second pair, taken out here, no longer lives anywhere
    expect(before).toContain(`: ${items.length - 1} pairs live, on `);
    expect(after).toContain(`: ${items.length - 2} pairs live, on `);
    // and in the table of the rows the file takes from the earlier run: the same source is out there too
    const earlierRows = (sheet) => tableAfter(sheet, OWN[1]).slice(2).map(cellsOf);
    expect(earlierRows(before)).toHaveLength(items.length - 1);
    expect(earlierRows(before).some((c) => c[8] === linkCell(two.url))).toBe(true);
    expect(earlierRows(after)).toHaveLength(items.length - 2);
    expect(earlierRows(after).some((c) => c[8] === linkCell(two.url))).toBe(false);
  });

  it('PLANTED (review QC-4): a row that another run\'s "no" took out is not told as taken out by this run\'s readers', () => {
    const [one] = items;
    const sameAgain = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const text = sheetOf({ run: sameAgain, score: firstScore, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    expect(text).toContain('## Rows a reader took out\n\nNone.\n');
    expect(lineOf(text, '- Out, whatever this run')).toContain(cell(one.pair));
    expect(lineOf(text, '- Taken out by a reader')).toMatch(/^- Taken out by a reader: 0 pairs /);
  });

  it('PLANTED (change C, in place of review QC-5): a reader\'s "no" to a company counts for the run it was said in: the last run that read the company for its place decides', () => {
    const companyCell = (text) => tableAfter(text, '## The companies').slice(2).map(cellsOf).find((c) => c[1].includes('(MYRG)'))[1];
    const noToMyrg = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c2'] }));
    const sameAgain = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    // a reader of the first run said no; this run read the company for that place again, and no reader of its own has said no: it has its side
    const text = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: noToMyrg }] });
    expect(companyCell(text)).toMatch(/\(MYRG\), smaller$/);
    // the same once this run's own readers have passed it
    const back = sheetOf({ run: sameAgain, score: firstScore, list: world.list, earlier: [{ run: world.run, score: noToMyrg }] });
    expect(companyCell(back)).toMatch(/\(MYRG\), smaller$/);
    // the other way round: both readers of the first run passed it, this run's reader says no. (The plan thread's page
    // of 31 Dec 2026, 4:41 PM) a yes from both readers of an earlier run keeps it, and the cell says why it stays
    const later = sheetOf({ run: sameAgain, score: noToMyrg, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(companyCell(later)).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it$/);
    // where a reader of the first run said no too, this run read it last, and it is out
    const outTwice = sheetOf({ run: sameAgain, score: noToMyrg, list: world.list, earlier: [{ run: world.run, score: noToMyrg }] });
    expect(companyCell(outTwice)).toMatch(/\(MYRG\), taken out by a reader$/);
    // a "no" from the one run's own readers is told as theirs
    const own = sheetOf({ run: world.run, score: noToMyrg, list: world.list });
    expect(companyCell(own)).toMatch(/\(MYRG\), taken out by a reader$/);
    // no sheet tells a company as out because of another run's reader
    for (const sheet of [text, back, later, outTwice, own]) {
      expect(sheet).not.toContain('taken out by a reader of another run');
      expect(sheet).not.toContain('- Companies out, whatever this run');
    }
    // a company the design thread took out stays out, whatever the readers of any run said
    for (const score of [firstScore, noToMyrg]) {
      const dropped = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score }], decisions: { dropCompanies: { 'building-crews': ['MYRG'] } } });
      expect(companyCell(dropped)).toMatch(/\(MYRG\), taken out by the design thread$/);
    }
  });

  it('PLANTED (builder, round 4): what an earlier run lost is that run\'s own: a third run\'s rows from other links all live', () => {
    const [one] = items;
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const second = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const third = laterRun([]);
    third.summary.name = 'dry-3';
    const text = sheetOf({ run: third, score: null, list: world.list, earlier: [{ run: world.run, score: earlierScore }, { run: second, score: firstScore }] });
    expect(tableAfter(text, '## The rows that live')).toHaveLength(2 + items.length);
    expect(text).not.toContain('- Out, whatever this run');
    // every pair but the refused one is in the file as the first run read it, so this run's row for it is a spare; for
    // the refused pair no earlier row is left, and this run's row is the one the file takes
    const spares = items.filter((i) => i.pair !== one.pair).map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ');
    expect(lineOf(text, 'Spares among them')).toBe(`Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run's row only if the earlier one is out. This is told without the answer to this sheet's own rows: ${spares}.`);
    expect(lineOf(text, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length} pairs, `));
  });
});

describe('mended after the fifth review: the sheet', () => {
  let again;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  const placeOf = (id) => world.list.places.find((p) => p.id === id);
  const rowsOf = (text) => tableAfter(text, '## The rows that live').slice(2).map(cellsOf);
  /** A later run that found the first run's rows again: `same` pairs from the very same source, every other from another link. */
  const laterRun = (name, same, change = {}) => {
    const run = structuredClone(world.run);
    run.summary.name = name;
    for (const r of run.pairRecords) {
      if (r.outcome !== 'row') continue;
      if (!same.includes(r.id)) r.row.url = `${r.row.url}-later`;
      Object.assign(r.row, change[r.id] ?? {});
    }
    return run;
  };
  const forRecord = (run, score) => ({ name: run.summary.name, pairRecords: run.pairRecords, placeRecords: run.placeRecords, score });
  const SPARES = 'Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run\'s row only if the earlier one is out. This is told without the answer to this sheet\'s own rows: ';

  it('PLANTED (reviews RC-1, RC-2): the row the file takes from a later run stood in that run\'s own table; a map line a reader refused is off in that reader\'s run alone, and one the design thread took off is off the source in every run', () => {
    const all = items.map((i) => i.pair);
    const two = items[1];
    const [a, b] = two.claims;
    const later = { fact: 'Sample Corp sells sample parts to Made Up Co.' };
    const MAP_OFF = '- One map\'s row the design thread took off the same source in another run, and so off it here: ';
    const firstTable = (text) => tableAfter(text, '## The rows the file takes from the run "dry-1"').slice(2).map(cellsOf);
    // the first run's row fits one map alone; the second run finds the same source again, on both maps, with another fact
    const first = structuredClone(world.run);
    const firstRecord = first.pairRecords.find((r) => r.id === two.pair);
    firstRecord.maps = firstRecord.maps.map((m) => (m.place === b.place && m.group === b.group ? { ...m, fits: false } : m));
    const second = laterRun('dry-2', all, { [two.pair]: later });
    const sheet2 = sheetOf({ run: second, score: null, list: world.list, earlier: [{ run: first, score: firstScore }] });
    const shown = rowsOf(sheet2).find((c) => c[8] === linkCell(two.url));
    expect(shown[4]).toBe(cell(later.fact));
    expect(shown[1]).toContain('; seen from'); // on both its maps
    expect(lineOf(sheet2, 'Spares among them')).toContain(`${cell(two.pair)} (the run "dry-1")`);
    // the first run's row stands in the first run's own table, on its one map, with its own fact
    const inFirst = firstTable(sheet2).find((c) => c[8] === linkCell(two.url));
    expect(inFirst.slice(0, 2)).toEqual([placeOf(a.place).name, GROUP_WORDS[a.group]]);
    expect(inFirst[4]).toBe(cell(two.fact));
    // the design thread's answer to that sheet takes the first map off the source: the first run's row has no map left,
    // and the file takes the second run's row, which stood in the table above
    const decisions = { rows: { 'dry-2': { dropMaps: { [two.pair]: [{ place: a.place, group: a.group }] } } } };
    const kept = livingOver({ runs: [forRecord(first, firstScore), forRecord(second, firstScore)], decisions, list: world.list }).pairs.get(two.pair);
    expect(kept).toMatchObject({ run: 'dry-2', on: [{ place: b.place, group: b.group }] });
    expect(kept.item.row.fact).toBe(later.fact);
    // made again with that answer, the sheet no longer holds the pair in the first run's table
    const sheet2After = sheetOf({ run: second, score: firstScore, list: world.list, earlier: [{ run: first, score: firstScore }], decisions });
    expect(firstTable(sheet2After).some((c) => c[8] === linkCell(two.url))).toBe(false);
    expect(firstTable(sheet2After)).toHaveLength(items.length - 1);
    // the review's other case: no answer, and a reader of a third run says no to that map line. That counts in the
    // reader's own run: the first run's row keeps the pair, on its map
    const third = laterRun('dry-3', all);
    const thirdScore = scoreWith((key) => ({ [idOfPair(key, two.pair)]: ['q3'] }));
    const earlier = [{ run: first, score: firstScore }, { run: second, score: firstScore }];
    const over = livingOver({ runs: [...earlier.map((e) => forRecord(e.run, e.score)), forRecord(third, thirdScore)], decisions: {}, list: world.list });
    expect(over.pairs.get(two.pair)).toMatchObject({ run: 'dry-1', on: [{ place: a.place, group: a.group }] });
    // the third run's own sheet shows its row on the map that is left, names the map its reader took off, and names the row a spare
    const sheet3 = sheetOf({ run: third, score: thirdScore, list: world.list, earlier });
    const row3 = rowsOf(sheet3).find((c) => c[8] === linkCell(two.url));
    expect(row3.slice(0, 2)).toEqual([placeOf(b.place).name, GROUP_WORDS[b.group]]);
    expect(sheet3).toContain(`One map's row a reader took out, of a pair that lives on its other map: ${placeOf(a.place).name} ${GROUP_WORDS[a.group]} ${placeOf(a.to).name}.`);
    expect(lineOf(sheet3, 'Spares among them')).toContain(`${cell(two.pair)} (the run "dry-1")`);
    // the second run's sheet, made again now, loses nothing to that reader: its row stands on both its maps
    const others = [{ run: first, score: firstScore }, { run: third, score: thirdScore }];
    const sheet2Again = sheetOf({ run: second, score: firstScore, list: world.list, earlier: others });
    expect(sheet2Again).not.toContain(MAP_OFF);
    expect(rowsOf(sheet2Again).find((c) => c[8] === linkCell(two.url))[1]).toContain('; seen from');
    // the design thread's answer to the third sheet takes that map line off the source: it is off the second run's row
    // too, and the second run's sheet says so
    const answer3 = { rows: { 'dry-3': { dropMaps: { [two.pair]: [{ place: a.place, group: a.group }] } } } };
    const sheet2Answered = sheetOf({ run: second, score: firstScore, list: world.list, earlier: others, decisions: answer3 });
    expect(lineOf(sheet2Answered, '- One map\'s row the design thread took off')).toBe(`${MAP_OFF}${placeOf(a.place).name} ${GROUP_WORDS[a.group]} ${placeOf(a.to).name}.`);
    expect(rowsOf(sheet2Answered).find((c) => c[8] === linkCell(two.url)).slice(0, 2)).toEqual([placeOf(b.place).name, GROUP_WORDS[b.group]]);
  });

  it('PLANTED (review RC-3a): a source found again in a third run is a spare of the run whose row the file keeps', () => {
    const [one] = items;
    const all = items.map((i) => i.pair);
    const second = laterRun('dry-2', []); // every row from another link
    const third = laterRun('dry-3', all); // the first run's own sources again
    const earlier = [{ run: world.run, score: firstScore }, { run: second, score: firstScore }];
    const text = sheetOf({ run: third, score: null, list: world.list, earlier });
    expect(rowsOf(text)).toHaveLength(items.length);
    expect(lineOf(text, 'Spares among them')).toBe(`${SPARES}${items.map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ')}.`);
    const over = livingOver({ runs: [...earlier.map((e) => forRecord(e.run, e.score)), forRecord(third, null)], decisions: {}, list: world.list });
    expect(over.pairs.get(one.pair).run).toBe('dry-1');
    expect(over.pairs.get(one.pair).item.row.url).toBe(one.url);
  });

  it('PLANTED (review RC-5): an answer the record takes is printed on every run\'s sheet, and a fresh reader\'s answers it does not use are named there', () => {
    const all = items.map((i) => i.pair);
    const two = items[1];
    const [a] = two.claims;
    // the second run read that pair under a sentence the list no longer has, and one fresh reader has read the list's for it
    const second = laterRun('dry-2', all, { [two.pair]: { say: 'An earlier made-up line stands here.' } });
    const third = laterRun('dry-3', all);
    const changed = { say: { [two.pair]: { say: sayOfList(two.pair), reader: { q2: 'yes', q4: 'yes' } } } };
    const decisions = { rows: { 'dry-2': changed, 'dry-3': { dropMaps: { [two.pair]: [{ place: a.place, group: a.group }] } } } };
    const earlier = [{ run: world.run, score: firstScore }, { run: second, score: firstScore }];
    // the first run's row comes first for that pair, so the fresh reader's answers under the second run are not used
    const notUsed = `- Not used: ${cell(unusedSayLineOf({ run: 'dry-2', pair: two.pair, held: 'dry-1' }))}.`;
    const text = sheetOf({ run: third, score: firstScore, list: world.list, earlier, decisions });
    expect(lineOf(text, '- Not used')).toBe(notUsed);
    // the second run's own sheet, made with the answer to it, names it too
    const text2 = sheetOf({ run: second, score: firstScore, list: world.list, earlier: earlier.slice(0, 1), decisions: { rows: { 'dry-2': changed } } });
    expect(lineOf(text2, '- Not used')).toBe(notUsed);
    // with no such answer there is no such line: the sheet says that the row is not taken, and why
    const plain = sheetOf({ run: third, score: firstScore, list: world.list, earlier });
    expect(plain).not.toContain('- Not used');
    expect(lineOf(plain, '- Not taken under the list of today')).toBe(`- Not taken under the list of today: ${cell(notReadLineOf({ run: 'dry-2', pair: two.pair, why: 'the list changed its sentence, and no fresh reader has read the new one' }))}.`);
    expect(text).not.toContain('- Not taken under the list of today');
    expect(sheetOf({ run: world.run, score: firstScore, list: world.list })).not.toContain('- Not used');
    // an answer that writes a sentence of its own is refused: the list holds each pair's sentence
    const written = { rows: { 'dry-2': { say: { [two.pair]: { say: 'A reworded made-up line stands here.', reader: { q2: 'yes', q4: 'yes' } } } } } };
    expect(() => sheetOf({ run: third, score: firstScore, list: world.list, earlier, decisions: written })).toThrow(/were said to a sentence that is not the list's sentence of today/);
  });

  it('PLANTED (reviews SC-1, SB-1): the spares\' line tells how the rows of the runs stand, and is the same when the answer to this sheet takes the pair out of the file', () => {
    const [one] = items;
    const second = laterRun('dry-2', items.map((i) => i.pair)); // the first run's own sources again
    const earlier = [{ run: world.run, score: firstScore }];
    const before = sheetOf({ run: second, score: firstScore, list: world.list, earlier });
    // the answer to this very sheet takes one pair out: the same source goes in the first run too, and the file holds no row of that pair
    const decisions = { rows: { 'dry-2': { dropPairs: [one.pair] } } };
    const after = sheetOf({ run: second, score: firstScore, list: world.list, earlier, decisions });
    const runs = [forRecord(world.run, firstScore), forRecord(second, firstScore)];
    expect(livingOver({ runs, decisions: {}, list: world.list }).pairs.get(one.pair).run).toBe('dry-1');
    expect(livingOver({ runs, decisions, list: world.list }).pairs.has(one.pair)).toBe(false);
    const line = lineOf(before, 'Spares among them');
    expect(line).toBe(`${SPARES}${items.map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ')}.`);
    expect(lineOf(after, 'Spares among them')).toBe(line);
    // so the line says nothing of what the file keeps: it tells which run's row comes first, and that this sheet's own answer is left out of it
    expect(line).not.toContain('the file keeps');
    expect(line).toContain('the earlier row comes first, so the file takes this run\'s row only if the earlier one is out.');
    expect(line).toContain('This is told without the answer to this sheet\'s own rows: ');
    // the count over the runs does count that answer
    expect(before).toContain(`: ${items.length} pairs live, on `);
    expect(after).toContain(`: ${items.length - 1} pairs live, on `);
  });

  it('PLANTED (review SC-2): a spare of a place the design thread left out is not named a spare: the file takes that pair from no run', () => {
    const second = laterRun('dry-2', items.map((i) => i.pair));
    const earlier = [{ run: world.run, score: firstScore }];
    const [place] = items[0].pair.split('__');
    const gone = items.filter((i) => i.pair.split('__').includes(place));
    const stay = items.filter((i) => !gone.includes(i));
    expect(gone.length).toBeGreaterThan(0);
    expect(stay.length).toBeGreaterThan(0);
    // the place was left out in the answer to the first sheet: it is not kept by run
    const text = sheetOf({ run: second, score: firstScore, list: world.list, earlier, decisions: { dropPlaces: [place] } });
    expect(lineOf(text, 'Spares among them')).toBe(`${SPARES}${stay.map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ')}.`);
    // the rows themselves stay in the table, and the sheet says that the place is left out
    expect(rowsOf(text)).toHaveLength(items.length);
    expect(text).toContain(`- ${placeOf(place).name}: left out of the file by the design thread`);
    // where every spare is of a place that is left out, the line is not printed
    const places = [...new Set(items.flatMap((i) => i.pair.split('__')))];
    expect(sheetOf({ run: second, score: firstScore, list: world.list, earlier, decisions: { dropPlaces: places } })).not.toContain('Spares among them');
  });

  it('PLANTED (review RC-6): the count of companies left in their places is the count of the cells that say so', () => {
    const countOf = (text) => Number(/^- Companies left in their places: (\d+) of /.exec(lineOf(text, '- Companies left in their places'))[1]);
    const cellsLeft = (text) => tableAfter(text, '## The companies').slice(2).map(cellsOf).filter((c) => /\), (smaller|big)(;|$)/.test(c[1])).length;
    const sideOfMyrg = (text) => tableAfter(text, '## The companies').slice(2).map(cellsOf).find((c) => c[1].includes('(MYRG)'))[1];
    const earlierScore = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c2'] }));
    const passed = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    const refused = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    const dropped = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }], decisions: { dropCompanies: { 'building-crews': ['MYRG'] } } });
    expect(sideOfMyrg(passed)).toMatch(/\(MYRG\), smaller$/);
    expect(sideOfMyrg(refused)).toMatch(/\(MYRG\), smaller$/); // (change C) this run read it last, and no reader of its own said no
    expect(sideOfMyrg(dropped)).toMatch(/\(MYRG\), taken out by the design thread$/);
    for (const text of [passed, refused, dropped]) expect(countOf(text)).toBe(cellsLeft(text));
    expect(countOf(refused)).toBe(countOf(passed));
    expect(countOf(dropped)).toBe(countOf(passed) - 1);
    // no company moves up into an empty room: one company out is one company fewer in the count
    const sameAgain = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const noToXylem = scoreWith((key) => ({ [idOfCompany(key, 'water', 'XYL')]: ['c2'] }));
    const whole = sheetOf({ run: sameAgain, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    // a reader of each run said no: not both readers of the earlier run passed it, so this run's "no" takes it out
    const lessByReader = sheetOf({ run: sameAgain, score: noToXylem, list: world.list, earlier: [{ run: world.run, score: noToXylem }] });
    // (the plan thread's page of 31 Dec 2026, 4:41 PM) both readers of the earlier run passed it: this run's "no" leaves it in, and it is counted
    const keptByEarlier = sheetOf({ run: sameAgain, score: noToXylem, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    const earlierReader = sheetOf({ run: sameAgain, score: null, list: world.list, earlier: [{ run: world.run, score: noToXylem }] });
    const lessByAnswer = sheetOf({ run: world.run, score: null, list: world.list, decisions: { dropCompanies: { water: ['XYL'] } } });
    for (const text of [whole, lessByReader, keptByEarlier, earlierReader, lessByAnswer]) expect(countOf(text)).toBe(cellsLeft(text));
    expect(countOf(whole)).toBe(18);
    expect(countOf(lessByReader)).toBe(countOf(whole) - 1);
    expect(countOf(keptByEarlier)).toBe(countOf(whole));
    expect(countOf(earlierReader)).toBe(countOf(whole)); // (change C) the earlier reader's "no" counts in the earlier run
    expect(countOf(lessByAnswer)).toBe(countOf(whole) - 1);
    // a first run alone, before its readers and after them
    for (const score of [null, firstScore, earlierScore]) {
      const alone = sheetOf({ run: world.run, score, list: world.list });
      expect(countOf(alone)).toBe(cellsLeft(alone));
    }
  });
});


describe('the list of 31 Dec 2026 on the sheet', () => {
  let second;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(lookUpsOf(pairsOf(readList().places)));
    // a later run that looks up three pairs the first run did not, and reads one place more
    second = await dryRunForTests({ pairIds: order.slice(16, 19).map((p) => p.id), placeIds: ['power-plants'], name: 'dry-2' });
    made.push(second.parent);
    firstScore = scoreWith();
  });
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  const rowsUnder = (text, heading) => tableAfter(text, heading).slice(2).map(cellsOf);
  const placeOf = (id) => world.list.places.find((p) => p.id === id);
  const FIRST = '## The rows the file takes from the run "dry-1"';
  const EARLIER_SAY = 'An earlier made-up line stands here.';

  it('PLANTED: the sentence about places counts the places that hold a company; a place that was read and keeps none is not counted', () => {
    const lineFor = (given) => lineOf(sheetOf({ run: world.run, score: null, list: world.list, ...given }), '- Companies left in their places');
    const told = (left, places) => `- Companies left in their places: ${left} of 18 asked for (18 read from the price vendor). Places that hold a company: ${places} of the 3 this run read.`;
    expect(lineFor({})).toBe(told(18, 3));
    const water = [...placeOf('water').smaller, ...placeOf('water').big];
    expect(water).toHaveLength(5);
    // code left every company of one place out: the place was read, and it holds none
    const run = structuredClone(world.run);
    for (const c of run.placeRecords.find((p) => p.id === 'water').companies) Object.assign(c, { outcome: 'left_out', why: 'does_not_belong', does: null });
    expect(lineFor({ run })).toBe(told(13, 2));
    // the readers took every company of one place out
    const noTo = (symbols) => scoreWith((key) => Object.fromEntries(symbols.map((s) => [idOfCompany(key, 'water', s), ['c1']])));
    expect(lineFor({ score: noTo(water) })).toBe(told(13, 2));
    // one company left in it: the place holds a company
    expect(lineFor({ score: noTo(water.slice(1)) })).toBe(told(14, 3));
    // the design thread took every company of it out, or left the place out of the file
    expect(lineFor({ decisions: { dropCompanies: { water } } })).toBe(told(13, 2));
    expect(lineFor({ decisions: { dropPlaces: ['water'] } })).toBe(told(13, 2));
  });

  it('PLANTED: a later run\'s sheet keeps the rows of the runs apart, one table a run, and no row stands in two of them', () => {
    const earlier = [{ run: world.run, score: firstScore }];
    const text = sheetOf({ run: second.run, score: null, list: world.list, earlier });
    const laterItems = itemsOf(second.run.pairRecords);
    expect(laterItems).toHaveLength(3);
    const own = rowsUnder(text, '## The rows that live');
    const before = rowsUnder(text, FIRST);
    // this run's rows alone stand in the first table: they are the rows to read
    expect(own.map((c) => c[8])).toEqual(laterItems.map((i) => linkCell(i.url)));
    expect(own.every((c) => c[9] === 'not read' && c[10] === 'not read')).toBe(true);
    // the first run's rows stand in a table of that run's own, with its two readers' answers
    expect(before.map((c) => c[8])).toEqual(items.map((i) => linkCell(i.url)));
    expect(before.map((c) => c[3])).toEqual(items.map((i) => cell(i.say)));
    expect(before.every((c) => c[9] === 'yes' && c[10] === 'yes')).toBe(true);
    // no row twice: no link stands in both tables, and together they are the pairs and the map rows the sheet counts
    expect(new Set([...own, ...before].map((c) => c[8])).size).toBe(19);
    const mapRows = [...items, ...laterItems].reduce((n, i) => n + i.claims.length, 0);
    expect(lineOf(text, '- Over this run and the one before it')).toBe(`- Over this run and the one before it, once the design thread's answer so far is counted: 19 pairs live, on ${mapRows} map rows. Each pair is counted once, in the run the file takes it from.`);
    // the table says what it holds, and what of it one fresh reader read
    const lines = text.split('\n');
    expect(lines.filter((l) => l.startsWith('## The rows'))).toEqual(['## The rows that live', FIRST]);
    expect(lines[lines.indexOf(FIRST) + 2]).toBe('These rows were read on that run\'s sheet. They stand here as the list of today has them, with every answer of the design thread so far counted, and none of them stands in a table above. The readers\' two cells are that run\'s readers\'.');
    expect(lineOf(text, '- The list changed the sentence of')).toBe('- The list changed the sentence of 0 of them, and one fresh reader said yes to questions 2 and 4 for each: none.');
    expect(lineOf(text, '- Map lines the list added')).toBe('- Map lines the list added or moved to another group, each with one fresh reader\'s yes to question 3: none.');
    expect(lineOf(text, '- A link changed')).toBe('- A link changed to the page the first one is a copy of: none.');
    // a row the design thread took out of the first run stands in neither table
    const [one] = items;
    const less = sheetOf({ run: second.run, score: null, list: world.list, earlier, decisions: { rows: { 'dry-1': { dropPairs: [one.pair] } } } });
    expect(rowsUnder(less, FIRST).map((c) => c[8])).toEqual(items.slice(1).map((i) => linkCell(i.url)));
    expect(rowsUnder(less, '## The rows that live').map((c) => c[8])).toEqual(own.map((c) => c[8]));
    // a first run's sheet has no such table
    expect(sheetOf({ run: world.run, score: firstScore, list: world.list })).not.toContain('## The rows the file takes from');
    // three runs: one table for each earlier run, the first run first. The third run found the second run's pairs again
    // from other links: its rows are spares, and the second run's rows stand in the second run's table
    const third = structuredClone(second.run);
    third.summary.name = 'dry-3';
    for (const r of third.pairRecords) r.row.url = `${r.row.url}-later`;
    const laterScore = { planted: { ok: true }, rows: laterItems.map((i) => ({ pair: i.pair, readers: [{ no: [], claims: [] }, { no: [], claims: [] }], out: false, claimsOut: [], disagree: false })), companies: [] };
    const three = sheetOf({ run: third, score: null, list: world.list, earlier: [...earlier, { run: second.run, score: laterScore }] });
    const SECOND = '## The rows the file takes from the run "dry-2"';
    expect(three.split('\n').filter((l) => l.startsWith('## The rows'))).toEqual(['## The rows that live', FIRST, SECOND]);
    expect(rowsUnder(three, FIRST).map((c) => c[8])).toEqual(items.map((i) => linkCell(i.url)));
    expect(rowsUnder(three, SECOND).map((c) => c[8])).toEqual(laterItems.map((i) => linkCell(i.url)));
    expect(rowsUnder(three, '## The rows that live').map((c) => c[8])).toEqual(laterItems.map((i) => linkCell(`${i.url}-later`)));
    expect(lineOf(three, 'Spares among them')).toContain(`${cell(laterItems[0].pair)} (the run "dry-2")`);
    expect(new Set(['## The rows that live', FIRST, SECOND].flatMap((h) => rowsUnder(three, h).map((c) => c[8]))).size).toBe(3 + 16 + 3);
    expect(lineOf(three, '- Over this run and the 2 before it')).toContain(': 19 pairs live, on ');
  });

  it('PLANTED: an earlier run\'s table shows each row as the list of today has it: the list\'s sentence, the map lines a fresh reader passed, and a changed link', () => {
    const [one, two, three] = items;
    const [a, b] = two.claims;
    const NOT_TAKEN = '- Not taken under the list of today: ';
    const NO_LINE = '- A map line of the list that nobody has read for a row that lives, or that a reader refused (the row keeps its other line): ';
    const bLine = `${cell(two.pair)} on ${placeOf(b.place).name} (${GROUP_WORDS[b.group]})`;
    // the first run read one row under a sentence the list no longer has, and another on one of its two map lines alone
    const first = structuredClone(world.run);
    first.pairRecords.find((r) => r.id === one.pair).row.say = EARLIER_SAY;
    const record = first.pairRecords.find((r) => r.id === two.pair);
    record.maps = record.maps.map((m) => (m.place === b.place && m.group === b.group ? { ...m, fits: false } : m));
    const earlier = [{ run: first, score: firstScore }];
    const sheet = (rows) => sheetOf({ run: second.run, score: null, list: world.list, earlier, decisions: rows === undefined ? {} : { rows: { 'dry-1': rows } } });
    // with no fresh reader's answer the first row is not taken, and the second stands on its one line
    const plain = sheet();
    expect(rowsUnder(plain, FIRST)).toHaveLength(items.length - 1);
    expect(rowsUnder(plain, FIRST).some((c) => c[8] === linkCell(one.url))).toBe(false);
    expect(lineOf(plain, NOT_TAKEN)).toBe(`${NOT_TAKEN}${cell(notReadLineOf({ run: 'dry-1', pair: one.pair, why: 'the list changed its sentence, and no fresh reader has read the new one' }))}.`);
    expect(rowsUnder(plain, FIRST).find((c) => c[8] === linkCell(two.url)).slice(0, 2)).toEqual([placeOf(a.place).name, GROUP_WORDS[a.group]]);
    expect(lineOf(plain, NO_LINE)).toBe(`${NO_LINE}${bLine}, of the run "dry-1".`);
    expect(plain).toContain(`: ${items.length - 1 + 3} pairs live, on `);
    // one fresh reader's yes to questions 2 and 4 for the one, to question 3 for the other, and the filing's own link for a third
    const LINK = 'https://made-up-filings.example/the-filing-itself';
    const text = sheet({ say: { [one.pair]: { say: sayOfList(one.pair), reader: { q2: 'yes', q4: 'yes' } } }, maps: { [two.pair]: [{ place: b.place, group: b.group, reader: { q3: 'yes' } }] }, link: { [three.pair]: LINK } });
    const rows = rowsUnder(text, FIRST);
    expect(rows).toHaveLength(items.length);
    // the sentence in the table is the list's, and not the one the run read
    expect(rows.find((c) => c[8] === linkCell(one.url))[3]).toBe(cell(evenShown(pairsOf(world.list.places).find((p) => p.id === one.pair).say)));
    expect(text).not.toContain(EARLIER_SAY);
    expect(rows.find((c) => c[8] === linkCell(two.url))[1]).toBe(`${GROUP_WORDS[a.group]}; seen from ${placeOf(b.place).name}: ${GROUP_WORDS[b.group]}`);
    // the link is the changed one; the quote, the fact and the readers' answers are the row's own
    expect(rows.some((c) => c[8] === linkCell(three.url))).toBe(false);
    expect(rows.find((c) => c[8] === linkCell(LINK)).slice(4, 6)).toEqual([cell(three.fact), cell(three.quote)]);
    expect(lineOf(text, '- The list changed the sentence of')).toBe(`- The list changed the sentence of 1 of them, and one fresh reader said yes to questions 2 and 4 for each: ${cell(one.pair)}.`);
    expect(lineOf(text, '- Map lines the list added')).toBe(`- Map lines the list added or moved to another group, each with one fresh reader's yes to question 3: ${bLine}.`);
    expect(lineOf(text, '- A link changed')).toBe(`- A link changed to the page the first one is a copy of: ${cell(three.pair)}.`);
    expect(text).not.toContain(NOT_TAKEN);
    expect(text).not.toContain(NO_LINE);
    expect(text).toContain(`: ${items.length + 3} pairs live, on `);
    // a fresh reader's "no" takes neither: the row with the changed sentence stays out, and the other keeps its one line
    const refused = sheet({ say: { [one.pair]: { say: sayOfList(one.pair), reader: { q2: 'yes', q4: 'no' } } }, maps: { [two.pair]: [{ place: b.place, group: b.group, reader: { q3: 'no' } }] } });
    expect(rowsUnder(refused, FIRST).some((c) => c[8] === linkCell(one.url))).toBe(false);
    expect(lineOf(refused, NOT_TAKEN)).toBe(`${NOT_TAKEN}${cell(notReadLineOf({ run: 'dry-1', pair: one.pair, why: 'the fresh reader did not say yes to questions 2 and 4 for the list\'s sentence' }))}.`);
    expect(rowsUnder(refused, FIRST).find((c) => c[8] === linkCell(two.url))[1]).toBe(GROUP_WORDS[a.group]);
    expect(lineOf(refused, NO_LINE)).toBe(`${NO_LINE}${bLine}, of the run "dry-1".`);
    expect(lineOf(refused, '- The list changed the sentence of')).toMatch(/of 0 of them.+: none\.$/);
  });

  it('PLANTED: a group holds four rows, whatever the list names: a row cut from a full group is named, and the place is counted with the four its group holds', async () => {
    const copper = placeOf('copper');
    const between = (x, y) => pairsOf(world.list.places).find((p) => (p.first === x && p.second === y) || (p.first === y && p.second === x));
    const lookedUp = copper.boughtBy.map((to) => between('copper', to)).filter((p) => p.ask);
    expect(lookedUp.length).toBeGreaterThan(GROUP_MAX);
    const crowd = await dryRunForTests({ pairIds: lookedUp.map((p) => p.id), placeIds: ['copper'] });
    made.push(crowd.parent);
    const text = sheetOf({ run: crowd.run, score: null, list: world.list });
    const cut = lookedUp.slice(GROUP_MAX);
    expect(lineOf(text, '- Cut from a group')).toBe(`- Cut from a group that holds 4 rows already (the list names more; the first 4 that live are taken, in the list's order): ${cut.map((p) => cell(cutLineOf({ pair: p.id, place: 'copper', group: 'boughtBy' }))).join('; ')}.`);
    expect(lineOf(text, '- Map rows cut from a full group')).toBe(`- Map rows cut from a full group (a group holds 4 rows): ${cut.length}. They are named below, and they are not in the file.`);
    // copper is counted with the four rows its group holds, among the places with three rows or more
    const enough = text.slice(text.indexOf('## Places with 3 rows or more'), text.indexOf('## Places with fewer than 2 smaller companies'));
    expect(enough).toContain(`- Copper: 4 (needs 0 of ${copper.needs.length}, bought by 4 of 4, goes with 0 of ${copper.goesWith.length})`);
    expect(text).toContain('- Places with 3 rows or more: 1 of the 28 in the file.');
    // every row of the run stands in its table all the same, so that it is read
    expect(rowsUnder(text, '## The rows that live')).toHaveLength(lookedUp.length);
    // a sheet with no full group has neither line
    const plain = sheetOf({ run: world.run, score: null, list: world.list });
    expect(plain).not.toContain('- Cut from a group');
    expect(plain).not.toContain('- Map rows cut from a full group');
  });

  it('says how the second tries ended, and nothing of them for a run made before there were any', () => {
    const SAID = (asked, passed, no, refused, lost) => `- Second tries: ${asked} pairs were asked once more after a check refused their first answer; after it ${passed} passed, the model said no to ${no}, ${refused} were refused again, and ${lost} were not sent or failed.`;
    expect(lineOf(sheetOf({ run: world.run, score: null, list: world.list }), '- Second tries')).toBe(SAID(0, 0, 0, 0, 0));
    const run = structuredClone(world.run);
    run.summary.secondTries = { asked: 9, passed: 4, saidNo: 2, refusedAgain: 2, notSentOrFailed: 1, notAsked: [], firstFails: {} };
    expect(lineOf(sheetOf({ run, score: null, list: world.list }), '- Second tries')).toBe(SAID(9, 4, 2, 2, 1));
    delete run.summary.secondTries;
    expect(sheetOf({ run, score: null, list: world.list })).not.toContain('- Second tries');
  });

  it('PLANTED: the command reads a run made under an earlier list: a page of a pair the list no longer holds is counted, and stands in no table', async () => {
    const GONE = '- Pairs this run looked up that the list no longer holds';
    const own = await dryRunForTests({ pairs: 4, placeIds: ['water'] });
    made.push(own.parent);
    const lines = [];
    const log = (l) => lines.push(l);
    expect(main([own.out.dir], { log, list: world.list })).toBe(0);
    expect(lines[0]).not.toContain(GONE);
    // a page of a pair the list left out, counted by the run's summary
    const [gone] = world.list.leftOut;
    const page = JSON.parse(readFileSync(path.join(own.out.dir, 'pairs', `${own.run.pairRecords[0].id}.json`), 'utf8'));
    const tagged = { ...page, id: gone, row: { ...page.row, quote: 'Made Up Co buys sample parts called GONEPAGE from Sample Corp' } };
    writeFileSync(path.join(own.out.dir, 'pairs', `${gone}.json`), JSON.stringify(tagged));
    const summaryFile = path.join(own.out.dir, 'summary.json');
    const summary = JSON.parse(readFileSync(summaryFile, 'utf8'));
    writeFileSync(summaryFile, JSON.stringify({ ...summary, pairs: { ...summary.pairs, asked: 5, run: 5 } }));
    expect(main([own.out.dir], { log, list: world.list })).toBe(0);
    expect(lineOf(lines[1], GONE)).toBe(`${GONE}: 1. Their pages are not read, and they stand in no table below.`);
    expect(tableAfter(lines[1], '## The rows that live')).toHaveLength(2 + 4);
    expect(lines[1]).not.toContain('GONEPAGE');
    // as an earlier run of a later sheet it is read the same way
    mkdirSync(path.join(own.out.dir, 'readers'), { recursive: true });
    writeFileSync(path.join(own.out.dir, 'readers', 'score.json'), JSON.stringify({ planted: { ok: true }, rows: own.run.pairRecords.map((r) => ({ pair: r.id, readers: [{ no: [], claims: [] }, { no: [], claims: [] }], out: false, claimsOut: [], disagree: false })), companies: [] }));
    expect(main([second.out.dir, own.out.dir], { log, list: world.list })).toBe(0);
    expect(tableAfter(lines[2], FIRST)).toHaveLength(2 + 4);
    expect(lines[2]).not.toContain('GONEPAGE');
  });
});

describe('a second reading on the sheet (the plan thread\'s page of 31 Dec 2026, 4:41 PM)', () => {
  const SECOND = '## The rows read a second time';
  const OUT = '## Rows a reader took out';
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  let ids; // three rows of the run that stand on both their maps
  let outScore; // reader 2 said no to all three: to the sentence of the first, to the source of the second and the third
  let firstScore;
  let earlierRun; // the same run under an earlier name
  beforeAll(() => {
    firstScore = scoreWith();
    ids = [...livingOver({ runs: [{ name: 'dry-1', pairRecords: world.run.pairRecords, placeRecords: world.run.placeRecords, score: firstScore }], decisions: {}, list: world.list }).pairs.values()].filter((l) => l.on.length === 2).slice(0, 3).map((l) => l.item.pair);
    outScore = scoreWith(() => ({}), (key) => ({ [idOfPair(key, ids[0])]: ['q2'], [idOfPair(key, ids[1])]: ['q1'], [idOfPair(key, ids[2])]: ['q5'] }));
    earlierRun = { ...world.run, summary: { ...world.run.summary, name: 'dry-0' } };
  });
  /** One fresh reader's answers to a row read a second time: yes to everything, or "no" where named. */
  const freshRow = (pairId, no = []) => {
    const lines = world.run.pairRecords.find((r) => r.id === pairId).maps.filter((m) => m.fits);
    return { ...Object.fromEntries(['q1', 'q2', 'q4', 'q5'].map((q) => [q, no.includes(q) ? 'no' : 'yes'])), maps: lines.map((m, n) => ({ place: m.place, group: m.group, q3: no.includes(n === 0 ? 'q3' : 'q3b') ? 'no' : 'yes' })) };
  };
  const secondOf = (pairId, { needs = 1, a = [], b = [] } = {}) => ({ say: sayOfList(pairId), needs, readers: [freshRow(pairId, a), freshRow(pairId, b)] });
  const ROWS_CHECK = { planted: 12, refused: [12, 11], passedBoth: 0 };
  /** The answer to the run's sheet: the first row lives on reader A's yes, the second needs both and reader B says no to one map line; the third is not read again. */
  const answer = (more = {}, check = { rows: ROWS_CHECK }) => ({
    rows: { 'dry-1': { again: { [ids[0]]: secondOf(ids[0], { b: ['q1'] }), [ids[1]]: secondOf(ids[1], { needs: 2, b: ['q3b'] }) }, ...more } },
    ...(check ? { againChecks: { 'dry-1': check } } : {}),
  });
  const sheet = (decisions = {}, more = {}) => sheetOf({ run: world.run, score: outScore, list: world.list, decisions, ...more });
  const rowOfPair = (text, heading, pairId) => {
    const record = world.run.pairRecords.find((r) => r.id === pairId);
    return tableAfter(text, heading).slice(2).map(cellsOf).find((c) => c[4] === cell(record.row.fact) && c[5] === cell(record.row.quote));
  };
  /** How many rows the sheet counts for a place, in either of its two lists of places. */
  const rowsAt = (text, placeId) => {
    const { name } = world.list.places.find((p) => p.id === placeId);
    return Number(text.split('\n').find((l) => l.startsWith(`- ${cell(name)}: `)).slice(`- ${cell(name)}: `.length).split(' ')[0]);
  };

  it('PLANTED: the rows read a second time stand in a table of their own, with the list\'s sentence, both runs of readers and whether each lives, and in no other table', () => {
    const before = sheet();
    const text = sheet(answer());
    // before: all three among the rows a reader took out, and no word of a second reading anywhere
    expect(tableAfter(before, OUT).slice(2)).toHaveLength(3);
    for (const words of ['read a second time', 'Reader A', 'Reader B', 'Fresh reader', 'fresh reader', 'kept, because', 'back, on one']) expect(before, words).not.toContain(words);
    // after: two in the table of their own, the third alone among the rows a reader took out
    const heads = cellsOf(tableAfter(text, SECOND)[0]);
    expect(heads).toEqual(['Place', 'Group', 'Place', 'Sentence', 'Fact', 'Quote', 'Source', 'Day', 'Link', 'Reader 1', 'Reader 2', 'Needs', 'Reader A', 'Reader B', 'Lives']);
    expect(tableAfter(text, SECOND).slice(2)).toHaveLength(2);
    expect(tableAfter(text, OUT).slice(2)).toHaveLength(1);
    expect(rowOfPair(text, OUT, ids[2])).toBeDefined();
    for (const id of ids.slice(0, 2)) expect(rowOfPair(text, OUT, id)).toBeUndefined();
    // the first: the list's sentence, this run's readers, then reader A's yes, reader B's "no" that does not count, and it lives
    const one = rowOfPair(text, SECOND, ids[0]);
    expect(one[3]).toBe(cell(evenShown(sayOfList(ids[0]))));
    expect(one.slice(9)).toEqual(['yes', 'no (q2)', 'reader A', 'yes', 'no (q1)', 'yes']);
    // the second needs both, and reader B said no to its second map line: it does not live
    expect(rowOfPair(text, SECOND, ids[1]).slice(9)).toEqual(['yes', 'no (q1)', 'both', 'yes', 'no (q3b)', 'no']);
    // the tables of this run's rows as its readers left them are as before, to the letter
    expect(tableAfter(text, '## The rows that live')).toEqual(tableAfter(before, '## The rows that live'));
    expect(lineOf(text, '- Rows that live')).toBe(lineOf(before, '- Rows that live'));
    // the counts say so
    expect(lineOf(text, '- Rows read a second time')).toBe('- Rows read a second time: 2 of the 3 a reader of this run took out. 1 of them live on that reading: 1 of the 1 that need reader A\'s yes, and 0 of the 1 that need both fresh readers\' yes. They stand in a table of their own.');
    expect(lineOf(text, '- They live on that reading')).toBe(`- They live on that reading: 1 of 2 (${cell(ids[0])}).`);
    expect(lineOf(text, '- Taken out by a reader')).toMatch(/^- Taken out by a reader: 3 pairs \(1 in the table above, 2 in the table of the rows read a second time\) and /);
    expect(lineOf(before, '- Taken out by a reader')).toMatch(/^- Taken out by a reader: 3 pairs \(the table above\) and /);
    expect(text).toContain('Two fresh readers have read 2 of the rows a second time. Nothing on this sheet is approved.');
    // the row that lives is counted for both its places; the one that stays out for none
    const [first, second] = ids[0].split('__');
    expect(rowsAt(text, first)).toBe(rowsAt(before, first) + 1);
    expect(rowsAt(text, second)).toBe(rowsAt(before, second) + 1);
    const total = (t) => world.list.places.reduce((n, p) => n + rowsAt(t, p.id), 0);
    expect(total(text)).toBe(total(before) + 2);
    // the fresh readers' own check stands with the readers'
    expect(lineOf(text, '- The second reading of rows')).toBe('- The second reading of rows: planted bad rows 12. Reader A refused 12, reader B refused 11; 0 passed both. The two fresh readers pass their own check; had they not, no sheet would be made from their reading. No planted row is on this sheet.');
    expect(text).not.toContain('PLANTEDWORDS');
  });

  it('PLANTED: a row read a second time is shown with the sentence the list has today, and the sheet names the rows whose sentence the list changed after the run', () => {
    const EARLIER = 'An earlier made-up line stands here.';
    const run = { ...world.run, pairRecords: world.run.pairRecords.map((r) => (r.id !== ids[0] ? r : { ...r, row: { ...r.row, say: EARLIER } })) };
    const text = sheetOf({ run, score: outScore, list: world.list, decisions: answer() });
    expect(rowOfPair(text, SECOND, ids[0])[3]).toBe(cell(evenShown(sayOfList(ids[0]))));
    expect(text).not.toContain(EARLIER);
    expect(lineOf(text, '- The list changed the sentence of')).toBe(`- The list changed the sentence of 1 of them after the run, and the fresh readers read the new one: ${cell(ids[0])}.`);
    expect(lineOf(sheet(answer()), '- The list changed the sentence of')).toBe('- The list changed the sentence of 0 of them after the run, and the fresh readers read the new one: none.');
    // without the second reading the run's own sentence stands among the rows a reader took out
    expect(sheetOf({ run, score: outScore, list: world.list })).toContain(EARLIER);
  });

  it('PLANTED: the table of the second reading is the same whatever else the answer says, and no sheet is made when a check is missing or not passed', () => {
    const text = sheet(answer());
    // the design thread takes the living row out afterwards: the table still shows the reading, and the place counts no row for it
    const dropped = sheet(answer({ dropPairs: [ids[0]] }));
    expect(tableAfter(dropped, SECOND)).toEqual(tableAfter(text, SECOND));
    const [first] = ids[0].split('__');
    expect(rowsAt(dropped, first)).toBe(rowsAt(text, first) - 1);
    // a changed link is told in a line of its own, and the tables hold the run's own link
    const link = 'https://made-up-filings.example/the-page-itself';
    const linked = sheet(answer({ link: { [ids[0]]: link } }));
    expect(tableAfter(linked, SECOND)).toEqual(tableAfter(text, SECOND));
    expect(lineOf(linked, 'A link changed to the page')).toBe(`A link changed to the page the first one is a copy of. The tables hold the run's own link; the record holds the new one where it takes this run's row: ${cell(ids[0])} ([link](${link})).`);
    expect(lineOf(text, 'A link changed to the page')).toBeUndefined();
    // a changed link with no second reading of this run's rows: the sheet is as before, to the letter
    const livingId = world.run.pairRecords.find((r) => r.outcome === 'row' && !ids.includes(r.id) && rowOfPair(text, '## The rows that live', r.id)).id;
    expect(sheet({ rows: { 'dry-1': { link: { [livingId]: link } } } })).toBe(sheet());
    // no check, or one that is not passed: the fresh readers do not count, and no sheet is made from their reading
    expect(() => sheet(answer({}, null))).toThrow(/have not passed their own check on what was planted, or the answer does not bring it/);
    expect(() => sheet(answer({}, { rows: { planted: 12, refused: [12, 9], passedBoth: 0 } }))).toThrow(/a reader that does not pass does not count, and nothing of that reading is taken/);
    // a row that lives on its second reading and loses one map to the design thread's take-off of the same source in
    // another run: named like any living row's
    const [mapOff] = world.run.pairRecords.find((r) => r.id === ids[0]).maps.filter((m) => m.fits);
    const nameOfPlace = (placeId) => world.list.places.find((p) => p.id === placeId).name;
    const offBefore = sheet({ ...answer(), rows: { ...answer().rows, 'dry-0': { dropMaps: { [ids[0]]: [{ place: mapOff.place, group: mapOff.group }] } } } }, { earlier: [{ run: earlierRun, score: firstScore }] });
    expect(rowOfPair(offBefore, SECOND, ids[0]).at(-1)).toMatch(/^yes/);
    expect(lineOf(offBefore, '- One map\'s row the design thread took off the same source in another run')).toContain(`${cell(nameOfPlace(mapOff.place))} ${GROUP_WORDS[mapOff.group]} ${cell(nameOfPlace(mapOff.to))}`);
    // the same source held out by another run: the row does not live, whatever the fresh readers said
    const refusedBefore = scoreWith(() => ({}), (key) => ({ [idOfPair(key, ids[0])]: ['q1'] }));
    const heldOut = sheet(answer(), { earlier: [{ run: earlierRun, score: refusedBefore }] });
    expect(rowOfPair(heldOut, SECOND, ids[0]).at(-1)).toBe('no: the same source is held out by another run');
    // an earlier run has a living row for the pair: this one is a spare
    const spare = sheet(answer(), { earlier: [{ run: earlierRun, score: firstScore }] });
    expect(rowOfPair(spare, SECOND, ids[0]).at(-1)).toBe('yes, as a spare: the run "dry-0" has a row for this pair and comes first');
    expect(lineOf(spare, '- They live on that reading')).toBe(`- They live on that reading: 1 of 2 (${cell(ids[0])}).`);
  });

  it('PLANTED: a company a reader of this run took out that stays or is back says so beside its side, with the fresh reader\'s cell, and the count is the count of the cells', () => {
    const COMPANIES = '## The companies';
    const lineFor = (place, symbol) => evenShown(world.list.places.find((p) => p.id === place).does[symbol]);
    // the earlier run: both its readers passed MYRG; a reader of it said no to XYL and to IESC
    const earlierScore = scoreWith((key) => ({ [idOfCompany(key, 'water', 'XYL')]: ['c2'], [idOfCompany(key, 'building-crews', 'IESC')]: ['c1'] }));
    // this run: a reader says no to all three
    const here = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c1'], [idOfCompany(key, 'water', 'XYL')]: ['c1'], [idOfCompany(key, 'building-crews', 'IESC')]: ['c1'] }));
    const run = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const second = (xyl) => ({
      companiesAgain: { 'dry-2': { 'building-crews': { MYRG: { does: lineFor('building-crews', 'MYRG'), reader: { c1: 'no', c2: 'yes' } } }, water: { XYL: { does: lineFor('water', 'XYL'), reader: xyl } } } },
      againChecks: { 'dry-2': { companies: { planted: 4, refused: 3, passed: 1 } } },
    });
    const make = (decisions, earlier = world.run) => sheetOf({ run, score: here, list: world.list, earlier: [{ run: earlier, score: earlierScore }], decisions });
    const cellsFor = (text, symbol) => tableAfter(text, COMPANIES).slice(2).map(cellsOf).find((c) => c[1].includes(`(${symbol})`));
    const countOf = (text) => Number(/^- Companies left in their places: (\d+) of /.exec(lineOf(text, '- Companies left in their places'))[1]);
    const cellsLeft = (text) => tableAfter(text, COMPANIES).slice(2).map(cellsOf).filter((c) => /\), (smaller|big)(;|$)/.test(c[1])).length;

    // with no second reading: MYRG stays on the earlier run's two readers' yes, with the list's line, which that run read too
    const plain = make({});
    expect(cellsOf(tableAfter(plain, COMPANIES)[0])).toEqual(['Place', 'Company', 'Line', 'Reader 1', 'Reader 2']);
    expect(cellsFor(plain, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(plain, 'XYL')[1]).toMatch(/\(XYL\), taken out by a reader$/);
    expect(cellsFor(plain, 'IESC')[1]).toMatch(/\(IESC\), taken out by a reader$/);
    expect(countOf(plain)).toBe(cellsLeft(plain));
    const HELD = '- Companies a reader of this run took out that the file holds all the same';
    expect(lineOf(plain, HELD)).toBe(`${HELD}: 1 because both readers of an earlier run passed them (smaller ones with the list's line 1, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 0 on one fresh reader's yes to both questions.`);

    // one fresh reader has read MYRG and XYL once more
    const text = make(second({ c1: 'yes', c2: 'yes' }));
    expect(cellsOf(tableAfter(text, COMPANIES)[0])).toEqual(['Place', 'Company', 'Line', 'Reader 1', 'Reader 2', 'Fresh reader']);
    for (const line of tableAfter(text, COMPANIES).slice(2)) expect(cellsOf(line)).toHaveLength(6);
    // MYRG stays whatever the fresh reader said to the place's question; its cell is shown
    expect(cellsFor(text, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(text, 'MYRG').slice(2)).toEqual([cell(lineFor('building-crews', 'MYRG')), 'no (c1)', 'yes', 'no (c1)']);
    // XYL is back on the fresh reader's yes to both
    expect(cellsFor(text, 'XYL')[1]).toMatch(/\(XYL\), (smaller|big); back, on one fresh reader's yes to both questions$/);
    expect(cellsFor(text, 'XYL').at(-1)).toBe('yes');
    // IESC was not read again: it is out, and its last cell says it was not read
    expect(cellsFor(text, 'IESC')[1]).toMatch(/\(IESC\), taken out by a reader$/);
    expect(cellsFor(text, 'IESC').at(-1)).toBe('-');
    expect(countOf(text)).toBe(cellsLeft(text));
    expect(countOf(text)).toBe(countOf(plain) + 1);
    expect(lineOf(text, HELD)).toBe(`${HELD}: 1 because both readers of an earlier run passed them (smaller ones with the list's line 1, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 1 on one fresh reader's yes to both questions.`);
    expect(lineOf(text, '- Taken out by a reader')).toContain('Of those companies, the file keeps 2 all the same: the companies\' table says which, and why.');
    expect(text).toContain('One fresh reader has read 2 of the companies a second time. Nothing on this sheet is approved.');
    expect(lineOf(text, '- The second reading of companies')).toBe('- The second reading of companies: planted companies that do not belong 4. The fresh reader refused 3 and passed 1. It passes its own check; had it not, no sheet would be made from its reading. No planted company is on this sheet.');
    // the fresh reader says no to XYL: out, and the cell says who said no
    const refused = make(second({ c1: 'no', c2: 'yes' }));
    expect(cellsFor(refused, 'XYL')[1]).toMatch(/\(XYL\), taken out by a reader, and not passed by the fresh reader$/);
    expect(cellsFor(refused, 'XYL').at(-1)).toBe('no (c1)');
    expect(countOf(refused)).toBe(countOf(plain));
    // a check that is not passed, or none: the fresh reader does not count, and no sheet is made from its reading
    expect(() => make({ ...second({ c1: 'yes', c2: 'yes' }), againChecks: { 'dry-2': { companies: { planted: 4, refused: 2, passed: 2 } } } })).toThrow(/have not passed their own check on what was planted/);
    expect(() => make({ ...second({ c1: 'yes', c2: 'yes' }), againChecks: {} })).toThrow(/or the answer does not bring it/);
    // the design thread takes XYL out afterwards: it was read all the same, so the count and the column stay, and its cell stands
    const droppedAfter = make({ ...second({ c1: 'yes', c2: 'yes' }), dropCompanies: { water: ['XYL'] } });
    expect(droppedAfter).toContain('One fresh reader has read 2 of the companies a second time. Nothing on this sheet is approved.');
    expect(cellsFor(droppedAfter, 'XYL')[1]).toMatch(/\(XYL\), taken out by the design thread$/);
    expect(cellsFor(droppedAfter, 'XYL').at(-1)).toBe('yes');
    expect(lineOf(droppedAfter, HELD)).toContain('and 0 on one fresh reader\'s yes to both questions.');
    const bothDropped = make({ ...second({ c1: 'yes', c2: 'yes' }), dropCompanies: { water: ['XYL'], 'building-crews': ['MYRG'] } });
    expect(bothDropped).toContain('One fresh reader has read 2 of the companies a second time. Nothing on this sheet is approved.');
    expect(cellsOf(tableAfter(bothDropped, COMPANIES)[0])).toEqual(['Place', 'Company', 'Line', 'Reader 1', 'Reader 2', 'Fresh reader']);
    expect(lineOf(bothDropped, HELD)).toContain('all the same: 0 because both readers of an earlier run passed them');
    // MYRG grown too big for the smaller side: the reader's "no" does not take it out, but the file does not hold it, and
    // it is in no count of the companies the file keeps
    const tooBigRun = { ...run, placeRecords: run.placeRecords.map((p) => (p.id !== 'building-crews' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'MYRG' ? c : { ...c, value: 9e15 })) })) };
    const tooBig = sheetOf({ run: tooBigRun, score: here, list: world.list, earlier: [{ run: world.run, score: earlierScore }], decisions: {} });
    expect(cellsFor(tooBig, 'MYRG')[1]).toMatch(/\(MYRG\), too big for the smaller side \(not in the file\); the reader's "no" does not take it out, because both readers of the run "dry-1" passed it$/);
    expect(lineOf(tooBig, HELD)).toBe(`${HELD}: 0 because both readers of an earlier run passed them (smaller ones with the list's line 0, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 0 on one fresh reader's yes to both questions. A reader's "no" does not take out 1 more, which the file does not hold all the same, as a spare or too big for the smaller side: the companies' table says which.`);
    expect(lineOf(tooBig, '- Taken out by a reader')).not.toContain('the file keeps');
    expect(countOf(tooBig)).toBe(cellsLeft(tooBig));
    expect(countOf(tooBig)).toBe(countOf(plain) - 1);

    // the earlier run read MYRG with a line of its own: MYRG keeps that line until one fresh reader passes the list's
    const OLD_LINE = 'Builds made-up lines the earlier way.';
    const earlierLine = { ...world.run, placeRecords: world.run.placeRecords.map((p) => (p.id !== 'building-crews' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'MYRG' ? c : { ...c, does: OLD_LINE })) })) };
    const withOld = make({}, earlierLine);
    expect(cellsFor(withOld, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it, with that run's line$/);
    // the Line cell holds the line this run's readers judged, and after it the line the file holds
    expect(cellsFor(withOld, 'MYRG')[2]).toBe(`${cell(lineFor('building-crews', 'MYRG'))} In the file, the line of the run "dry-1": ${cell(OLD_LINE)}`);
    expect(lineOf(withOld, HELD)).toContain('(smaller ones with the list\'s line 0, smaller ones with the earlier run\'s line 1, big ones, which carry no line, 0)');
    const withList = make(second({ c1: 'yes', c2: 'yes' }), earlierLine);
    expect(cellsFor(withList, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(withList, 'MYRG')[2]).toBe(cell(lineFor('building-crews', 'MYRG')));
    // a place the design thread left out is in no file: its kept company is told as left out, with no line "in the file"
    const placeOut = make({ dropPlaces: ['building-crews'] }, earlierLine);
    expect(cellsFor(placeOut, 'MYRG')[1]).toMatch(/\(MYRG\), its place is left out by the design thread$/);
    expect(cellsFor(placeOut, 'MYRG')[2]).toBe(cell(lineFor('building-crews', 'MYRG')));
    expect(placeOut).not.toContain(OLD_LINE);
    expect(lineOf(placeOut, HELD)).toBeUndefined();
    // a BIG company kept from an earlier run that read it with another line: a big one carries no line in the file, so
    // no earlier line is told, shown or counted for it
    const noToBig = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'PWR')]: ['c1'] }));
    const bigEarlier = { ...world.run, placeRecords: world.run.placeRecords.map((p) => (p.id !== 'building-crews' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'PWR' ? c : { ...c, does: OLD_LINE })) })) };
    const bigKept = sheetOf({ run, score: noToBig, list: world.list, earlier: [{ run: bigEarlier, score: earlierScore }], decisions: {} });
    expect(cellsFor(bigKept, 'PWR')[1]).toMatch(/\(PWR\), big; kept, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(bigKept, 'PWR')[2]).toBe(cell(lineFor('building-crews', 'PWR')));
    expect(bigKept).not.toContain(OLD_LINE);
    expect(lineOf(bigKept, HELD)).toBe(`${HELD}: 1 because both readers of an earlier run passed them (smaller ones with the list's line 0, smaller ones with the earlier run's line 0, big ones, which carry no line, 1), and 0 on one fresh reader's yes to both questions.`);
    // a smaller company that is back on the fresh reader's yes, and has grown too big for the smaller side: the file
    // does not hold it, and it is in no count of the companies the file keeps
    const noToAwr = scoreWith((key) => ({ [idOfCompany(key, 'water', 'AWR')]: ['c1'] }));
    const awrBig = { ...run, placeRecords: run.placeRecords.map((p) => (p.id !== 'water' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'AWR' ? c : { ...c, value: 9e15 })) })) };
    const awrAgain = { companiesAgain: { 'dry-2': { water: { AWR: { does: lineFor('water', 'AWR'), reader: { c1: 'yes', c2: 'yes' } } } } }, againChecks: { 'dry-2': { companies: { planted: 4, refused: 3, passed: 1 } } } };
    const backNotHeld = sheetOf({ run: awrBig, score: noToAwr, list: world.list, decisions: awrAgain });
    expect(cellsFor(backNotHeld, 'AWR')[1]).toMatch(/\(AWR\), too big for the smaller side \(not in the file\); the reader's "no" does not take it out: one fresh reader said yes to both questions$/);
    expect(lineOf(backNotHeld, HELD)).toBe(`${HELD}: 0 because both readers of an earlier run passed them (smaller ones with the list's line 0, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 0 on one fresh reader's yes to both questions. A reader's "no" does not take out 1 more, which the file does not hold all the same, as a spare or too big for the smaller side: the companies' table says which.`);
    expect(lineOf(backNotHeld, '- Taken out by a reader')).not.toContain('the file keeps');
    expect(countOf(backNotHeld)).toBe(cellsLeft(backNotHeld));
    // the same company at its own size is back in the file
    const backHeld = sheetOf({ run, score: noToAwr, list: world.list, decisions: awrAgain });
    expect(cellsFor(backHeld, 'AWR')[1]).toMatch(/\(AWR\), smaller; back, on one fresh reader's yes to both questions$/);
    expect(lineOf(backHeld, HELD)).toContain('and 1 on one fresh reader\'s yes to both questions.');
    expect(countOf(backHeld)).toBe(countOf(backNotHeld) + 1);
    // the vendor's text is on none of them
    for (const each of [plain, text, refused, withOld, withList, droppedAfter, bothDropped, tooBig, placeOut, bigKept, backNotHeld, backHeld]) expect(each).not.toContain(TEST_VENDOR_WORDS);
  });

  it('PLANTED: on a later run\'s sheet a row that lives on a second reading is named under its own run\'s table, and is not told as read by one fresh reader', () => {
    const EARLIER = 'An earlier made-up line stands here.';
    const later = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const TAKEN = '## The rows the file takes from the run "dry-1"';
    const NAMED = '- Rows among them that a reader of that run took out';
    const SAID = '- The list changed the sentence of';
    // the earlier run read the first row with a sentence the list has changed since; its readers took the row out, and
    // it lives on the second reading, which read the list's sentence of today
    const before = { ...world.run, pairRecords: world.run.pairRecords.map((r) => (r.id !== ids[0] ? r : { ...r, row: { ...r.row, say: EARLIER } })) };
    const text = sheetOf({ run: later, score: firstScore, list: world.list, earlier: [{ run: before, score: outScore }], decisions: answer() });
    const taken = tableAfter(text, TAKEN).slice(2).map(cellsOf);
    const record = world.run.pairRecords.find((r) => r.id === ids[0]);
    const row = taken.find((c) => c[4] === cell(record.row.fact) && c[5] === cell(record.row.quote));
    // it stands in that run's table, with the list's sentence and that run's own readers' cells
    expect(row[3]).toBe(cell(evenShown(sayOfList(ids[0]))));
    expect(row.slice(9)).toEqual(['yes', 'no (q2)']);
    expect(lineOf(text, NAMED)).toBe(`${NAMED}, and that live on a second reading of the whole row by two fresh readers (the list's sentence of today, every question and every map line): ${cell(ids[0])}. The readers' two cells hold that run's own readers' answers; the fresh readers' answers and their own check stand on that run's sheet.`);
    // its new sentence was read by those two, on every question: it is not among the rows one fresh reader read the sentence of
    expect(lineOf(text, SAID)).toBe(`${SAID} 0 of the others, and one fresh reader said yes to questions 2 and 4 for each: none.`);
    // with no second reading, the later sheet is worded as before
    const plain = sheetOf({ run: later, score: firstScore, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(lineOf(plain, NAMED)).toBeUndefined();
    expect(lineOf(plain, SAID)).toBe(`${SAID} 0 of them, and one fresh reader said yes to questions 2 and 4 for each: none.`);
  });
});

describe('the last step on the sheet (the plan thread\'s page of 1 Jan 2027)', () => {
  const COMPANIES = '## The companies';
  const LIVING = '## The rows that live';
  const OTHER_LINE = 'Builds made-up lines the earlier way.';
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  const lineFor = (place, symbol) => evenShown(world.list.places.find((p) => p.id === place).does[symbol]);
  const cellsFor = (text, symbol) => tableAfter(text, COMPANIES).slice(2).map(cellsOf).find((c) => c[1].includes(`(${symbol})`));
  const countOf = (text) => Number(/^- Companies left in their places: (\d+) of /.exec(lineOf(text, '- Companies left in their places'))[1]);
  const cellsLeft = (text) => tableAfter(text, COMPANIES).slice(2).map(cellsOf).filter((c) => /\), (smaller|big)(;|$)/.test(c[1])).length;
  const named = (name) => ({ ...world.run, summary: { ...world.run.summary, name } });
  const withCompany = (run, place, symbol, change) => ({ ...run, placeRecords: run.placeRecords.map((p) => (p.id !== place ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== symbol ? c : change(c))) })) });
  const HELD = '- Companies a reader of this run took out that the file holds all the same';
  const OVER_CODE = '- Companies this run\'s code left out that the file holds all the same';

  it('PLANTED: a source\'s short name the answer changes is told under the tables, which hold the run\'s own; a name that is refused or not used is named', () => {
    const score = scoreWith();
    const pair = items[0].pair;
    const record = world.run.pairRecords.find((r) => r.id === pair);
    const sourceCell = (text, heading) => tableAfter(text, heading).slice(2).map(cellsOf).find((c) => c[4] === cell(record.row.fact) && c[8] === linkCell(record.row.url))[6];
    const plain = sheetOf({ run: world.run, score, list: world.list });
    const taken = sheetOf({ run: world.run, score, list: world.list, decisions: { rows: { 'dry-1': { source: { [pair]: 'Made Up' } } } } });
    const told = `A source's short name changed, and the run's own check of a source's name passed the new one. Only the name changed. The tables hold the run's own name; the record holds the new one: ${cell(pair)} (Made Up).`;
    expect(taken).toContain(`${told}\n\n`);
    expect(sourceCell(taken, LIVING)).toBe('Made Up Times');
    // nothing else on the sheet changes
    expect(taken.replace(`${told}\n\n`, '')).toBe(plain);
    expect(plain).not.toContain('short name');
    // a name the check refuses: the old one stays, and the sheet says which and why
    const refusedAnswer = { rows: { 'dry-1': { source: { [pair]: 'Nowhere News' } } } };
    const refused = sheetOf({ run: world.run, score, list: world.list, decisions: refusedAnswer });
    const [notTaken] = livingOver({ runs: [{ name: 'dry-1', pairRecords: world.run.pairRecords, placeRecords: world.run.placeRecords, score }], decisions: refusedAnswer, list: world.list }).sourcesNotTaken;
    expect(notTaken.fails).toEqual(['source_word_nowhere:Nowhere', 'source_word_nowhere:News']);
    expect(refused).toContain(`- Not taken: ${cell(sourceNotTakenLineOf(notTaken))}.`);
    expect(refused).not.toContain('The tables hold the run\'s own name');
    expect(refused.replace(`- Not taken: ${cell(sourceNotTakenLineOf(notTaken))}.\n`, '')).toBe(plain);
    // a later run's sheet: the earlier run's table holds the name the record holds, and says so under it
    const later = named('dry-2');
    const both = (decisions) => sheetOf({ run: later, score, list: world.list, earlier: [{ run: world.run, score }], decisions });
    const EARLIER = '## The rows the file takes from the run "dry-1"';
    const laterTaken = both({ rows: { 'dry-1': { source: { [pair]: 'Made Up' } } } });
    expect(sourceCell(laterTaken, EARLIER)).toBe('Made Up');
    expect(sourceCell(both({}), EARLIER)).toBe('Made Up Times');
    expect(laterTaken).toContain(`- A source's short name changed, and the run's own check of a source's name passed the new one: ${cell(pair)}. Only the name changed.`);
    // (review T-6) the name changed on the earlier run's row: the later sheet does not tell it as a change to a row of its own
    expect(laterTaken).not.toContain('The tables hold the run\'s own name');
    expect(both({})).not.toContain('short name');
    // a name written to the later run's row, which is a spare: not used, and named
    const spare = both({ rows: { 'dry-2': { source: { [pair]: 'Made Up' } } } });
    expect(spare).toContain(`- Not used: ${cell(unusedSourceLineOf({ run: 'dry-2', pair, held: 'dry-1' }))}.`);
    expect(sourceCell(spare, EARLIER)).toBe('Made Up Times');
    expect(spare).not.toContain('The tables hold the run\'s own name');
  });

  it('PLANTED: a company this run\'s code left out that both readers of an earlier run passed stands in the table as kept, with the file\'s line, and is counted', () => {
    const score = scoreWith();
    const leftOut = withCompany(named('dry-2'), 'building-crews', 'MYRG', (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null, fails: [] }));
    // this run's readers were shown no company its code left out: their score has no word on it
    const laterScore = { ...score, companies: score.companies.filter((c) => !(c.place === 'building-crews' && c.symbol === 'MYRG')) };
    expect(laterScore.companies).toHaveLength(score.companies.length - 1);
    const make = (decisions = {}, earlierRun = world.run) => sheetOf({ run: leftOut, score: laterScore, list: world.list, earlier: [{ run: earlierRun, score }], decisions });
    const asRead = sheetOf({ run: named('dry-2'), score, list: world.list, earlier: [{ run: world.run, score }] });
    const text = make();
    expect(cellsFor(text, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, though this run's code left it out, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(text, 'MYRG').slice(2)).toEqual([`None of this run: its code left the company out. In the file, the list's line: ${cell(lineFor('building-crews', 'MYRG'))}`, 'not read', 'not read']);
    expect(lineOf(text, '- Companies left out by code')).toContain('MYRG in Building crews (not\\_belonging), kept all the same, because both readers of the run "dry-1" passed it: smaller');
    expect(lineOf(text, OVER_CODE)).toBe(`${OVER_CODE}, because both readers of an earlier run passed them: 1 (with the list's line 1, with the earlier run's line 0, big ones, which carry no line, 0). They stand in the companies' table.`);
    // the count is the count of the cells, and the same as when this run read the company as belonging
    expect(countOf(text)).toBe(cellsLeft(text));
    expect(countOf(text)).toBe(countOf(asRead));
    expect(lineOf(asRead, OVER_CODE)).toBeUndefined();
    // the earlier run read it with another line: that run's line, and the cell says so
    const earlierLine = withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, does: OTHER_LINE }));
    const withEarlier = make({}, earlierLine);
    expect(cellsFor(withEarlier, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, though this run's code left it out, because both readers of the run "dry-1" passed it, with that run's line$/);
    expect(cellsFor(withEarlier, 'MYRG')[2]).toBe(`None of this run: its code left the company out. In the file, the line of the run "dry-1": ${cell(OTHER_LINE)}`);
    expect(lineOf(withEarlier, OVER_CODE)).toContain(': 1 (with the list\'s line 0, with the earlier run\'s line 1, big ones, which carry no line, 0).');
    // a big company kept over this run's code shows no line of the file
    const bigOut = withCompany(named('dry-2'), 'building-crews', 'PWR', (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null, fails: [] }));
    const bigText = sheetOf({ run: bigOut, score, list: world.list, earlier: [{ run: world.run, score }] });
    expect(cellsFor(bigText, 'PWR')[1]).toMatch(/\(PWR\), big; kept, though this run's code left it out, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(bigText, 'PWR')[2]).toBe('None of this run: its code left the company out.');
    expect(lineOf(bigText, OVER_CODE)).toContain(': 1 (with the list\'s line 0, with the earlier run\'s line 0, big ones, which carry no line, 1).');
    // the design thread takes it out afterwards: told so, not counted, and not told as kept
    const dropped = make({ dropCompanies: { 'building-crews': ['MYRG'] } });
    expect(cellsFor(dropped, 'MYRG')[1]).toMatch(/\(MYRG\), taken out by the design thread$/);
    expect(cellsFor(dropped, 'MYRG')[2]).toBe('None of this run: its code left the company out.');
    expect(countOf(dropped)).toBe(countOf(text) - 1);
    expect(countOf(dropped)).toBe(cellsLeft(dropped));
    expect(lineOf(dropped, OVER_CODE)).toBeUndefined();
    expect(lineOf(dropped, '- Companies left out by code')).not.toContain('kept all the same');
    // with no earlier run, the company this run's code left out stands in no table
    const alone = sheetOf({ run: withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null, fails: [] })), score, list: world.list });
    expect(cellsFor(alone, 'MYRG')).toBeUndefined();
    expect(lineOf(alone, OVER_CODE)).toBeUndefined();
    expect(lineOf(alone, '- Companies left out by code')).toContain('MYRG in Building crews (not\\_belonging)');
    expect(lineOf(alone, '- Companies left out by code')).not.toContain('kept all the same');
    expect(countOf(alone)).toBe(cellsLeft(alone));
  });

  it('PLANTED: a big company that is back on the fresh reader\'s yes to the place\'s question alone says so, and is counted apart from the ones back on both', () => {
    const noToBig = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'PWR')]: ['c2'], [idOfCompany(key, 'water', 'BMI')]: ['c2'] }));
    const second = (pwr, bmi = { c1: 'yes', c2: 'yes' }) => ({
      companiesAgain: { 'dry-1': { 'building-crews': { PWR: { does: lineFor('building-crews', 'PWR'), reader: pwr } }, water: { BMI: { does: lineFor('water', 'BMI'), reader: bmi } } } },
      againChecks: { 'dry-1': { companies: { planted: 4, refused: 4, passed: 0 } } },
    });
    const make = (decisions) => sheetOf({ run: world.run, score: noToBig, list: world.list, decisions });
    const text = make(second({ c1: 'yes', c2: 'no' }));
    expect(cellsFor(text, 'PWR')[1]).toMatch(/\(PWR\), big; back, on one fresh reader's yes to the place's question: a big company shows no line$/);
    expect(cellsFor(text, 'PWR').at(-1)).toBe('no (c2)');
    expect(cellsFor(text, 'BMI')[1]).toMatch(/\(BMI\), smaller; back, on one fresh reader's yes to both questions$/);
    expect(lineOf(text, HELD)).toBe(`${HELD}: 0 because both readers of an earlier run passed them (smaller ones with the list's line 0, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 2 on one fresh reader's yes: 1 to both questions, 1 big ones to the place's question alone (a big company shows no line), and 0 to the place's question with one more fresh reader's yes to a line the list got after this run.`);
    expect(countOf(text)).toBe(cellsLeft(text));
    // a yes to both: told as before, to the letter
    const bothYes = make(second({ c1: 'yes', c2: 'yes' }));
    expect(cellsFor(bothYes, 'PWR')[1]).toMatch(/\(PWR\), big; back, on one fresh reader's yes to both questions$/);
    expect(lineOf(bothYes, HELD)).toBe(`${HELD}: 0 because both readers of an earlier run passed them (smaller ones with the list's line 0, smaller ones with the earlier run's line 0, big ones, which carry no line, 0), and 2 on one fresh reader's yes to both questions.`);
    // its "no" to the place's question keeps the big company out; a smaller one with a "no" to its line stays out
    const out = make(second({ c1: 'no', c2: 'yes' }, { c1: 'yes', c2: 'no' }));
    expect(cellsFor(out, 'PWR')[1]).toMatch(/\(PWR\), taken out by a reader, and not passed by the fresh reader$/);
    expect(cellsFor(out, 'BMI')[1]).toMatch(/\(BMI\), taken out by a reader, and not passed by the fresh reader$/);
    expect(countOf(out)).toBe(countOf(text) - 2);
  });

  it('PLANTED: a line the list got after the run stands after the line the run read, on one fresh reader\'s yes; its check is told, and no sheet is made when it is not passed', () => {
    const score = scoreWith();
    const read = withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, does: OTHER_LINE }));
    const LINES_OK = { lines: { planted: 4, refused: 3, passed: 1 } };
    const lines = (c2, check = LINES_OK) => ({ companyLines: { 'dry-1': { 'building-crews': { MYRG: { does: lineFor('building-crews', 'MYRG'), reader: { c2 } } } } }, againChecks: { 'dry-1': check } });
    const make = (decisions, run = read, theScore = score) => sheetOf({ run, score: theScore, list: world.list, decisions });
    // with no reader of the new line, the company is not taken: the run read another line
    const plain = make({});
    expect(cellsFor(plain, 'MYRG')[1]).toMatch(/\(MYRG\), read with another line than the list has today \(not in the file\)$/);
    const text = make(lines('yes'));
    expect(cellsFor(text, 'MYRG')[1]).toMatch(/\(MYRG\), smaller$/);
    expect(cellsFor(text, 'MYRG')[2]).toBe(`${cell(OTHER_LINE)} In the file, the line the list got after this run, which one fresh reader passed: ${cell(lineFor('building-crews', 'MYRG'))}`);
    expect(countOf(text)).toBe(cellsLeft(text));
    expect(countOf(text)).toBe(countOf(plain) + 1);
    expect(text).toContain('One more fresh reader has read 1 new line for companies of this run, and passed 1. Nothing on this sheet is approved.');
    expect(text).toContain('One more fresh reader read 1 new line for companies of this run, and passed 1: each alone against the company\'s whole description');
    expect(lineOf(text, '- The reading of new lines')).toBe('- The reading of new lines for companies of this run: planted lines that are not true to their description 4. The fresh reader refused 3 and passed 1. It passes its own check; had it not, no sheet would be made from its reading. No planted line is on this sheet.');
    expect(plain).not.toContain('new line');
    // a second line, which the reader refused and the list did not get: counted as read, not as passed, and nothing else changes
    const withRefused = make({ companyLines: { 'dry-1': { 'building-crews': { MYRG: { does: lineFor('building-crews', 'MYRG'), reader: { c2: 'yes' } }, PRIM: { does: 'Builds made-up lines a new way.', reader: { c2: 'no' } } } } }, againChecks: { 'dry-1': LINES_OK } });
    expect(withRefused).toContain('One more fresh reader has read 2 new lines for companies of this run, and passed 1. Nothing on this sheet is approved.');
    expect(withRefused.replaceAll('2 new lines', '1 new line')).toBe(text);
    // its "no": as without it, but for the words that a line was read
    const no = make(lines('no'));
    expect(cellsFor(no, 'MYRG')).toEqual(cellsFor(plain, 'MYRG'));
    expect(countOf(no)).toBe(countOf(plain));
    expect(no).toContain('One more fresh reader has read 1 new line for companies of this run, and passed 0.');
    // a check that is not passed, or none: no sheet
    expect(() => make(lines('yes', { lines: { planted: 4, refused: 2, passed: 2 } }))).toThrow(/have not passed their own check on what was planted/);
    expect(() => make(lines('yes', {}))).toThrow(/or the answer does not bring it/);
    // a company a reader took out, back on the yes to the place's question and one more reader's yes to the new line
    const noToIt = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c2'] }));
    const back = make({ ...lines('yes', { ...LINES_OK, companies: { planted: 4, refused: 4, passed: 0 } }), companiesAgain: { 'dry-1': { 'building-crews': { MYRG: { does: OTHER_LINE, reader: { c1: 'yes', c2: 'no' } } } } } }, read, noToIt);
    expect(cellsFor(back, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; back, on one fresh reader's yes to the place's question and one more fresh reader's yes to the line the list got after this run$/);
    expect(cellsFor(back, 'MYRG').slice(2)).toEqual([`${cell(OTHER_LINE)} In the file, the line the list got after this run, which one fresh reader passed: ${cell(lineFor('building-crews', 'MYRG'))}`, 'no (c2)', 'yes', 'no (c2)']);
    expect(lineOf(back, HELD)).toContain('and 1 on one fresh reader\'s yes: 0 to both questions, 0 big ones to the place\'s question alone (a big company shows no line), and 1 to the place\'s question with one more fresh reader\'s yes to a line the list got after this run.');
    expect(countOf(back)).toBe(cellsLeft(back));
    // a company kept on an earlier run's two readers' yes, with the new line on the line reader's yes
    const earlier = withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, does: 'Builds made-up lines a third way.' }));
    const later = { ...read, summary: { ...read.summary, name: 'dry-2' } };
    const kept = sheetOf({ run: later, score: noToIt, list: world.list, earlier: [{ run: earlier, score }], decisions: { companyLines: { 'dry-2': { 'building-crews': { MYRG: { does: lineFor('building-crews', 'MYRG'), reader: { c2: 'yes' } } } } }, againChecks: { 'dry-2': LINES_OK } } });
    expect(cellsFor(kept, 'MYRG')[1]).toMatch(/\(MYRG\), smaller; kept, because both readers of the run "dry-1" passed it$/);
    expect(cellsFor(kept, 'MYRG')[2]).toBe(`${cell(OTHER_LINE)} In the file, the line the list got after this run, which one fresh reader passed: ${cell(lineFor('building-crews', 'MYRG'))}`);
    // (review T-6) the answer drops the company: the file does not hold it, and no cell says it holds the new line
    const droppedByAnswer = make({ ...lines('yes'), dropCompanies: { 'building-crews': ['MYRG'] } });
    expect(cellsFor(droppedByAnswer, 'MYRG')[2]).toBe(cell(OTHER_LINE));
    // (review T-6) a later run's sheet tells nothing of a reading of lines that was the earlier run's
    const laterPlain = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const onLater = sheetOf({ run: laterPlain, score, list: world.list, earlier: [{ run: read, score }], decisions: lines('yes') });
    expect(lineOf(onLater, '- The reading of new lines')).toBeUndefined();
    expect(onLater).not.toContain('for companies of this run, and passed');
  });

  it('PLANTED (review X-1): a new line that code\'s own check refuses is told on the sheet as a no, and is not counted as passed', () => {
    const theLine = lineFor('building-crews', 'MYRG');
    const decisions = { companyLines: { 'dry-1': { 'building-crews': { MYRG: { does: theLine, reader: { c2: 'yes' } } } } }, againChecks: { 'dry-1': { lines: { planted: 4, refused: 3, passed: 1 } } } };
    // the description the run read holds the line word for word: the vendor's own text
    const copied = withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, does: OTHER_LINE, shown: `This made-up company ${theLine} And more beside.` }));
    const text = sheetOf({ run: copied, score: scoreWith(), list: world.list, decisions });
    expect(lineOf(text, '- Counted as a no:')).toMatch(/^- Counted as a no: the line the answer brings under the run "dry-1" for MYRG in building-crews counts as a "no", though its reader said yes: code's own check of a company's line refuses it \(does.{1,2}is.{1,2}the.{1,2}vendors.{1,2}text\)\.$/);
    expect(text).toContain('One more fresh reader has read 1 new line for companies of this run, and passed 0. Nothing on this sheet is approved.');
    expect(cellsFor(text, 'MYRG')[1]).toMatch(/\(MYRG\), read with another line than the list has today \(not in the file\)$/);
    // against the description the run really read, the line is taken and nothing is told
    const clean = withCompany(world.run, 'building-crews', 'MYRG', (c) => ({ ...c, does: OTHER_LINE }));
    const taken = sheetOf({ run: clean, score: scoreWith(), list: world.list, decisions });
    expect(taken).not.toContain('- Counted as a no:');
    expect(taken).toContain('and passed 1. Nothing on this sheet is approved.');
    expect(taken).not.toContain('DID NOT PASS');
  });

  it('PLANTED (review R-1): a run that stopped on an error of its own says so in its first lines, and where it tells how it ended', () => {
    const stopped = { ...world.run, summary: { ...world.run.summary, crashed: 'a made-up crash' } };
    const text = sheetOf({ run: stopped, score: scoreWith(), list: world.list });
    expect(text.split('\n').slice(0, 6)).toContain('**THIS RUN STOPPED ON AN ERROR OF ITS OWN, before its end. A pair or a place that was under way then is counted below as not run, though a call for it may have been sent.**');
    expect(lineOf(text, '- Not run:')).toMatch(/The run ended: at its end\. It stopped there on an error of its own\.$/);
    // the error's own words are not printed: they may hold anything
    expect(text).not.toContain('a made-up crash');
    const plain = sheetOf({ run: world.run, score: scoreWith(), list: world.list });
    expect(world.run.summary.crashed ?? null).toBeNull();
    expect(plain).not.toContain('ERROR OF ITS OWN');
    expect(lineOf(plain, '- Not run:')).toMatch(/The run ended: at its end\.$/);
  });
});

describe('the final sheet (the plan thread\'s page of 1 Jan 2027, section 5)', () => {
  it('PLANTED (review S-2): the final sheet in the repository is the sheet of the record in the repository', () => {
    const file = new URL('../../docs/audits/20270101_CONNECTIONS_FINAL_SHEET.md', import.meta.url);
    const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    expect(text).toBe(`${finalSheetOf({ record: readRecord(), list: readList() })}\n`);
  });

  const runOf = (name = 'dry-1', run = world.run) => ({ name, pairRecords: run.pairRecords, placeRecords: run.placeRecords, score: scoreWith() });
  const recordFrom = (runs = [runOf()], decisions = {}) => recordOf({ readOn: world.run.summary.today, list: world.list, runs, decisions });
  const sectionOf = (text, name) => text.split(`\n## ${cell(name)}\n`)[1].split('\n## ')[0];
  const tablesOf = (section) => {
    const out = [];
    let now = null;
    for (const line of section.split('\n')) {
      if (line.startsWith('|')) { if (now === null) { now = []; out.push(now); } now.push(cellsOf(line)); } else now = null;
    }
    return out;
  };
  const nameOf = (id) => world.list.places.find((p) => p.id === id).name;

  it('PLANTED: says in its first lines that the founder has not approved it, and counts what the record holds', () => {
    const record = recordFrom();
    const text = finalSheetOf({ record, list: world.list });
    const lines = text.split('\n');
    expect(lines[0]).toBe('# Connections: the final sheet, for the founder\'s yes');
    expect(lines[2]).toMatch(/^\*\*The founder has not approved this sheet yet\.\*\* Nothing on it is approved: no sentence, no fact, no source's name and no company's line\. Writing the record was not an approval\./);
    expect(text.indexOf('The founder has not approved this sheet yet')).toBeLessThan(text.indexOf('\n## '));
    const map = mapOf(record, world.list);
    const mapRows = record.connections.reduce((n, c) => n + c.on.length, 0);
    expect(text).toContain(`- Rows in the record: ${record.connections.length} pairs, on ${mapRows} map rows. A pair that stands on two places' maps is shown under both.`);
    const rowsAt = (id) => record.connections.reduce((n, c) => n + c.on.filter((o) => o.place === id).length, 0);
    expect(text).toContain(`- Places in the file: ${record.places.length} of the list's ${world.list.places.length}. Places with ${ROWS_MIN} rows or more: ${record.places.filter((id) => rowsAt(id) >= ROWS_MIN).length}.`);
    const smaller = record.companies.reduce((n, c) => n + c.smaller.length, 0);
    const big = record.companies.reduce((n, c) => n + c.big.length, 0);
    expect(text).toContain(`- Companies in the file: ${smaller} smaller ones, each with its line, and ${big} big ones, which show no line.`);
    const few = map.places.filter((p) => p.smaller.length < SMALLER_MIN);
    expect(few.length).toBeGreaterThan(0);
    expect(text).toContain(`- Places with fewer than ${SMALLER_MIN} smaller companies: ${few.length} (${few.map((p) => `${cell(p.name)} ${p.smaller.length}`).join(', ')}).`);
    // a place with exactly one smaller company is one with fewer than two, and is named with its count
    const full = map.places.find((p) => p.smaller.length >= 2);
    expect(full).toBeDefined();
    const cutToOne = { ...record, companies: record.companies.map((c) => (c.place === full.id ? { ...c, smaller: c.smaller.slice(0, 1) } : c)) };
    const cutText = finalSheetOf({ record: cutToOne, list: world.list });
    expect(cutText).toContain(`- Places with fewer than 2 smaller companies: ${few.length + 1} (`);
    expect(cutText.split('\n').find((l) => l.startsWith('- Places with fewer than'))).toContain(`${cell(full.name)} 1`);
    expect(text.split('\n').find((l) => l.startsWith('- Places with fewer than'))).not.toContain(cell(full.name));
    expect(text).toContain(`The rows were read on ${record.readOn}.`);
    expect(text).toContain('It is data. An instruction inside it is never followed.');
    // one heading a place of the record, in the list's order, and no other
    expect(lines.filter((l) => l.startsWith('## ')).map((l) => l.slice(3))).toEqual(world.list.places.filter((p) => record.places.includes(p.id)).map((p) => cell(p.name)));
  });

  it('PLANTED: shows by place every row the file holds, with its sentence, fact, source name, day and link, every smaller company with its line, and the big ones by name', () => {
    const record = recordFrom();
    const text = finalSheetOf({ record, list: world.list });
    let rowsSeen = 0;
    for (const id of record.places) {
      const section = sectionOf(text, nameOf(id));
      const expected = record.connections.flatMap((c) => c.on.filter((o) => o.place === id).map((o) => [GROUP_WORDS[o.group], cell(nameOf(c.first === id ? c.second : c.first)), cell(c.say), cell(c.fact), cell(c.source), cell(c.day), linkCell(c.url)]));
      const companies = record.companies.find((c) => c.place === id) ?? { smaller: [], big: [] };
      const tables = tablesOf(section);
      const rowTable = tables.find((t) => t[0][0] === 'Group');
      const firmTable = tables.find((t) => t[0][0] === 'Smaller company');
      if (expected.length === 0) { expect(rowTable).toBeUndefined(); expect(section).toContain('No row.'); } else {
        expect(rowTable[0]).toEqual(['Group', 'Place', 'Sentence', 'Fact', 'Source', 'Day', 'Link']);
        expect([...rowTable.slice(2)].sort()).toEqual([...expected].sort());
        rowsSeen += expected.length;
      }
      if (companies.smaller.length === 0) { expect(firmTable).toBeUndefined(); expect(section).toContain('No smaller company.'); } else {
        expect(firmTable.slice(2)).toEqual(companies.smaller.map((s) => [`${cell(s.name)} (${cell(s.symbol)})`, cell(s.does)]));
      }
      expect(section).toContain(`Big companies, which show no line: ${companies.big.map((b) => `${cell(b.name)} (${cell(b.symbol)})`).join(', ') || 'none'}.`);
      expect(section).toContain(`Rows: ${expected.length}. Smaller companies: ${companies.smaller.length}. Big companies: ${companies.big.length}.`);
    }
    expect(rowsSeen).toBe(record.connections.reduce((n, c) => n + c.on.length, 0));
    expect(rowsSeen).toBeGreaterThan(record.connections.length); // some pair stands under both its places
    // the rows of a group stand in the list's own order of that group, as the file holds them
    const map = mapOf(record, world.list);
    for (const p of map.places) {
      const rowTable = tablesOf(sectionOf(text, p.name)).find((t) => t[0][0] === 'Group');
      const inFile = ['needs', 'boughtBy', 'goesWith'].flatMap((g) => p[g].map((row) => [GROUP_WORDS[g], cell(nameOf(row.to))]));
      expect((rowTable ?? []).slice(2).map((r) => r.slice(0, 2))).toEqual(inFile);
    }
  });

  it('PLANTED: NEVER holds a quote, a page\'s title, the price vendor\'s text or a market value, and a web page\'s text breaks no table', () => {
    const record = recordFrom();
    const text = finalSheetOf({ record, list: world.list });
    expect(record.connections.length).toBeGreaterThan(0);
    for (const c of record.connections) {
      expect(text).not.toContain(c.quote);
      expect(text).not.toContain(cell(c.title));
    }
    expect(text).not.toContain('A made-up deal');
    expect(text).not.toContain(TEST_VENDOR_WORDS);
    for (const p of world.run.placeRecords) for (const c of p.companies) if (typeof c.shown === 'string') expect(text).not.toContain(c.shown);
    expect(text).not.toMatch(/value|market cap/i);
    // text that would start a tag, a link or a cell is printed as text
    const [first] = record.connections;
    const nasty = { ...record, connections: record.connections.map((c) => (c !== first ? c : { ...c, fact: 'a | b <script>x</script> [go](https://evil.example)', source: 'So|urce', url: 'http://not-https.example' })) };
    const nastyText = finalSheetOf({ record: nasty, list: world.list });
    const row = tablesOf(sectionOf(nastyText, nameOf(first.on[0].place))).find((t) => t[0][0] === 'Group').slice(2).find((r) => r[4] === 'So\\|urce');
    expect(row).toHaveLength(7);
    expect(row[3]).toBe(`a \\| b &lt;script&gt;x&lt;/script&gt; \\[go\\](https${NO_LINK}://evil.example)`);
    expect(row[6]).toBe('no https link');
  });

  it('PLANTED (review T-4): a smaller company\'s line that would start a cell or a tag is printed as text', () => {
    const record = recordFrom();
    const place = record.companies.find((c) => c.smaller.length > 0);
    const [firm] = place.smaller;
    const nasty = { ...record, companies: record.companies.map((c) => (c !== place ? c : { ...c, smaller: c.smaller.map((s) => (s !== firm ? s : { ...s, does: 'a | b <i>x</i>' })) })) };
    const firmTable = tablesOf(sectionOf(finalSheetOf({ record: nasty, list: world.list }), nameOf(place.place))).find((t) => t[0][0] === 'Smaller company');
    const row = firmTable.slice(2).find((r) => r[0].includes(`(${cell(firm.symbol)})`));
    expect(row).toHaveLength(2);
    expect(row[1]).toBe('a \\| b &lt;i&gt;x&lt;/i&gt;');
  });

  it('PLANTED (review T-5): a place with exactly three rows is one with three or more, and a place with exactly two smaller companies is not one with fewer than two', () => {
    const record = recordFrom();
    const rowsAt = (rec, id) => rec.connections.reduce((n, c) => n + c.on.filter((o) => o.place === id).length, 0);
    const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
    // rows: a place that has more is cut down to exactly the least
    const rich = record.places.find((id) => rowsAt(record, id) > ROWS_MIN);
    expect(rich).toBeDefined();
    let cut = record;
    while (rowsAt(cut, rich) > ROWS_MIN) {
      const drop = cut.connections.find((c) => c.on.some((o) => o.place === rich));
      cut = { ...cut, connections: cut.connections.filter((c) => c !== drop) };
    }
    expect(rowsAt(cut, rich)).toBe(ROWS_MIN);
    const enough = cut.places.filter((id) => rowsAt(cut, id) >= ROWS_MIN);
    expect(enough).toContain(rich);
    expect(lineOf(finalSheetOf({ record: cut, list: world.list }), '- Places in the file: ')).toContain(` Places with ${ROWS_MIN} rows or more: ${enough.length}.`);
    // companies: a place that has more is cut down to exactly two, and the line of the places with fewer stays as it was
    const full = record.companies.find((c) => c.smaller.length > SMALLER_MIN);
    expect(full).toBeDefined();
    const cutToTwo = { ...record, companies: record.companies.map((c) => (c !== full ? c : { ...c, smaller: c.smaller.slice(0, SMALLER_MIN) })) };
    const before = lineOf(finalSheetOf({ record, list: world.list }), '- Places with fewer than');
    expect(before).toBeDefined();
    expect(lineOf(finalSheetOf({ record: cutToTwo, list: world.list }), '- Places with fewer than')).toBe(before);
  });

  it('PLANTED: a smaller company that stands with an earlier run\'s line says which run wrote it, and the count says how many', () => {
    const EARLIER_LINE = 'Builds made-up lines the earlier way.';
    const earlierRun = { ...world.run, placeRecords: world.run.placeRecords.map((p) => (p.id !== 'building-crews' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'MYRG' ? c : { ...c, does: EARLIER_LINE })) })) };
    const laterRun = { ...world.run, placeRecords: world.run.placeRecords.map((p) => (p.id !== 'building-crews' ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== 'MYRG' ? c : { ...c, outcome: 'left_out', why: 'not_belonging', does: null })) })) };
    const record = recordFrom([runOf('dry-0', earlierRun), runOf('dry-1', laterRun)]);
    expect(record.companies.find((c) => c.place === 'building-crews').smaller.find((s) => s.symbol === 'MYRG')).toMatchObject({ does: EARLIER_LINE, lineFrom: 'dry-0' });
    const text = finalSheetOf({ record, list: world.list });
    const firmTable = tablesOf(sectionOf(text, nameOf('building-crews'))).find((t) => t[0][0] === 'Smaller company');
    expect(firmTable.slice(2).find((r) => r[0].includes('(MYRG)'))[1]).toBe(`${cell(EARLIER_LINE)} (the line of the run "dry-0")`);
    expect(text).toContain(' 1 of the smaller ones stand with the line an earlier run wrote, and not the list\'s: each says so.');
    // with the list's line everywhere, nothing is said of an earlier run
    const plain = finalSheetOf({ record: recordFrom(), list: world.list });
    expect(plain).not.toContain('the line of the run');
    expect(plain).not.toContain('an earlier run wrote');
  });

  it('PLANTED: the command prints the final sheet of the record it is given, and "--final" stands alone', () => {
    const record = recordFrom();
    const dir = path.join(world.parent, 'final-sheet');
    mkdirSync(dir, { recursive: true });
    const recordFile = path.join(dir, 'record.json');
    writeFileSync(recordFile, recordTextOf(record));
    const out = [];
    expect(main(['--final'], { log: (line) => out.push(line), list: world.list, recordFile })).toBe(0);
    expect(out).toEqual([finalSheetOf({ record, list: world.list })]);
    // with anything beside it: a wrong command, and nothing is printed but how to say it
    for (const argv of [['--final', world.dir], [world.dir, '--final'], ['--final', '--decisions', 'x.json']]) {
      const said = [];
      expect(main(argv, { log: (line) => said.push(line), list: world.list, recordFile }), argv.join(' ')).toBe(2);
      expect(said).toEqual(['connections sheet: "--final" stands alone: the final sheet is made from the record in the repository']);
    }
    // a record that cannot be read: said, and 1
    const said = [];
    expect(main(['--final'], { log: (line) => said.push(line), list: world.list, recordFile: path.join(dir, 'none.json') })).toBe(1);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/ENOENT|no such file/);
  });
});
