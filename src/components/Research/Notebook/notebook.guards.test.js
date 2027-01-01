// src/components/Research/Notebook/notebook.guards.test.js
//
// What holds for the notebook's folder as a whole.
//   - Colors come from the app's tokens and motion from src/theme/motion.js (BUILD_RULES §10, §11). The shared guards in src/theme scan lists of
//     files; this one scans every module here, so one that is added later is held to it too.
//   - Nothing imports the folder yet, so merging it changes nothing a player sees. THE STEP THAT PUTS THE NOTEBOOK ON THE STOCK'S PAGE TAKES
//     THAT ROW OUT.
//   - Every word a player reads keeps to the plain rules of notebookCopy.js, and the sample's words say what its own numbers say.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { APPLE, FIRST_LOOK, FIRST_NOTES } from './__fixtures__/appleNotebook.js';
import { NOTEBOOK_COPY, signed } from './notebookCopy.js';
import { SHELVES, countOf, placeOf } from './notebookModel.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const isCode = (file) => /\.(js|jsx|mjs|cjs|ts|tsx)$/.test(file);
const isTest = (file) => /\.test\.(js|jsx)$/.test(file);
const filesUnder = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && isCode(entry.name)).map((entry) => path.join(entry.parentPath, entry.name));
const SOURCES = filesUnder(HERE).filter((file) => !isTest(file));

const RULES = { hex: /['"`]#[0-9a-fA-F]{3,8}\b/g, rgb: /\b(rgb|hsl)a?\(/g, inlineTransition: /transition=\{\{/g, variableInMotion: /(animate|initial)=\{\{[^}]*var\(--/g };
const IMPORTS = /(?:from\s*|import\s*\(?\s*|require\(\s*)['"][^'"]*Research\/Notebook[/'"]/;

describe('the folder', () => {
  it('has no color and no motion of its own', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(10);
    const found = SOURCES.flatMap((file) => Object.entries(RULES).filter(([, rule]) => readFileSync(file, 'utf8').match(rule)).map(([name]) => `${path.relative(HERE, file)}: ${name}`));
    expect(found).toEqual([]);
  });
  it('each of those rules bites', () => {
    const planted = { hex: "color: '#0a0e14'", rgb: "background: 'rgba(0,0,0,.2)'", inlineTransition: '<motion.i transition={{ duration: 1 }} />', variableInMotion: "animate={{ color: 'var(--ft-gold)' }}" };
    for (const [name, line] of Object.entries(planted)) expect(line.match(RULES[name]), name).toHaveLength(1);
  });
  it('is imported by nothing yet', () => {
    const outside = ['src', 'api'].flatMap((dir) => filesUnder(path.join(ROOT, dir))).filter((file) => !file.startsWith(HERE + path.sep));
    expect(outside.length).toBeGreaterThan(1000);
    expect(outside.filter((file) => IMPORTS.test(readFileSync(file, 'utf8'))).map((file) => path.relative(ROOT, file))).toEqual([]);
    for (const line of ["import NotebookView from '../Research/Notebook/NotebookView.jsx';", "lazy(() => import('./components/Research/Notebook/NotebookView'))", "from '@/components/Research/Notebook'"]) expect(IMPORTS.test(line), line).toBe(true);
  });
  it('its words, its model and its geometry load without a browser', () => {
    const urls = ['notebookCopy.js', 'notebookModel.js', 'notebookGeometry.js'].map((file) => pathToFileURL(path.join(HERE, file)).href);
    const said = execFileSync(process.execPath, ['--input-type=module', '-e', `for (const url of ${JSON.stringify(urls)}) console.log(Object.keys(await import(url)).length > 0)`], { encoding: 'utf8' });
    expect(said.trim().split('\n')).toEqual(['true', 'true', 'true']);
  });
});

/** Every text in a value, and what a line made by a function says for a few numbers and names. */
const MADE_WITH = { title: ['Apple'], counts: [2, 3, 'Mar 20'], foundToday: [1], firstLook: ['Mar 20'], noNotes: ['Mar 20'], countsBy: [2, 'Mar 20'], picture: ['Apple', 'Mar 20', 2], keyNone: ['Apple'], shelfCount: ['Its habits', 3, 1], more: [4], reviewed: [3], on: ['Found in the chart', 'Mar 20'], place: [1, 3], back: ['Apple'], isItALot: ['7 of 11'], ofTotal: [654, 1495], visit: ['held', 3.1], lastVisits: [16, 30], outOf: [7, 11], bought: ['$251.49'], sold: ['$270.71'], later: ['$312.51', 'May 28'], ownTitle: ['Apple'], ownAsk: ['Apple'], ownAfter: ['Apple'] };
const textsOf = (value, name = '') => {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return [value(...MADE_WITH[name])];
  if (Array.isArray(value)) return value.flatMap((one) => textsOf(one));
  return value && typeof value === 'object' ? Object.entries(value).flatMap(([key, one]) => textsOf(one, key)) : [];
};
const SAMPLE = [APPLE, FIRST_LOOK, { notes: Object.values(FIRST_NOTES) }].flatMap(({ notes, unknown }) => textsOf([notes, unknown ?? null]));

describe('the words', () => {
  it('are plain: no promise, no advice, no dash inside a sentence, no typewriter quotes', () => {
    const lines = [...textsOf(NOTEBOOK_COPY), ...SAMPLE];
    expect(lines.length).toBeGreaterThan(200);
    for (const line of lines) {
      expect(line).not.toMatch(/\b(should|will|must|grow|grows|guarantee\w*|always|never)\b/i);
      expect(line).not.toMatch(/[—–'"]/);
      expect(line).not.toMatch(/\s{2}|undefined|NaN|null/);
    }
  });
  it('a number keeps the sign it has as printed', () => {
    expect([7.64, -2.3, 0, 0.04, -0.04].map((pct) => signed(pct))).toEqual(['+7.6%', '−2.3%', '0.0%', '0.0%', '0.0%']);
    expect([15.1, -0.4].map((pct) => signed(pct, 0))).toEqual(['+15%', '0%']);
  });
});

describe('the sample', () => {
  /** A note as it reads today and as it read before. */
  const versions = (note) => [note, ...(note.earlier ?? []).map((then) => ({ ...note, ...then }))];
  const all = [...APPLE.notes, ...Object.values(FIRST_NOTES)].flatMap(versions);
  const { dates, closes } = APPLE.prices;
  const close = (day) => closes[placeOf(dates, day)];
  const planOf = (id) => APPLE.plans.find((plan) => plan.id === id);

  it('a habit’s own line says what its picture counts, in every version of it', () => {
    const counted = all.flatMap((note) => [note, ...(note.more ?? []).map((part) => ({ line: part.line, proof: part }))]).filter((one) => one.line && countOf(one.proof));
    expect(counted).toHaveLength(9);
    for (const { line, proof } of counted) {
      const { n, of } = countOf(proof);
      expect(line.replace('200-day', '').match(/\d+/g).map(Number), line).toEqual([n, of]);
    }
  });
  it('“the same way” beside it is its last column', () => {
    const [now, first, between] = versions(APPLE.notes.find((note) => note.id === 'microsoft'));
    for (const note of [now, between]) expect(note.tally).toBe(`${note.proof.years.at(-1).value} of 100`);
    expect(first.foot.text).toContain(first.tally);
  });
  it('its plans came in and left at the price of those days', () => {
    for (const plan of APPLE.plans) {
      expect([plan.entry, plan.exit]).toEqual([close(plan.from), close(plan.to)]);
      expect(signed(plan.movePct)).toBe(signed(100 * (plan.exit / plan.entry - 1)));
    }
    for (const note of APPLE.notes.filter((one) => one.proof?.kind === 'plan')) {
      const plan = planOf(note.proof.planId);
      const prices = textsOf([note.story, note.foot]).join(' ').match(/\$\d+\.\d\d/g) ?? [];
      for (const price of prices) expect([`$${plan.entry.toFixed(2)}`, `$${plan.exit.toFixed(2)}`]).toContain(price);
    }
  });
  it('what its plays say about the price is what the price did', () => {
    const moved = (from, to) => Math.round(100 * (close(to) / close(from) - 1));
    expect(moved('2026-04-28', '2026-05-28')).toBe(15);
    expect(moved('2026-04-30', '2026-06-02')).toBe(16);
    expect(moved('2026-06-02', '2026-06-09')).toBe(-8);
    expect([moved('2026-07-09', '2026-07-30'), moved('2026-07-09', '2026-07-31')]).toEqual([5, -2]);
    // Its price against the average of its last 200 closes.
    const last = closes.slice(-200);
    expect(Math.round(100 * (closes.at(-1) / (last.reduce((sum, one) => sum + one, 0) / 200) - 1))).toBe(8);
  });
  it('is whole: every day in order, and none after the day it stands for', () => {
    expect(dates).toHaveLength(closes.length);
    for (const note of APPLE.notes) {
      expect(SHELVES).toContain(note.shelf);
      const told = note.story.map((line) => line.day).filter(Boolean);
      expect(told).toEqual([...told].sort());
      expect(told[0] >= APPLE.since && told.at(-1) <= APPLE.today, note.id).toBe(true);
      const changed = (note.earlier ?? []).map((then) => then.until);
      expect(changed).toEqual([...changed].sort());
      for (const until of changed) expect(until > note.day && told.some((day) => day === until || placeOf(dates, day) + 1 === placeOf(dates, until)), `${note.id} ${until}`).toBe(true);
    }
  });
});
