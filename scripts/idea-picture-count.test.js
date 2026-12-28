// scripts/idea-picture-count.test.js
//
// Which of the idea pictures the stored plans call (scripts/idea-picture-count.mjs), run with a made-up store only: the
// script itself is NEVER executed here, and no database is opened. The founder runs it by hand, after the plan thread has
// read it. What these rows hold: the count, by the screen's own rule; that it prints counts, the list's words and the
// pictures' names, and never a player, a plan, a stock or a word anyone wrote; that it asks for no player's id; that it
// writes nothing; that nothing in it runs on import; and that plain Node can load what it imports.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BY_ITS_ID, EXIT, countOf, linesOf, runPictureCount } from './idea-picture-count.mjs';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { IDEA_PICTURES } from '../src/data/ideaPictures.js';

const NOW = '2026-12-28T20:00:00.000Z';
const PLAYER = 'PLANTED-PLAYER-4477';
const [FORMS, PLANS] = ['sharedResearchSessions', 'ideaPlans'];

/** A finished form as it is stored: its owner, what it holds beside the row, and the row itself. */
const formOf = (row) => ({
  userId: PLAYER, status: 'finished', form: { input: { text: 'PLANTED-FORM-TEXT copper' } },
  planRow: {
    schema: 'plan-row/v1', lead: 'research', day: '2026-12-21', at: '2026-12-21T18:00:00.000Z', symbol: 'PLNT', name: 'Planted Company Inc', idea: null, direction: null,
    cameFrom: { kind: 'company', offerId: null }, sells: null, evidence: null, span: { group: 'none' }, test: { line: 'PLANTED-TEST-LINE', check: null, percent: null }, answerBy: null, nextCheck: null,
    risk: { report: null }, liquidityTier: null, archetype: null, ...row,
  },
});
const FORMS_STORED = {
  'PLANTED-PLAN-1': formOf({ cameFrom: { kind: 'offered', offerId: 'nuclear-power' }, direction: 'More nuclear power gets built.', idea: 'PLANTED-IDEA sells copper wire to data center builders and data centers.' }),
  'PLANTED-PLAN-2': formOf({ cameFrom: { kind: 'thought', offerId: null }, direction: 'PLANTED-DIRECTION data centers near PLANTED-TOWN run short of copper' }),
  // a word with two meanings, which is what this count is for
  'PLANTED-PLAN-3': formOf({ cameFrom: { kind: 'area', offerId: null }, direction: 'Fishing from the river bank, and from the other bank' }),
  'PLANTED-PLAN-4': formOf({ idea: 'PLANTED-QUESTION will the backlog keep growing?' }),
  // an id the pictures do not have calls nothing, and is not printed
  'PLANTED-PLAN-5': formOf({ cameFrom: { kind: 'offered', offerId: 'PLANTED-OFFER-ID' }, direction: 'Copper' }),
  'PLANTED-PLAN-6': formOf({ symbol: null, direction: 'Uranium' }),
  'PLANTED-NO-ROW': { userId: PLAYER, status: 'open', form: {} },
};
const FOLLOWED = Object.fromEntries(['PLANTED-PLAN-1', 'PLANTED-PLAN-3', 'PLANTED-OLD-PLAN'].map((id) => [id, { userId: PLAYER, planId: id, choice: { symbol: 'PLNT' } }]));

/** A made-up store: what it is asked, in order, and only the fields asked for in its answers. */
function storeOf({ forms = FORMS_STORED, plans = FOLLOWED, fails = null } = {}) {
  const asked = [];
  const at = (doc, field) => field.split('.').reduce((o, k) => o?.[k], doc);
  const collection = (name) => {
    const query = { name, where: [], select: null };
    asked.push(query);
    const api = {
      where: (...clause) => { query.where.push(clause); return api; },
      select: (...fields) => { query.select = fields; return api; },
      get: async () => {
        if (fails === name) throw new Error(`PLANTED failure of ${name} for ${PLAYER}`);
        const held = Object.entries({ [FORMS]: forms, [PLANS]: plans }[name]).filter(([, doc]) => query.where.every(([field, op, value]) => op === '==' && at(doc, field) === value));
        return { docs: held.map(([id, doc]) => ({ id, data: () => Object.fromEntries((query.select ?? Object.keys(doc)).map((field) => [field, doc[field]])) })) };
      },
    };
    return api;
  };
  return { db: { collection }, asked };
}
async function go({ argv = [], store = storeOf(), ...extra } = {}) {
  const printed = [];
  const deps = { loadEnv: vi.fn(async () => {}), getDb: vi.fn(async () => store.db), print: (line) => printed.push(line), now: () => new Date(NOW), ...extra };
  return { code: await runPictureCount({ argv, ...deps }), printed, asked: store.asked, deps };
}

describe('which pictures the stored plans call, counted', () => {
  it('how many plans, how many pictures each calls, and each picture with the words that called it, the most called first', async () => {
    const { code, printed } = await go();
    expect(code).toBe(EXIT.OK);
    expect(printed).toEqual([
      'Plans with stored words: 5, of which 2 were followed. Rows that cannot be read: 1.',
      'Followed plans from before the words were stored (the company stands alone): 1.',
      'Plans that call no picture (the company stands alone): 1. One picture: 2. Two or more: 2.',
      '',
      'picture                          plans     first  followed  called by (in how many plans)',
      'copper-gold-and-steel                3         1         1  copper 3',
      'data-centers-and-cell-towers         2         1         1  data centers 2, data center 1',
      'banking-and-lending                  1         1         1  bank 1',
      'building-crews                       1         0         1  builders 1',
      'nuclear-power                        1         1         1  a ready-made direction 1, nuclear power 1',
    ]);
  });
  it('with nothing stored it says zero and draws no table', async () => {
    const { code, printed } = await go({ store: storeOf({ forms: {}, plans: {} }) });
    expect(code).toBe(EXIT.OK);
    expect(printed).toEqual([
      'Plans with stored words: 0, of which 0 were followed. Rows that cannot be read: 0.',
      'Followed plans from before the words were stored (the company stands alone): 0.',
      'Plans that call no picture (the company stands alone): 0. One picture: 0. Two or more: 0.',
    ]);
  });
  it('a word counts once a plan, however often the plan says it; a direction\'s own picture that its words call too is one picture', () => {
    const rowOf = (row) => ({ row: { cameFrom: null, direction: null, idea: null, ...row }, followed: false });
    const count = countOf([rowOf({ direction: 'Copper, copper and more copper', idea: 'Copper' }), rowOf({ cameFrom: { offerId: 'nuclear-power' }, direction: 'Uranium' }), rowOf({})]);
    expect(count).toEqual({
      none: 1, one: 2, more: 0,
      pictures: [{ id: 'copper-gold-and-steel', plans: 1, first: 1, followed: 0, by: [['copper', 1]] }, { id: 'nuclear-power', plans: 1, first: 1, followed: 0, by: [[BY_ITS_ID, 1], ['uranium', 1]] }],
    });
    expect(linesOf(count).slice(3)).toEqual(['copper-gold-and-steel         1         1         0  copper 1', 'nuclear-power                 1         1         0  a ready-made direction 1, uranium 1']);
  });
});

describe('what it never prints, and what it never asks for', () => {
  it('no player, no plan, no stock, and no word a player or the research wrote', async () => {
    const { printed } = await go();
    const all = printed.join('\n');
    for (const never of ['PLANTED', 'PLNT', 'Planted', '4477', 'river', 'Homes', 'backlog', 'wire', 'short of', 'gets built', '2026', 'userId', 'Fishing']) expect(all, never).not.toContain(never);
    // every word it prints beside a picture is the list's own for that picture
    for (const line of printed.slice(5)) {
      const id = line.split(' ')[0];
      expect(Object.hasOwn(IDEA_PICTURES, id), id).toBe(true);
      const words = line.slice(line.lastIndexOf('  ') + 2).split(', ').map((said) => said.replace(/ \d+$/, ''));
      for (const word of words) expect([...IDEA_PICTURES[id].words, BY_ITS_ID], line).toContain(word);
    }
  });
  it('it asks two things: the stored rows alone, and the followed plans\' ids with no field at all; never whose they are', async () => {
    const { asked } = await go();
    expect(asked).toEqual([
      { name: FORMS, where: [['planRow.schema', '==', 'plan-row/v1']], select: ['planRow'] },
      { name: PLANS, where: [], select: [] },
    ]);
  });
  it.each([[FORMS], [PLANS]])('%s cannot be read: it says so, its own exit code, and nothing of the failure', async (fails) => {
    const { code, printed } = await go({ store: storeOf({ fails }) });
    expect(code).toBe(EXIT.FAILED);
    expect(printed).toEqual(['idea-picture-count: the stored plans could not be read']);
  });
  it('no database: it says so, its own exit code, and nothing of the reason', async () => {
    const { code, printed } = await go({ getDb: async () => { throw new Error('PLANTED settings'); } });
    expect([code, printed]).toEqual([EXIT.NO_DB, ['idea-picture-count: no database (the Firebase settings are not set)']]);
  });
  it.each([[['--all']], [['nuclear-power']], [['']]])('an argument %j is refused: nothing is loaded and nothing is asked', async (argv) => {
    const { code, printed, asked, deps } = await go({ argv });
    expect([code, printed, asked]).toEqual([EXIT.BAD_ARGS, ['idea-picture-count: it takes no argument'], []]);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
  });
});

describe('by its own text', () => {
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const FILE = 'scripts/idea-picture-count.mjs';
  const text = readFileSync(path.join(REPO, FILE), 'utf8');
  const code = stripComments(text, FILE);
  it('it takes the screen\'s own rule, the stores\' names, and the database only when it is run', () => {
    expect(importSpecifiersOf(text, FILE).sort()).toEqual([
      '../api/_utils/directionPlans/row.js', '../api/_utils/firebaseAdmin.js', '../api/_utils/ideaPlans/model.js', '../api/_utils/sharedResearch/session.js',
      '../src/components/CommandCenter/hub/monitorPictures.js', './loadLocalEnv.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url',
    ]);
    const guardAt = code.indexOf('if (isDirectRun(import.meta.url, process.argv[1])) {');
    expect(guardAt).toBeGreaterThan(0);
    for (const late of ['firebaseAdmin.js', 'loadLocalEnv.js', 'getFirebaseAdmin()']) expect(code.indexOf(late), late).toBeGreaterThan(guardAt);
  });
  // A write needs one stored document, a batch, a transaction or a list's own `add`: it names none of them.
  const WRITES = /\.doc\s*\(|\.ref\b|\.batch\s*\(|runTransaction|bulkWriter|collection\([^)]*\)\s*\.add\b|writeFile|appendFile|createWriteStream|node:fs|\bfetch\s*\(|process\.env|https?:/;
  it('it writes nothing, and reaches no vendor, no model and no key; and it names no player', () => {
    expect(code).not.toMatch(WRITES);
    expect(code.match(/\bdb\.\w+/g)).toEqual(['db.collection', 'db.collection']);
    expect(code).not.toMatch(/userId|\buid\b/i);
  });
  it('planted: the writes that row looks for are found', () => {
    for (const planted of ["db.collection('a').doc('b').set({})", 'await doc.ref.update({})', 'const b = db.batch();', "db.collection('a').add({})", 'db.runTransaction(async (tx) => {})', 'await fetch(url)', 'process.env.KEY']) expect(planted).toMatch(WRITES);
  });
  it('plain Node can load all of it: every file it reaches names the next one by its whole name', () => {
    const seen = new Set();
    const lost = [];
    const walk = (file) => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const next of importsOf(file)) {
        const to = path.posix.normalize(path.posix.join(path.posix.dirname(file), next));
        if (!/\.(?:m?js|json)$/.test(to) || !existsSync(path.join(REPO, to))) lost.push(`${file}: ${next}`);
        else if (!to.endsWith('.json')) walk(to);
      }
    };
    const importsOf = (file) => importSpecifiersOf(readFileSync(path.join(REPO, file), 'utf8'), file).filter((next) => next.startsWith('.'));
    walk(FILE);
    expect(lost).toEqual([]);
    expect([...seen]).toEqual(expect.arrayContaining(['src/components/CommandCenter/hub/monitorPictures.js', 'src/data/ideaPictures.js', 'api/_utils/directionPlans/lines.js']));
  });
  it('nothing in it runs on import', async () => {
    expect(code.match(/runPictureCount\s*\(/g)).toHaveLength(2);
    expect(code).toMatch(/if \(isDirectRun\(import\.meta\.url, process\.argv\[1\]\)\) \{\s*runPictureCount\(/);
    const said = vi.spyOn(process.stdout, 'write');
    const exitBefore = process.exitCode;
    try {
      vi.resetModules();
      const fresh = await import('./idea-picture-count.mjs');
      await new Promise((done) => setTimeout(done, 20));
      expect(typeof fresh.runPictureCount).toBe('function');
      expect(said.mock.calls.filter(([line]) => String(line).includes('idea-picture-count'))).toEqual([]);
      expect(process.exitCode).toBe(exitBefore);
    } finally {
      said.mockRestore();
    }
  });
});
