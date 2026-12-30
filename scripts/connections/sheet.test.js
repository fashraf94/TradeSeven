// scripts/connections/sheet.test.js
//
// Connections, first build: the sheet. One row a pair with both readers' answers, the companies, what fell out and why,
// the places that are thin, and what was spent. A web page's text is printed as text and can break no table; the price
// vendor's text and the market values are never on it; planted rows are never on it.

import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import { pairsOf, readList, runOrderOf } from './list.mjs';
import { orderOf } from './record.mjs';
import { GROUP_WORDS, NO_LINK, ROWS_MIN, SMALLER_MIN, cell, linkCell, main, sheetOf } from './sheet.mjs';
import { TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfCompany, idOfPair, idOfPlant } from './testing.mjs';

let world;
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
    expect(text).toContain(`- Rows that live: 16 pairs, on ${items.reduce((n, i) => n + i.claims.length, 0)} map rows of the list's 151.`);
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

  it('names both groups where a pair is on two maps', () => {
    const table = tableAfter(text, '## The rows that live');
    const placeOf = (id) => world.list.places.find((p) => p.id === id);
    const two = items.findIndex((i) => i.claims.length === 2);
    const one = items.findIndex((i) => i.claims.length === 1);
    const [a, b] = items[two].claims;
    expect(cellsOf(table[2 + two])[1]).toBe(`${GROUP_WORDS[a.group]}; seen from ${placeOf(b.place).name}: ${GROUP_WORDS[b.group]}`);
    expect(cellsOf(table[2 + one])[1]).toBe(GROUP_WORDS[items[one].claims[0].group]);
    expect(GROUP_WORDS).toEqual({ needs: 'needs', boughtBy: 'bought by', goesWith: 'goes with' });
  });

  it('prints the companies: place, company with its side, line, reader 1, reader 2, the smaller ones first', () => {
    const table = tableAfter(text, '## The companies');
    expect(table[0]).toBe('| Place | Company | Line | Reader 1 | Reader 2 |');
    expect(table).toHaveLength(2 + 17);
    const crews = table.map(cellsOf).filter((c) => c[0] === 'Building crews');
    expect(crews.map((c) => c[1].split(', ').at(-1))).toEqual(['smaller', 'smaller', 'smaller', 'big', 'big', 'big', 'big', 'a spare (not in the file)']);
    expect(crews.every((c) => c[2] === 'Made-up power lines' && c[3] === 'not read')).toBe(true);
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

  it('names every place with fewer than three rows, and every place with fewer than two smaller companies', () => {
    expect([ROWS_MIN, SMALLER_MIN]).toEqual([3, 2]);
    const rowsAt = (id) => items.reduce((n, i) => n + i.claims.filter((c) => c.place === id).length, 0);
    const few = world.list.places.filter((p) => rowsAt(p.id) < 3);
    const section = text.slice(text.indexOf('## Places with fewer than 3 rows'), text.indexOf('## Places with fewer than 2 smaller companies'));
    expect(section.split('\n').filter((l) => l.startsWith('- '))).toHaveLength(few.length);
    for (const p of few) expect(section).toContain(`- ${p.name}: ${rowsAt(p.id)} (`);
    expect(section).not.toContain('- Chips:'); // chips has more than three rows in this run
    const smaller = text.slice(text.indexOf('## Places with fewer than 2 smaller companies'), text.indexOf('## What was spent'));
    expect(smaller).toContain('- Water: 1 (the list names 1)');
    expect(smaller).toContain('- Power plants: not read (the list names 1)');
    expect(smaller).not.toContain('- Chips:');
    expect(smaller).not.toContain('- Building crews:');
  });

  it('says what fell out and why, and what was spent', () => {
    expect(text).toContain('- The model\'s own no (a good answer): none.');
    expect(text).toContain('- Spares, left in between and not in the file: STRL in Building crews.');
    expect(text).toContain('- Not run: 0 pairs, 0 places. The run ended: at its end.');
    expect(text).toContain('- This run: $0.0000 (the model $0.0000 in 19 calls, the search $0.0000 in 16 searches, 17 reads from the price vendor at no charge).');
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

  it('puts the companies in order again once a reader has taken one out', () => {
    const score = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c1'] }));
    const text = sheetOf({ run: world.run, score, list: world.list });
    const crews = tableAfter(text, '## The companies').slice(2).map(cellsOf).filter((c) => c[0] === 'Building crews');
    expect(crews.map((c) => c[1].split(', ').at(-1))).toEqual(['smaller', 'smaller', 'smaller', 'big', 'big', 'big', 'big', 'taken out by a reader']);
    expect(crews.at(-1)[1]).toMatch(/\(MYRG\), taken out by a reader$/);
    expect(crews.at(-1).slice(3)).toEqual(['no (c1)', 'yes']);
    expect(text).toContain('and 1 companies (MYRG in Building crews).');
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
    const order = runOrderOf(pairsOf(readList().places));
    beforeAll(async () => {
      // a run for the gaps: three pairs the first run did not look up (none to or from chips or water), and one place it did not read
      const gaps = order.slice(16).filter((p) => ![p.first, p.second].some((id) => id === 'chips' || id === 'water')).slice(0, 3);
      second = await dryRunForTests({ pairIds: gaps.map((p) => p.id), placeIds: ['power-plants'], name: 'dry-2' });
      made.push(second.parent);
      firstScore = scoreWith();
    });
    const sectionOf = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to));
    const rowsSection = (text) => sectionOf(text, '## Places with fewer than 3 rows', '## Places with fewer than 2 smaller companies');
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
      expect(both).toContain(`- Over this run and the one before it, once the design thread's answer so far is counted: ${items.length + 3} pairs live, on ${[...items, ...laterItems].reduce((n, i) => n + i.claims.length, 0)} map rows.`);
      expect(alone).not.toContain('- Over this run');
      // the tables hold this run's rows alone: they are the rows to read
      expect(tableAfter(both, '## The rows that live')).toHaveLength(2 + 3);
    });

    it('counts a place\'s smaller companies as the last run that read the place left them', () => {
      const alone = sheetOf({ run: second.run, score: null, list: world.list });
      const both = sheetOf({ run: second.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
      expect(smallerSection(alone)).toContain('- Water: not read (the list names 1)');
      expect(smallerSection(both)).toContain('- Water: 1 (the list names 1)'); // read by the first run
      expect(smallerSection(both)).not.toContain('- Power plants: not read'); // read by this run
      expect(smallerSection(both)).toMatch(/^- Power plants: [01] \(the list names 1\)$/m);
      expect(smallerSection(both)).not.toContain('- Chips:');
      expect(smallerSection(alone)).toContain('- Chips: not read');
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
    const order = runOrderOf(pairsOf(readList().places));
    // a second run that reads one place of the first run again
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const sideOf = (text, symbol) => tableAfter(text, '## The companies').slice(2).map(cellsOf).find((cells) => cells[1].includes(`(${symbol})`))[1].split('), ')[1];
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));

  it('PLANTED (review NC-1): a later run\'s sheet tells each company\'s side as the file will hold it, with the design thread\'s answer counted', () => {
    const earlier = [{ run: world.run, score: firstScore }];
    const crews = again.run.placeRecords.find((p) => p.id === 'building-crews');
    const before = orderOf(crews);
    const [biggest] = before.big;
    const moved = before.spare.at(-1);
    expect(moved).toBeTruthy();
    const plain = sheetOf({ run: again.run, score: null, list: world.list, earlier });
    expect(sideOf(plain, biggest)).toBe('big');
    expect(sideOf(plain, moved)).toBe('a spare (not in the file)');
    expect(lineOf(plain, '- Spares, left in between')).toContain(`${moved} in Building crews`);
    // the design thread takes the biggest company out: it is told as taken out, and the spare is told as the file will hold it
    const text = sheetOf({ run: again.run, score: null, list: world.list, earlier, decisions: { dropCompanies: { 'building-crews': [biggest] } } });
    const after = orderOf(crews, [biggest]);
    expect(after.big).toContain(moved);
    expect(sideOf(text, biggest)).toBe('taken out by the design thread');
    for (const s of after.smaller) expect(sideOf(text, s), s).toBe('smaller');
    for (const s of after.big) expect(sideOf(text, s), s).toBe('big');
    for (const s of after.spare) expect(sideOf(text, s), s).toBe('a spare (not in the file)');
    expect(lineOf(text, '- Spares, left in between')).toContain(', over this run and the one before it: ');
    expect(lineOf(text, '- Spares, left in between')).not.toContain(`${moved} in Building crews`);
    // a place the design thread leaves out: its companies are told so
    const without = sheetOf({ run: again.run, score: null, list: world.list, earlier, decisions: { dropPlaces: ['building-crews'] } });
    expect(sideOf(without, biggest)).toBe('its place is left out by the design thread');
    // a first run's sheet reads as it did
    const first = sheetOf({ run: world.run, score: firstScore, list: world.list });
    expect(lineOf(first, '- Spares, left in between')).toMatch(/^- Spares, left in between and not in the file: /);
    expect(lineOf(first, '- Companies that changed sides')).toMatch(/^- Companies that changed sides: /);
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
    const order = runOrderOf(pairsOf(readList().places));
    // a second run that reads one place of the first run again
    again = await dryRunForTests({ pairIds: [order[20].id], placeIds: ['building-crews'], name: 'dry-2' });
    made.push(again.parent);
    firstScore = scoreWith();
  });
  const lineOf = (text, start) => text.split('\n').find((l) => l.startsWith(start));
  /** The first run's rows found again, one for one, by a run of another name. */
  const sameAgain = () => ({ ...world.run, summary: { ...world.run.summary, name: 'dry-2' } });

  it('PLANTED (review PC-2): a row whose source got a "no" in another run is not among the rows that live, and the sheet says why', () => {
    const one = items[0];
    const two = items.find((i) => i.claims.length === 2 && i.pair !== one.pair);
    const total = items.reduce((n, i) => n + i.claims.length, 0);
    // in the first run a reader said no to one row, and to the second map of another
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'], [idOfPair(key, two.pair)]: ['q3b'] }));
    const text = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    // the row the earlier reader refused is out here too; every other row is the first run's own source found again, so
    // the file keeps the first run's rows (the second with the one map its reader left it) and none lives here
    expect(text).toContain('## The rows that live\n\nNone.\n');
    expect(lineOf(text, '- Out, whatever this run')).toBe(`- Out, whatever this run's readers said, because the same source (the same link and the same quote) got a "no" in another run: ${cell(one.pair)}.`);
    const found = items.filter((i) => i.pair !== one.pair).map((i) => `${cell(i.pair)} (the run "dry-1")`).join(', ');
    expect(lineOf(text, '- Found again by this run')).toBe(`- Found again by this run, and in the file already as an earlier run read it (the same link and the same quote); the file keeps that row as it is, and this run's sentence and fact for it are not used: ${found}.`);
    expect(found).toContain(cell(two.pair));
    expect(lineOf(text, '- Rows that live')).toMatch(/^- Rows that live: 0 pairs, on 0 map rows of the list's /);
    expect(text).toContain(`: ${items.length - 1} pairs live, on ${total - one.claims.length - 1} map rows.`);
    // with no "no" in the earlier run every row is found again
    const passed = sheetOf({ run: sameAgain(), score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(passed).toContain('## The rows that live\n\nNone.\n');
    expect(passed).not.toContain('- Out, whatever this run');
    expect(lineOf(passed, '- Found again by this run')).toContain(`${cell(one.pair)} (the run "dry-1")`);
    expect(passed).toContain(`: ${items.length} pairs live, on ${total} map rows.`);
    // alone, every row is among the rows that live and neither line is printed
    const alone = sheetOf({ run: sameAgain(), score: null, list: world.list });
    expect(tableAfter(alone, '## The rows that live')).toHaveLength(2 + items.length);
    expect(alone).not.toContain('- Out, whatever this run');
    expect(alone).not.toContain('- Found again by this run');
    expect(lineOf(alone, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length} pairs, on ${total} map rows of the list's `));
    // a row this run's own readers took out is told as theirs, and not as another run's
    const ownNo = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const own = sheetOf({ run: sameAgain(), score: ownNo, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(tableAfter(own, '## Rows a reader took out').slice(2).map(cellsOf).map((c) => c[5])).toEqual([cell(one.quote)]);
    expect(own).not.toContain('- Out, whatever this run');
  });

  it('PLANTED (review PC-8): a company this run could not read is told as kept, with its side, only where the file keeps it; the sides that changed are told over every run', () => {
    const earlierRun = structuredClone(world.run);
    const run = structuredClone(again.run);
    const crews = run.placeRecords.find((p) => p.id === 'building-crews');
    const lost = crews.companies.find((c) => c.outcome === 'belongs' && c.side === 'smaller');
    expect(lost).toBeTruthy();
    // the earlier run read it as the biggest company of its place; this run could not read it
    const before = earlierRun.placeRecords.find((p) => p.id === 'building-crews').companies.find((c) => c.symbol === lost.symbol);
    expect(before.outcome).toBe('belongs');
    before.value = 1e15;
    Object.assign(lost, { outcome: 'left_out', why: 'read_failed', does: null });
    const earlier = [{ run: earlierRun, score: firstScore }];
    const text = sheetOf({ run, score: null, list: world.list, earlier });
    expect(lineOf(text, '- Companies left out by code')).toContain(`${cell(lost.symbol)} in Building crews (read\\_failed), kept as an earlier run read it: big`);
    expect(lineOf(text, '- Companies that changed sides')).toContain(`${cell(lost.symbol)} in Building crews, to big`);
    // counted alone, this run knows nothing of that company's side
    const alone = sheetOf({ run, score: null, list: world.list });
    expect(lineOf(alone, '- Companies that changed sides')).not.toContain(`${cell(lost.symbol)} in Building crews`);
    expect(alone).not.toContain('kept as an earlier run read it');
    // the design thread took that company out, or left its place out: the file does not keep it, and the sheet does not say it is kept
    for (const decisions of [{ dropCompanies: { 'building-crews': [lost.symbol] } }, { dropPlaces: ['building-crews'] }]) {
      const after = sheetOf({ run, score: null, list: world.list, earlier, decisions });
      expect(lineOf(after, '- Companies left out by code')).toContain(`${cell(lost.symbol)} in Building crews (read\\_failed)`);
      expect(after).not.toContain('kept as an earlier run read it');
    }
  });
});

describe('mended after the fourth review: the sheet', () => {
  let again;
  let firstScore;
  beforeAll(async () => {
    const order = runOrderOf(pairsOf(readList().places));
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

  it('PLANTED (review QC-2): a row found again is not among the rows that live, and its later sentence is nowhere among them', () => {
    const [one, two, three] = items;
    const run = laterRun([one.pair, two.pair], { [two.pair]: { say: 'A later made-up line stands here.' } });
    const text = sheetOf({ run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    const rows = tableAfter(text, '## The rows that live').slice(2).map(cellsOf);
    // the rows from another link live here; the two from the same source do not
    expect(rows).toHaveLength(items.length - 2);
    expect(rows.map((c) => c[3])).not.toContain('A later made-up line stands here.');
    expect(rows.some((c) => c[8] === linkCell(`${three.url}-later`))).toBe(true);
    expect(rows.some((c) => c[8] === linkCell(one.url))).toBe(false);
    expect(lineOf(text, '- Found again by this run')).toBe(`- Found again by this run, and in the file already as an earlier run read it (the same link and the same quote); the file keeps that row as it is, and this run's sentence and fact for it are not used: ${cell(one.pair)} (the run "dry-1"), ${cell(two.pair)} (the run "dry-1").`);
    expect(lineOf(text, '- Rows that live')).toMatch(new RegExp(`^- Rows that live: ${items.length - 2} pairs, `));
  });

  it('PLANTED (review QC-3): the row tables are the same before and after the answer to this very sheet', () => {
    const [one, two] = items;
    const run = laterRun([one.pair, two.pair]);
    // in the first run a reader said no to the first row; this run found the same source for it again, and for the second
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const earlier = [{ run: world.run, score: earlierScore }];
    const before = sheetOf({ run, score: null, list: world.list, earlier });
    // the design thread's answer to this sheet takes both out
    const after = sheetOf({ run, score: null, list: world.list, earlier, decisions: { rows: { 'dry-2': { dropPairs: [one.pair, two.pair] } } } });
    expect(tableAfter(before, '## The rows that live')).toHaveLength(2 + items.length - 2);
    expect(partOf(after, '## The rows that live', '## The companies')).toBe(partOf(before, '## The rows that live', '## The companies'));
    for (const start of ['- Out, whatever this run', '- Found again by this run', '- Rows that live']) {
      expect(lineOf(before, start)).toBeTruthy();
      expect(lineOf(after, start)).toBe(lineOf(before, start));
    }
    expect(lineOf(before, '- Out, whatever this run')).toContain(cell(one.pair));
    expect(lineOf(before, '- Found again by this run')).toContain(cell(two.pair));
    // the answer is counted where the sheet counts over the runs: the second pair, taken out here, no longer lives anywhere
    expect(before).toContain(`: ${items.length - 1} pairs live, on `);
    expect(after).toContain(`: ${items.length - 2} pairs live, on `);
  });

  it('PLANTED (review QC-4): a row that another run\'s "no" took out, or that is found again, is not told as taken out by this run\'s readers', () => {
    const [one] = items;
    const sameAgain = { ...world.run, summary: { ...world.run.summary, name: 'dry-2' } };
    const earlierScore = scoreWith((key) => ({ [idOfPair(key, one.pair)]: ['q1'] }));
    const text = sheetOf({ run: sameAgain, score: firstScore, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    expect(text).toContain('## Rows a reader took out\n\nNone.\n');
    expect(lineOf(text, '- Out, whatever this run')).toContain(cell(one.pair));
    expect(lineOf(text, '- Taken out by a reader')).toMatch(/^- Taken out by a reader: 0 pairs /);
  });

  it('PLANTED (review QC-5): a company a reader of another run said "no" to is told as taken out there, whatever this run\'s readers said', () => {
    const companyCell = (text) => tableAfter(text, '## The companies').slice(2).map(cellsOf).find((c) => c[1].includes('(MYRG)'))[1];
    const earlierScore = scoreWith((key) => ({ [idOfCompany(key, 'building-crews', 'MYRG')]: ['c2'] }));
    const text = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: earlierScore }] });
    expect(companyCell(text)).toMatch(/\(MYRG\), taken out by a reader of another run$/);
    expect(lineOf(text, '- Companies out, whatever this run')).toBe('- Companies out, whatever this run\'s readers said, because a reader of another run said "no" to them in that place: MYRG in Building crews.');
    // with no "no" in the earlier run the company has its side, and the line is not printed
    const passed = sheetOf({ run: again.run, score: null, list: world.list, earlier: [{ run: world.run, score: firstScore }] });
    expect(companyCell(passed)).toMatch(/\(MYRG\), (smaller|big)$/);
    expect(passed).not.toContain('- Companies out, whatever this run');
    // a "no" from the run's own readers is told as theirs
    const own = sheetOf({ run: world.run, score: earlierScore, list: world.list });
    expect(companyCell(own)).toMatch(/\(MYRG\), taken out by a reader$/);
    expect(own).not.toContain('- Companies out, whatever this run');
  });
});
