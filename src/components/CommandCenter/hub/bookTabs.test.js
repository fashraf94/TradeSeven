// src/components/CommandCenter/hub/bookTabs.test.js
//
// The portfolio hub's slice 3 — the book layout's tabs, pure (hub/bookTabs.js; spec 20261126 §2, §4 slice 3; Amendment A PH-25,
// PH-28): their order and ids, where the layout opens from today's selection, a desk row's tab, and the parts' layout from the hub's
// composition and width.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Parser } from 'acorn';
import acornJsx from 'acorn-jsx';
import { describe, expect, it } from 'vitest';
import { BOOK_DESK_IDS, BOOK_SCOUTING_SHEET, BOOK_PARTS_P320_BELOW, BOOK_SHEETS, BOOK_TAB_ORDER, BOOK_TABS, WORTH_EXPLORING_LIMIT, bookConsideredDesks, bookDeskOf, bookFinishedOf, bookLoadoutShown, bookPartsLayoutOf, bookPortfolioGroups, bookSheetOverLoadout, bookTabForDesk, bookTabOf } from './bookTabs';
import * as BAND_MODEL from './bandModel';
import { finishedKeyOf } from '../../PracticeField/ideaBookCopy';
import { buildBookView } from '../../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { HUB_AREAS, HUB_COMPOSITIONS, PHONE_TABS } from './composition';
import { HUB_SHEETS } from './useHubSheets';
import { layoutOfWidth } from '../../PracticeField/ideaBookCopy';

describe('the four tabs', () => {
  it('Overview · Ideas · Setups · Partnership, in the design\'s order and ids; Loadout is not a tab (PH-17)', () => {
    expect(BOOK_TAB_ORDER).toEqual(['overview', 'ideas', 'setups', 'partnership']);
    expect(Object.values(BOOK_TABS).sort()).toEqual([...BOOK_TAB_ORDER].sort());
    expect(BOOK_TAB_ORDER).not.toContain(PHONE_TABS.LOADOUT);
    expect(Object.isFrozen(BOOK_TABS) && Object.isFrozen(BOOK_TAB_ORDER)).toBe(true);
  });
});

describe('where the book layout opens: today\'s selection when the decision arrives (PH-9)', () => {
  it.each([
    ['the phone\'s Overview', PHONE_TABS.OVERVIEW, 'overview'],
    ['the phone\'s Research', PHONE_TABS.RESEARCH, 'ideas'],
    ['the phone\'s Partnership', PHONE_TABS.PARTNERSHIP, 'partnership'],
    ['the phone\'s Loadout (no tab here)', PHONE_TABS.LOADOUT, 'overview'],
    ['the wide Partnership area', HUB_AREAS.PARTNERSHIP, 'partnership'],
    ['the wide Shared Research area', HUB_AREAS.RESEARCH, 'ideas'],
    ['the wide Equipped Archetype area (the wide default)', HUB_AREAS.ARCHETYPE, 'overview'],
    ['nothing', undefined, 'overview'],
    ['a value of no kind', 'ideas-ish', 'overview'],
  ])('%s → %s', (_, selection, expected) => {
    expect(bookTabOf(selection)).toBe(expected);
  });
});

describe('a desk row\'s tab', () => {
  it('the archetype\'s desk opens Setups; the agent\'s opens Ideas; an unknown desk opens Ideas', () => {
    expect(bookTabForDesk('archetype')).toBe(BOOK_TABS.SETUPS);
    expect(bookTabForDesk('shadow')).toBe(BOOK_TABS.IDEAS);
    expect(bookTabForDesk(undefined)).toBe(BOOK_TABS.IDEAS);
  });
});

describe('the parts\' layout from the hub\'s composition and width (PH-28)', () => {
  it.each([
    [HUB_COMPOSITIONS.PHONE, 320, 'p320'],
    [HUB_COMPOSITIONS.PHONE, 359, 'p320'],
    [HUB_COMPOSITIONS.PHONE, 360, 'p390'],
    [HUB_COMPOSITIONS.PHONE, 390, 'p390'],
    [HUB_COMPOSITIONS.PHONE, null, 'p390'],
    [HUB_COMPOSITIONS.PHONE, 0, 'p390'],
    [HUB_COMPOSITIONS.DESKTOP, 1216, 'desk'],
    [HUB_COMPOSITIONS.DESKTOP, null, 'desk'],
    [HUB_COMPOSITIONS.TABLET, 834, 'p390'],
    [HUB_COMPOSITIONS.STACKED, 614, 'p390'],
    [HUB_COMPOSITIONS.STACKED, 320, 'p390'],
  ])('%s at %s → %s', (composition, width, expected) => {
    expect(bookPartsLayoutOf(composition, width)).toBe(expected);
  });

  it('the phone\'s 320 edge is the parts\' own (ideaBookCopy.js layoutOfWidth), so the two cannot drift apart', () => {
    expect(layoutOfWidth(BOOK_PARTS_P320_BELOW - 1)).toBe('p320');
    expect(layoutOfWidth(BOOK_PARTS_P320_BELOW)).toBe('p390');
  });
});

describe('the book layout\'s sheet keys', () => {
  it('the loadout\'s, the phone armory\'s and slice 4\'s three are their own, beside the hub\'s sheet table, and collide with none of it (review S3W-2)', () => {
    expect(BOOK_SHEETS).toEqual({ LOADOUT: 'loadout', ARMORY: 'bookArmory', RESULT: 'bookResult', AGENT: 'bookAgent', ARCHETYPE: 'bookArchetype' });
    for (const key of Object.values(BOOK_SHEETS)) expect(Object.values(HUB_SHEETS)).not.toContain(key);
    expect(new Set(Object.values(BOOK_SHEETS)).size).toBe(Object.values(BOOK_SHEETS).length);
    expect(BOOK_SHEETS.ARMORY).not.toBe(HUB_SHEETS.ARCHETYPE);
    expect(BOOK_SHEETS.ARCHETYPE).not.toBe(HUB_SHEETS.ARCHETYPE);
  });
});

// The portfolio hub's slice 4 (spec §4 slice 4; Amendment D PH-51, PH-52): the book layout's pure helpers, over the server's own views.
describe('slice 4: the desks, the portfolio\'s groups, the finished ideas and the Loadout sheet\'s return', () => {
  const view = (scene) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene))));
  it('the desk ids, and a desk is found by its id; the considered desks are those with drafts, in the view\'s order', () => {
    expect(BOOK_DESK_IDS).toEqual({ agent: 'shadow', archetype: 'archetype' });
    expect(Object.isFrozen(BOOK_DESK_IDS)).toBe(true);
    const v = view('settledToday');
    expect(bookDeskOf(v, 'shadow').deskName).toBe('Atlas’s desk');
    expect(bookDeskOf(v, 'archetype').deskName).toBe('Trend Follower’s desk');
    expect(bookDeskOf(v, 'nobody')).toBeNull();
    expect(bookDeskOf(null, 'shadow')).toBeNull();
    expect(bookConsideredDesks(v).map((d) => d.desk)).toEqual(v.desks.filter((d) => d.passed?.drafts?.length).map((d) => d.desk));
    expect(bookConsideredDesks(view('desksAdmit')).map((d) => d.desk)).toEqual(['archetype']);
    expect(bookConsideredDesks(view('history'))).toEqual([]);
  });

  it('the portfolio\'s groups are the slots holding or entering an idea, in the view\'s order: never an open slot, never one settled today', () => {
    const v = view('desksAdmit');
    expect(bookPortfolioGroups(v).map((g) => `${g.slot}:${g.state}`)).toEqual(['short:entering', 'medium:holding']);
    expect(bookPortfolioGroups(view('newBook')).map((g) => g.state)).toEqual(['entering']);
    expect(bookPortfolioGroups(null)).toEqual([]);
    // The round before the flip (Amendment F PH-73; the Fable cumulative review's CF-6): an idea that settled today is listed under
    // "Finished ideas" alone. The scene holds one, so this cannot pass vacuously.
    const s = view('settledToday');
    expect(s.groups.filter((g) => g.state === 'settled_today').length).toBeGreaterThan(0);
    expect(bookPortfolioGroups(s).map((g) => g.state)).not.toContain('settled_today');
    expect(bookPortfolioGroups(s).map((g) => g.slot)).toEqual(s.groups.filter((g) => ['entering', 'holding', 'selling'].includes(g.state)).map((g) => g.slot));
  });

  it('a finished idea is found by the Idea book\'s own key, or not at all', () => {
    const v = view('history');
    for (const f of v.history.items) expect(bookFinishedOf(v, finishedKeyOf(f), finishedKeyOf)).toBe(f);
    expect(bookFinishedOf(v, 'short|NOPE|1 Jan', finishedKeyOf)).toBeNull();
    expect(bookFinishedOf(v, null, finishedKeyOf)).toBeNull();
    expect(bookFinishedOf(null, 'x', finishedKeyOf)).toBeNull();
  });

  it('PH-52: a sheet opens over the Loadout sheet only from a control inside an open sheet, while the Loadout is the open one; the Loadout is drawn while it is open or is the one to go back to', () => {
    // Whether the control sits inside an open sheet's overlay (hub/useHubSheets.js reads it from the control's own closest()).
    const inside = true;
    const outside = false;
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, inside)).toBe(true);
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, inside, HUB_SHEETS.RECORD)).toBe(true);
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, inside, BOOK_SHEETS.ARMORY)).toBe(true);
    // Review S4W-1: the Scouting Board takes the Loadout's place, as in slice 3 (its own Deploy needs to be the hub's one overlay).
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, inside, HUB_SHEETS.SCOUTING)).toBe(false);
    expect(BOOK_SCOUTING_SHEET).toBe(HUB_SHEETS.SCOUTING);
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, outside)).toBe(false);
    expect(bookSheetOverLoadout(BOOK_SHEETS.AGENT, inside)).toBe(false);
    expect(bookSheetOverLoadout(null, inside)).toBe(false);
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, null)).toBe(false);
    expect(bookSheetOverLoadout(BOOK_SHEETS.LOADOUT, 'yes')).toBe(false);
    expect(bookLoadoutShown({ sheet: BOOK_SHEETS.LOADOUT, entry: null })).toBe(true);
    expect(bookLoadoutShown({ sheet: HUB_SHEETS.RECORD, entry: { back: { kind: BOOK_SHEETS.LOADOUT } } })).toBe(true);
    expect(bookLoadoutShown({ sheet: HUB_SHEETS.RECORD, entry: null })).toBe(false);
    expect(bookLoadoutShown({ sheet: null, entry: null })).toBe(false);
  });

  it('"Worth exploring" lists the design\'s three', () => {
    expect(WORTH_EXPLORING_LIMIT).toBe(3);
  });
});

// The cleanup after the flip (the Fable cumulative review's list after the flip, its R-4): one table of the view's desk ids. The band's
// model, the Setups panel and the tab a desk row opens all take BOOK_DESK_IDS; no second table, no local constant, no bare literal.
describe('one table of desk ids (the cleanup after the flip; review R-4)', () => {
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const code = (rel) => readFileSync(path.join(HERE, rel), 'utf8').replace(/\r\n/g, '\n');
  const FILES = { model: 'bandModel.js', setups: '../sections/BookSetups.jsx', tabs: 'bookTabs.js' };
  it('the band\'s model exports no table of its own', () => {
    expect(Object.hasOwn(BAND_MODEL, 'BAND_DESK_IDS')).toBe(false);
    expect(code(FILES.model)).not.toMatch(/\bBAND_DESK_IDS\b/);
  });
  // The review's C2: the scan reads every hub file from its parse (so comments, spacing and key order cannot hide a table or a literal),
  // and the desk files' string literals and JSX attribute strings, not three text patterns.
  const HUB_DIR = path.resolve(HERE, '..');
  const hubFiles = () => {
    const out = [];
    const walk = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== '__fixtures__' && e.name !== 'node_modules') walk(full); continue; }
        if (/\.(js|jsx)$/.test(e.name) && !/\.test\.(js|jsx)$/.test(e.name)) out.push(path.relative(HUB_DIR, full).split(path.sep).join('/'));
      }
    };
    walk(HUB_DIR);
    return out.sort();
  };
  const parse = (text) => Parser.extend(acornJsx()).parse(text, { ecmaVersion: 'latest', sourceType: 'module' });
  /** Every string a file writes: string literals and JSX attribute strings, each with its attribute name or calling function. */
  const stringsOf = (text) => {
    const out = [];
    const visit = (node, parent) => {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'JSXAttribute' && node.value?.type === 'Literal') { out.push({ value: node.value.value, attr: node.name.name }); return; }
      if (node.type === 'Literal' && typeof node.value === 'string') {
        out.push({ value: node.value, call: parent?.type === 'CallExpression' && parent.callee.type === 'Identifier' ? parent.callee.name : null });
        return;
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'start' || k === 'end') continue;
        if (Array.isArray(v)) v.forEach((c) => visit(c, node));
        else if (v && typeof v.type === 'string') visit(v, node);
      }
    };
    visit(parse(text), null);
    return out;
  };
  /**
   * The object literals of a file that map a desk to its id (`agent: 'shadow'` or `archetype: 'archetype'`): a desk-id table, whatever its
   * order or spacing. (The band's grid areas are keyed by the halves too, with other values: not a table.)
   */
  const tablesOf = (text) => {
    let n = 0;
    const visit = (node) => {
      if (!node || typeof node.type !== 'string') return;
      if (node.type === 'ObjectExpression') {
        const pairs = node.properties.filter((p) => p.type === 'Property' && p.value.type === 'Literal').map((p) => `${p.key.name ?? p.key.value}=${p.value.value}`);
        if (pairs.includes('agent=shadow') || pairs.includes('archetype=archetype')) n += 1;
      }
      for (const [k, v] of Object.entries(node)) {
        if (k === 'start' || k === 'end') continue;
        if (Array.isArray(v)) v.forEach(visit);
        else if (v && typeof v.type === 'string') visit(v);
      }
    };
    visit(parse(text));
    return n;
  };
  it('across every hub file, one desk-id table, in bookTabs.js; the agent desk\'s id is written nowhere else (the colour token "shadow" aside)', () => {
    const files = hubFiles();
    expect(files.length).toBeGreaterThan(50);
    const tables = files.filter((rel) => tablesOf(code(`../${rel}`)) > 0);
    expect(tables).toEqual(['hub/bookTabs.js']);
    expect(tablesOf(code('bookTabs.js'))).toBe(1);
    const agentId = files.filter((rel) => stringsOf(code(`../${rel}`)).some((s) => s.value === 'shadow' && s.call !== 'tint'));
    expect(agentId).toEqual(['hub/bookTabs.js']);
  });
  it('the desk files write the archetype desk\'s id only in the table (a data attribute or the split bar\'s part key aside)', () => {
    const DESK_FILES = ['hub/bandModel.js', 'sections/BookSetups.jsx', 'hub/bookTabs.js', 'BookSheets.jsx', 'sections/BookIdeas.jsx'];
    const literal = (rel) => stringsOf(code(`../${rel}`)).filter((s) => s.value === 'archetype' && !(s.attr && s.attr.startsWith('data-')) && s.call !== 'splitPartOf');
    expect(DESK_FILES.map((rel) => literal(rel).length)).toEqual([0, 0, 1, 0, 0]);
    // The scan bites: a bare desk id in a JSX attribute, a second table in another order, and a compared literal are each seen.
    expect(stringsOf('const a = <DesksTab focus="archetype" />;').filter((s) => s.value === 'archetype' && !s.attr.startsWith('data-'))).toHaveLength(1);
    expect(tablesOf("const T = Object.freeze({ archetype: 'archetype',  agent: 'shadow' });")).toBe(1);
    expect(stringsOf("const x = d.desk === 'archetype';").filter((s) => s.value === 'archetype' && !s.call)).toHaveLength(1);
  });
  it('the table is written once, in bookTabs.js, and each of the three files compares desks through it', () => {
    const TABLE = /\{ agent: 'shadow', archetype: 'archetype' \}/g;
    expect(Object.values(FILES).map((rel) => (code(rel).match(TABLE) ?? []).length)).toEqual([0, 0, 1]);
    expect(code(FILES.model)).toMatch(/bandStatusOf\(book, BOOK_DESK_IDS\.agent\)/);
    expect(code(FILES.model)).toMatch(/bandStatusOf\(book, BOOK_DESK_IDS\.archetype\)/);
    expect(code(FILES.setups)).not.toMatch(/\bARCHETYPE_DESK\b/);
    expect(code(FILES.setups)).toMatch(/d\.desk === BOOK_DESK_IDS\.archetype/);
    expect(code(FILES.tabs)).not.toMatch(/desk === 'archetype'/);
    expect(code(FILES.tabs)).toMatch(/desk === BOOK_DESK_IDS\.archetype/);
    // The behaviour is the same: the archetype's desk opens Setups, any other Ideas.
    expect(bookTabForDesk(BOOK_DESK_IDS.archetype)).toBe(BOOK_TABS.SETUPS);
    expect(bookTabForDesk(BOOK_DESK_IDS.agent)).toBe(BOOK_TABS.IDEAS);
  });
});
