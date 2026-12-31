// scripts/experiments/directions-exam-run/pack.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE PACK'S DOOR, tested with made-up files only. The sealed pack is never opened, looked
// for or named by a path here: its pins are checked as three constants, and every file below is written by these rows.
//   · its name, its size, its SHA-256 and its shape are each asked for, and each alone is enough to refuse
//   · a dry run takes the made-up pack only, and never a file whose hash is the sealed pack's
//   · no refusal carries anything of what a file holds
//   · run 1 of every case comes before run 2 of any
//   · the scrub takes the pack's sentences out of a text, whole or cut short

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REPO_ROOT } from './app.mjs';
import { MADE_UP_FILE, MADE_UP_SCHEMA, PARTS, SEALED, casesOf, openPack, sentenceScrubberOf, sittingsOf } from './pack.mjs';

const SECRET = 'the words of a made-up sentence that no message may hold';
const madeUp = (over = {}) => ({ schema: MADE_UP_SCHEMA, note: 'made up', cases: [{ id: 'S1', part: 'read', runs: 2, sentence: SECRET, stopAfter: 'read' }, { id: 'D1', part: 'filled_form', runs: 1, sentence: `${SECRET} two` }], ...over });
/** A pack of the sealed one's counts and ids, every sentence made up by its number. */
const wholeShape = () => ({
  schema: SEALED.schema, note: 'made up',
  cases: Object.entries(PARTS).flatMap(([part, { letter, cases, runs }]) => Array.from({ length: cases }, (_, i) => ({ id: `${letter}${i + 1}`, part, runs, sentence: `${SECRET} ${letter} ${i + 1}`, ...(part === 'read' ? { stopAfter: 'read' } : {}) }))),
});
const sha = (text) => createHash('sha256').update(text).digest('hex');
let tmp;
let n = 0;
const write = (name, text) => { n += 1; const dir = path.join(tmp, `d${n}`); mkdirSync(dir); const file = path.join(dir, name); writeFileSync(file, text); return file; };
/** A made-up file, and pins that fit it: what the sealed pack's own pins are to the sealed pack. */
const pinned = (value = madeUp(), name = 'made-up.json') => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return { file: write(name, text), expect: { name, sha256: sha(text), bytes: Buffer.byteLength(text), schema: MADE_UP_SCHEMA }, text };
};
const said = (work) => { try { work(); } catch (err) { return err.message; } return 'opened'; };
beforeAll(() => { tmp = mkdtempSync(path.join(os.tmpdir(), 'directions-exam-pack-')); });
afterAll(() => { rmSync(tmp, { recursive: true, force: true }); });

describe('the sealed pack\'s pins', () => {
  it('are the build prompt\'s: its name, its hash, its size, and nothing else of it', () => {
    expect(SEALED).toEqual({ name: 'cases.leave-out-1.json', sha256: '95307de9b4195c9a12a2ab784322f92ba8cc4c0f5874e87677f11f207a8389ee', bytes: 2297, schema: 'e2-directions-cases-3' });
    expect(Object.isFrozen(SEALED)).toBe(true);
    expect(Object.fromEntries(Object.entries(PARTS).map(([p, v]) => [p, [v.letter, v.cases, v.runs]]))).toEqual({ first_look: ['F', 6, 2], read: ['S', 8, 2], whole_run: ['W', 1, 2], filled_form: ['D', 0, 1] });
  });
});

describe('the door of a real run', () => {
  const real = ({ file, expect: pins }, over = {}) => said(() => openPack({ file, mode: 'real', repoRoot: REPO_ROOT, expect: { ...pins, ...over } }));

  it('opens a file whose name, size and hash all fit, and hands back its cases', () => {
    const p = pinned();
    const out = openPack({ file: p.file, mode: 'real', repoRoot: REPO_ROOT, expect: p.expect });
    expect(out.cases.map((c) => [c.id, c.part, c.runs])).toEqual([['S1', 'read', 2], ['D1', 'filled_form', 1]]);
    expect([out.sha256, out.bytes, out.name]).toEqual([p.expect.sha256, p.expect.bytes, 'made-up.json']);
  });
  it('each check alone is enough to refuse: the name, the size, the hash', () => {
    const p = pinned();
    expect(real(p, { name: 'another.json' })).toContain('its name is not the sealed pack\'s');
    expect(real(p, { bytes: p.expect.bytes + 1 })).toContain('its size is not');
    expect(real(p, { sha256: sha('another text') })).toContain('its SHA-256 is not the sealed pack\'s');
    // one letter of a sentence changed: the same name and the same size, another hash
    writeFileSync(p.file, p.text.replace('words', 'wards'));
    expect(real(p)).toContain('its SHA-256 is not the sealed pack\'s');
  });
  it('no path, a path that is not whole, no such file, a folder, and a file in this repository are refused', () => {
    const p = pinned();
    for (const [file, why] of [[undefined, 'must hold its whole path'], ['', 'must hold its whole path'], ['made-up.json', 'must be a whole path'], [path.join(tmp, 'none', 'made-up.json'), 'no plain file'], [path.dirname(p.file), 'no plain file']]) {
      expect(real({ file, expect: p.expect }), String(file)).toContain(why);
    }
    expect(real({ file: MADE_UP_FILE, expect: p.expect })).toContain('outside every repository');
    expect(real({ file: path.join(REPO_ROOT, 'none.json'), expect: p.expect })).toContain('outside every repository');
  });
  it('the made-up pack itself is not taken by a real run', () => {
    const copy = write('made-up.json', readFileSync(MADE_UP_FILE));
    expect(said(() => openPack({ file: copy, mode: 'real', repoRoot: REPO_ROOT }))).toContain('its name is not the sealed pack\'s');
    const named = write(SEALED.name, readFileSync(MADE_UP_FILE));
    expect(said(() => openPack({ file: named, mode: 'real', repoRoot: REPO_ROOT }))).toMatch(/its size is not|its SHA-256 is not/);
  });
  it('the spent pack is not taken by a real run: its name is refused, whatever the file holds', () => {
    const spent = write('cases.directions-3.json', JSON.stringify(wholeShape()));
    expect(said(() => openPack({ file: spent, mode: 'real', repoRoot: REPO_ROOT }))).toContain('its name is not the sealed pack\'s');
  });
});

describe('the door of a dry run', () => {
  it('takes the made-up pack of this folder, which is known by its schema word', () => {
    const out = openPack({ file: MADE_UP_FILE, mode: 'dry', repoRoot: REPO_ROOT });
    expect(path.basename(MADE_UP_FILE)).not.toMatch(/cases\./i);
    expect(new Set(out.cases.map((c) => c.part))).toEqual(new Set(Object.keys(PARTS)));
    expect(JSON.parse(readFileSync(MADE_UP_FILE, 'utf8')).schema).toBe(MADE_UP_SCHEMA);
  });
  it('refuses a file whose hash is the sealed pack\'s, whatever its name', () => {
    const p = pinned(madeUp(), 'any-name.json');
    expect(said(() => openPack({ file: p.file, mode: 'dry', repoRoot: REPO_ROOT }))).toBe('opened'); // the control
    expect(said(() => openPack({ file: p.file, mode: 'dry', repoRoot: REPO_ROOT, expect: p.expect }))).toContain('this is the sealed pack, and a dry run never takes it');
  });
  it('refuses a name with "cases." before it looks for the file, and another schema', () => {
    expect(said(() => openPack({ file: path.join(tmp, 'none', SEALED.name), mode: 'dry', repoRoot: REPO_ROOT }))).toContain('this name is a sealed pack\'s');
    expect(said(() => openPack({ file: pinned(wholeShape(), 'any-name.json').file, mode: 'dry', repoRoot: REPO_ROOT }))).toContain('its schema is not the one expected');
  });
  it('no mode, no door', () => {
    expect(said(() => openPack({ file: MADE_UP_FILE, repoRoot: REPO_ROOT }))).toContain('no mode was given');
  });
});

describe('the shape', () => {
  it('a pack of the sealed one\'s counts and ids passes: 15 cases, 30 sittings', () => {
    const cases = casesOf(wholeShape(), { sealed: true });
    expect([cases.length, sittingsOf(cases).length]).toEqual([15, 30]);
    expect(cases.every((c) => Object.keys(c).sort().join() === 'id,part,runs,sentence')).toBe(true);
  });
  const wrong = [
    ['is no object', () => null, 'it is not an object'], ['is a list', () => [], 'it is not an object'],
    ['has another schema', (p) => ({ ...p, schema: 'another' }), 'its schema'], ['holds a field that is not known', (p) => ({ ...p, key: SECRET }), 'it holds a field beside'],
    ['holds no cases', (p) => ({ ...p, cases: [] }), 'no list of cases'], ['holds its cases as an object', (p) => ({ ...p, cases: {} }), 'no list of cases'],
    ['has a case that is no object', (p) => { p.cases[4] = SECRET; return p; }, 'case 5 of the list is not an object'],
    ['has a case with a field that is not known', (p) => { p.cases[4].expected = SECRET; return p; }, 'case 5 of the list holds a field'],
    ['has a case of no part', (p) => { p.cases[4].part = SECRET; return p; }, 'case 5 of the list names no part'],
    ['has a case of a part every object has', (p) => { p.cases[4].part = 'toString'; return p; }, 'case 5 of the list names no part'],
    ['has an id of another part', (p) => { p.cases[4].id = 'S5'; return p; }, 'case 5 of the list has an id that does not fit'],
    ['has an id twice', (p) => { p.cases[4].id = 'F1'; return p; }, 'case 5 of the list repeats an id'],
    ['has another number of runs', (p) => { p.cases[4].runs = 3; return p; }, 'case 5 of the list has another number of runs'],
    ['has a case with no sentence', (p) => { p.cases[4].sentence = '  '; return p; }, 'case 5 of the list has no sentence'],
    ['has a stop on a part that has none', (p) => { p.cases[4].stopAfter = 'read'; return p; }, 'case 5 of the list has a stop'],
    ['has another stop on a read', (p) => { p.cases[6].stopAfter = SECRET; return p; }, 'case 7 of the list has a stop'],
    ['is one case short', (p) => { p.cases.splice(4, 1); return p; }, 'another number of first_look cases'],
    ['holds a seventh first look', (p) => { p.cases.push({ id: 'F7', part: 'first_look', runs: 2, sentence: SECRET }); return p; }, 'another number of first_look cases'],
    ['holds one filled form, a part the made-up pack alone has', (p) => { p.cases.push({ id: 'D1', part: 'filled_form', runs: 1, sentence: SECRET }); return p; }, 'another number of filled_form cases'],
    ['skips an id', (p) => { p.cases[4].id = 'F17'; return p; }, 'a first_look id is missing'],
  ];
  it.each(wrong)('a pack that %s is refused, and the refusal holds nothing of it', (_title, change, why) => {
    const message = said(() => casesOf(change(wholeShape()), { sealed: true }));
    expect(message).toContain(why);
    expect(message).toContain('nothing was sent');
    expect(message).not.toContain(SECRET.slice(0, 12));
  });
  it('a read that does not say `stopAfter` is taken like one that does: the code asks nothing of it, and a read stops by its part', () => {
    const p = wholeShape();
    delete p.cases[6].stopAfter;
    expect([p.cases[6].part, Object.hasOwn(p.cases[6], 'stopAfter'), p.cases[7].stopAfter]).toEqual(['read', false, 'read']);
    expect(casesOf(p, { sealed: true })).toEqual(casesOf(wholeShape(), { sealed: true }));
  });
  it('a file that is no JSON is refused in this harness\'s own words: the reader\'s would quote it', () => {
    expect(said(() => JSON.parse('the words'))).toContain('the words'); // the control: the reader quotes what it could not read
    for (const text of [`{ ${SECRET}`, SECRET, 'the words']) {
      const p = pinned(text);
      expect(said(() => openPack({ file: p.file, mode: 'real', repoRoot: REPO_ROOT, expect: p.expect }))).toBe('directions exam: the pack was refused: it cannot be read as JSON; nothing was sent');
    }
  });
});

describe('the order', () => {
  it('run 1 of every case, in the pack\'s order, before run 2 of any; a case with one run is sat once', () => {
    const order = sittingsOf(casesOf(wholeShape(), { sealed: true })).map(({ kase, run }) => [kase.id, run]);
    expect(order.slice(0, 15).every(([, run]) => run === 1)).toBe(true);
    expect(order.slice(15).every(([, run]) => run === 2)).toBe(true);
    expect(order.slice(0, 15).map(([id]) => id)).toEqual(wholeShape().cases.map((c) => c.id));
    expect(order.slice(15).map(([id]) => id)).toEqual(wholeShape().cases.map((c) => c.id));
    expect(new Set(order.map(String)).size).toBe(30);
    // no part of the sealed pack has one run now: a filled form, of the made-up pack, does
    expect(sittingsOf(casesOf(madeUp(), { sealed: false })).map(({ kase, run }) => [kase.id, run])).toEqual([['S1', 1], ['D1', 1], ['S1', 2]]);
  });
});

describe('the scrub', () => {
  const scrub = sentenceScrubberOf([{ sentence: 'I like (made-up) machines $& that dig.' }, { sentence: 'What of it?' }]);
  it('takes a sentence out whole, in any case and spacing, and where a line holds only its start', () => {
    expect(scrub('Said: "I like (made-up) machines $& that dig." and on')).toBe('Said: "[a sentence of the pack]" and on');
    expect(scrub('i  LIKE (made-up)\nmachines $& that dig.')).toBe('[a sentence of the pack]');
    expect(scrub('the main sellers: I like (made-up) machines $& that d\nnext line')).toBe('the main sellers: [a sentence of the pack, cut]\nnext line');
    expect(scrub('What of it? Yes.')).toBe('[a sentence of the pack] Yes.');
  });
  it('leaves every other text as it is', () => {
    const page = '| F1-r1 | direction | 3 | $0.0329 |';
    expect(scrub(page)).toBe(page);
  });
});
