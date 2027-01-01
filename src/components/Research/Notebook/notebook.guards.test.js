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

const STYLE = '(?:color|background(?:Color|Image)?|(?:border|outline)\\w*|boxShadow|textShadow|fill|stroke|stopColor|caretColor|accentColor)';
const NAMED = '(?<![\\w.-])(?:dark|light|medium|pale|deep|hot|dim)?(?:white|black|red|green|blue|yellow|orange|purple|violet|gold|teal|cyan|magenta|pink|gr[ae]y|silver|navy|maroon|olive|lime|aqua|fuchsia|indigo|crimson|tomato|coral|salmon|brown|beige|ivory|khaki|orchid|plum|tan|turquoise)(?![\\w-])';
const RULES = {
  hex: /#[0-9a-fA-F]{3,8}\b/,
  function: /\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(/,
  // In a style, or as a whole text by itself wherever that stands; a token's own name is not one.
  named: new RegExp(`\\b${STYLE}\\s*[:=]\\s*[^,;\\n]*['"\`][^'"\`\\n]*${NAMED}|(?<!cssVar\\()(['"\`])${NAMED}\\1`),
  'a transition that is not a motion token': /\btransition(?:=\{|\s*:)(?!\s*motionToken\()/,
};
/** What a file hands to Framer to move: the whole of each such prop, whatever stands in it. */
function moved(source) {
  return [...source.matchAll(/\b(?:initial|animate|exit|variants|while[A-Z]\w*)=\{/g)].map(({ index, 0: opens }) => {
    let [at, deep] = [index + opens.length, 1];
    while (deep && at < source.length) { deep += { '{': 1, '}': -1 }[source[at]] ?? 0; at += 1; }
    return source.slice(index + opens.length, at - 1).trim();
  });
}
/** Framer cannot move to a token's var(): a color there has to come through readToken. A bare name hides what it holds. */
const notMoved = (value) => /\b(?:NB|ST|SHELF_LOOK|PAPER|ink|tone)\b|\b(?:cssVar|tint|mix)\(|var\(--/.test(value) || (/^[\w$.]+$/.test(value) && value !== 'false');
const broken = (source) => [...Object.keys(RULES).filter((name) => RULES[name].test(source)), ...(moved(source).some(notMoved) ? ['a token in motion'] : [])];

const NAMES = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*|\bnew URL\(\s*)(['"`])([^'"`\n]+)\1/g;
/** What a file names of this folder, from where that file stands: by a relative path, by the app's `@/`, or from the root. */
function reaches(file, source) {
  return [...source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(NAMES)].map(([, , name]) => name).filter((name) => {
    const at = name.startsWith('.') ? path.resolve(path.dirname(file), name) : name.startsWith('@/') ? path.join(ROOT, 'src', name.slice(2)) : name.startsWith('/') ? path.join(ROOT, name) : '';
    return `${at}/`.startsWith(`${HERE}/`);
  });
}

describe('the folder', () => {
  it('has no color and no motion of its own', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(10);
    expect(SOURCES.flatMap((file) => moved(readFileSync(file, 'utf8'))).length).toBeGreaterThanOrEqual(8);
    const found = SOURCES.flatMap((file) => broken(readFileSync(file, 'utf8')).map((name) => `${path.relative(HERE, file)}: ${name}`));
    expect(found, 'REMEDY: a color comes from notebookTheme.js (--ft-* tokens and mixes of them), a transition from motionToken(), and a color that Framer moves from readToken().').toEqual([]);
  });
  it.each([
    ['hex', "color: '#0a0e14'"], ['hex', "border: '1px solid #fff'"], ['hex', 'background: `linear-gradient(90deg, #0d0e12 0, transparent 26px)`'],
    ['function', "background: 'rgba(0,0,0,.2)'"], ['function', "fill: 'oklch(0.5 0.1 20)'"],
    ['named', "color: 'white'"], ['named', "background: on ? 'black' : NB.bg"], ['named', "border: '1px solid darkred'"], ['named', '<path stroke="gold" />'], ['named', "<path fill={on ? 'red' : 'none'} />"],
    ['named', "up: 'green',"], ['named', '<Dot ink="red" />'],
    ['a transition that is not a motion token', '<motion.i transition={{ duration: 1 }} />'], ['a transition that is not a motion token', '<motion.i transition={SPRING} />'], ['a transition that is not a motion token', "style={{ transition: 'opacity .2s' }}"],
    ['a transition that is not a motion token', '<motion.i animate={{ scale: 1, transition: { duration: 1 } }} />'],
    ['a token in motion', "<motion.i animate={{ color: 'var(--ft-gold)' }} />"], ['a token in motion', '<motion.i initial={on ? false : { background: NB.gold }} />'], ['a token in motion', '<motion.i animate={{ x: 1, style: { color: tint(NB.ink, 9) } }} />'],
    ['a token in motion', '<motion.i animate={look} />'], ['a token in motion', '<motion.i whileTap={{ borderColor: ink }} />'],
  ])('that row finds %s: %s', (name, line) => expect(broken(line)).toEqual([name]));
  it.each(["color: NB.gold", "border: `1px solid ${NB.line}`", "fill={filled ? 'currentColor' : 'none'}", "background: 'transparent'", "fill: `url(#nb-${id})`", "violet: mix(ST.purple, 58, cssVar('white'))", "gold: ST.gold, tone: 'up'", "<motion.i animate={{ scale: 1, transition: motionToken('fade', { reducedMotion }) }} />", '<motion.i initial={on ? false : { scale: 0.2 }} animate={{ scale: 1 }} transition={motionToken(\'fade\', { reducedMotion })} />'])(
    'and lets this one be: %s', (line) => expect(broken(line)).toEqual([]),
  );
  it('is imported by nothing yet', () => {
    const outside = ['src', 'api'].flatMap((dir) => filesUnder(path.join(ROOT, dir))).filter((file) => !file.startsWith(HERE + path.sep));
    expect(outside.length).toBeGreaterThan(1000);
    const found = outside.flatMap((file) => reaches(file, readFileSync(file, 'utf8')).map((name) => `${path.relative(ROOT, file)}: ${name}`));
    expect(found, 'REMEDY: if this is the step that puts the Notebook on the stock’s page, behind its switch, take this row out. If it is not, take the import out.').toEqual([]);
  });
  it.each([
    ['src/components/Research/AssetResearchModal.jsx', "import NotebookView from './Notebook/NotebookView.jsx';"],
    ['src/components/Research/Sheet/Tabs.jsx', "const View = lazy(() => import(/* the third view */ '../Notebook/NotebookView'));"],
    ['src/components/Ideas/Row.jsx', "import { countOf } from '../Research/Notebook/notebookModel.js';"],
    ['src/App.jsx', "export { default } from '@/components/Research/Notebook/NotebookView';"],
    ['api/stocks/notes.js', "const { countOf } = await import('../../src/components/Research/Notebook/notebookModel.js');"],
  ])('that row finds one in %s', (file, line) => expect(reaches(path.join(ROOT, file), line)).toHaveLength(1));
  it('and no other folder that is called a notebook', () => {
    expect(reaches(path.join(ROOT, 'src/components/Research/a.jsx'), "import a from './NotebookLab/a.js'; import b from '../Notebook/b.js'; import c from 'notebook';")).toEqual([]);
  });
  it('its words, its model and its geometry load without a browser', () => {
    const urls = ['notebookCopy.js', 'notebookModel.js', 'notebookGeometry.js'].map((file) => pathToFileURL(path.join(HERE, file)).href);
    const said = execFileSync(process.execPath, ['--input-type=module', '-e', `for (const url of ${JSON.stringify(urls)}) console.log(Object.keys(await import(url)).length > 0)`], { encoding: 'utf8' });
    expect(said.trim().split('\n')).toEqual(['true', 'true', 'true']);
  });
});

/** Every text in a value, and what a line made by a function says for a few numbers and names. */
const MADE_WITH = { title: ['Apple'], counts: [2, 3, 'Mar 20'], foundToday: [1], firstLook: ['Mar 20'], noNotes: ['Mar 20'], countsBy: [2, 'Mar 20'], picture: ['Apple', 'Mar 20', 2], keyPlans: ['The thick line is your plan.'], keyOwned: ['The thick lines are your plans.'], keyNone: ['Apple'], planCame: ['Mar 23', '+7.6%'], told: ['Mar 20', 'It held its 50-day average'], shelfCount: ['Its habits', 3, 1], more: [4], planned: [1], reviewed: [3], on: ['Found in the chart', 'Mar 20'], place: [1, 3], back: ['Apple'], isItALot: ['7 of 11'], ofTotal: [654, 1495], visit: ['held', 3.1], lastVisits: [16, 30], outOf: [7, 11], bought: ['$251.49'], sold: ['$270.71'], started: ['$251.49'], ended: ['$270.71'], later: ['$312.51', 'May 28'], ownTitle: ['Apple'], ownAsk: ['Apple'] };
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
    const counted = all.flatMap((note) => [note, ...(note.more ?? []).map((part) => ({ line: part.line, proof: part }))]).filter((one) => one.line && ['visits', 'moves'].includes(one.proof?.kind));
    expect(counted).toHaveLength(14);
    for (const { line, proof } of counted) {
      const { n, of } = countOf(proof);
      expect(line.replace('200-day', '').match(/\d+/g).map(Number), line).toEqual([n, of]);
    }
  });
  it('what the story of “the same way” says of this year is its last column', () => {
    const now = APPLE.notes.find((note) => note.id === 'microsoft');
    expect(now.story.at(-1).text).toContain(`${now.proof.years.at(-1).value} of 100 this year`);
    expect(now.story[0].text).toContain(now.earlier[0].foot.text.replace(/\.$/, ''));
  });
  it('a habit never stands alone: each one is set beside any day at all, or beside a coin flip', () => {
    for (const note of all.filter((one) => one.shelf === 'habits')) {
      const beside = [note.how, ...(note.more ?? []).flatMap((part) => (part.kind === 'compared' ? part.rows.map((row) => row.name) : [part.how]))].join(' ');
      expect(beside, `${note.id}: ${note.line}`).toMatch(/any day at all|coin flip/);
    }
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
  it('no version of a habit knows a day that had not come when it was written', () => {
    // How many market days each thing took to be known: a move after a report one, a month later twenty, and a visit until it was settled.
    const took = (proof) => (proof.kind === 'visits' ? proof.visits.map((visit) => [visit.day, visit.path.length - 7]) : (proof.moves ?? []).map((move) => [move.day, proof.title === 'A month later' ? 20 : 1]));
    let asked = 0;
    for (const note of APPLE.notes) {
      const words = [...(note.earlier ?? []), { until: null }].map((then) => ({ ...note, ...then }));
      words.forEach((one, i) => {
        const from = i ? words[i - 1].until : note.day;
        for (const proof of [one.proof, ...(one.more ?? [])].filter(Boolean)) for (const [day, after] of took(proof).filter(([when]) => when >= dates[0])) {
          asked += 1;
          expect(dates[placeOf(dates, day) + after] <= from, `${note.id} from ${from}: ${day} and ${after} days`).toBe(true);
        }
      });
    }
    expect(asked).toBeGreaterThan(20);
  });
  it('nor does what is set beside it: “any day at all” counts as many more days as have passed since its last words', () => {
    const { earlier, ...now } = APPLE.notes.find((note) => note.id === 'average');
    const words = [...earlier, now];
    const anyDay = words.map(({ more }) => more.find((part) => part.kind === 'compared').rows.find((row) => /any day at all/.test(row.name)).of);
    const from = words.map((_, i) => placeOf(dates, i ? words[i - 1].until : now.day));
    expect(anyDay.map((of) => of - anyDay[0])).toEqual(from.map((place) => place - from[0]));
    expect(words.length).toBeGreaterThan(2);
  });
  it('is whole: every day in order, and none after the day it stands for', () => {
    expect(dates).toHaveLength(closes.length);
    expect(dates).toEqual([...new Set(dates)].sort());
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
