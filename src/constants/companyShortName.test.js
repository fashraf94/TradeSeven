// src/constants/companyShortName.test.js
//
// A COMPANY'S SHORT NAME: ONE RULE IN TWO FILES, HELD EQUAL. The screens keep it in hub/planBoardModel.js (stockOf), because the hub loads
// nothing outside its own folder but the files its guard names; the server's plain lines load this folder's copy (shortNameOf). A company's
// name in a plain line must be the name the screen says beside it, so:
//   - the rule's letters are the same in both files: its three patterns, its first line and its loop;
//   - the two give the same answer for every name of a table of made-up names in the forms the lists write them.
// A change to one file alone turns a row here red.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { shortNameOf } from './companyShortName';
import { stockOf } from '../components/CommandCenter/hub/planBoardModel';

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const SERVER = read('./companyShortName.js');
const SCREEN = read('../components/CommandCenter/hub/planBoardModel.js');
const lineOf = (source, start) => { const lines = source.split('\n').filter((l) => l.startsWith(start)); expect(lines, start).toHaveLength(1); return lines[0]; };

describe('the rule\'s letters are the same in the server\'s copy and in the screens\' own', () => {
  it.each([
    ['the legal forms', 'const FORM = /'],
    ['the kinds of share', 'const SHARE = /'],
    ['the names said whole', 'const SAID_WHOLE = /'],
    ['the first line: the name without "The"', '  let short = whole.trim().replace('],
    ['the loop', '  while ((FORM.test(short) || SHARE.test(short)) && !SAID_WHOLE.test(short))'],
    ['what is left, or the whole name', '  return short || whole;'],
  ])('%s', (_what, start) => {
    expect(lineOf(SERVER, start)).toBe(lineOf(SCREEN, start));
  });

  it('each pattern is one whole line that ends where the pattern ends, so the comparison above reads all of it', () => {
    for (const start of ['const FORM = /', 'const SHARE = /', 'const SAID_WHOLE = /']) expect(lineOf(SERVER, start)).toMatch(/\/i;$/);
  });

  it('the server\'s copy loads nothing, and the screens\' file does not load it', () => {
    expect(SERVER).not.toMatch(/^import |require\(|import\(/m);
    expect(SCREEN).not.toMatch(/companyShortName|shortNameOf/);
  });
});

describe('the two give the same answer', () => {
  // made-up companies, in the forms the lists write a name
  const NAMES = [
    'Zentrobe Sheds, Inc.', 'The Quillfeather Lanterns Company', 'Harrowgate Kilns Corp', 'Harrowgate Kilns Corporation', 'Pellwick Looms Ltd.', 'Pellwick Looms Limited',
    'Ostrava Reedworks PLC', 'Ostrava Reedworks p.l.c.', 'Brindlemoor N.V.', 'Brindlemoor NV', 'Calderwick S.A.', 'Calderwick SA', 'Tannhaus AG', 'Vellmark SE', 'Lindqvist Oyj',
    'Zentrobe Sheds, Inc. Class A', 'Zentrobe Sheds Inc Class B Common Stock', 'Quillfeather Lanterns Co. Ordinary Shares', 'Harrowgate Kilns Ltd American Depositary Shares',
    'Pellwick Looms ADR', 'Brindlemoor Holding', 'Calderwick Group', 'Tannhaus.com', 'Joint Stock Company Vellmark', 'Southern Company', 'News Corp', 'News Corporation',
    'People Inc.', 'Pool Corporation', 'TMC the metals company', 'Zentrobe & Co.', 'Zentrobe Sheds -', 'Inc.', 'The', '  Zentrobe Sheds, Inc.  ', 'ZNTB', 'Zentrobe', "Zentrobe's Sheds, Inc.",
    'Zentrobe Sheds LLC', 'Zentrobe Sheds L.P.', 'Zentrobe Sheds National Association', 'Zentrobe Sheds (The)', 'Zentrobe Sheds Tbk PT', 'Zentrobe Sheds Units', 'Zentrobe Sheds Series A',
  ];

  it.each(NAMES)('%s', (name) => {
    expect(shortNameOf(name)).toBe(stockOf({ name, symbol: 'ZNTB' }));
  });

  it('the table is not blind: it holds names the rule shortens, names it leaves whole, and one of which nothing is left', () => {
    const answers = NAMES.map((name) => [name, shortNameOf(name)]);
    expect(answers.filter(([name, short]) => short !== name.trim()).length).toBeGreaterThan(20);
    expect(answers.filter(([name, short]) => short === name).length).toBeGreaterThan(5);
    expect(Object.fromEntries(answers)).toMatchObject({
      'Zentrobe Sheds, Inc.': 'Zentrobe Sheds', 'The Quillfeather Lanterns Company': 'Quillfeather Lanterns', 'Brindlemoor Holding': 'Brindlemoor Holding', 'News Corp': 'News Corp', 'Inc.': 'Inc.',
    });
  });

  it('a row with no name is said by its symbol on the screens; the server hands the rule a name it holds', () => {
    expect(stockOf({ name: null, symbol: 'ZNTB' })).toBe('ZNTB');
    expect(shortNameOf('ZNTB')).toBe('ZNTB');
  });
});
