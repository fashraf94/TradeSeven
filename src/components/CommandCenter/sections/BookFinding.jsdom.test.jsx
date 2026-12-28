// @vitest-environment jsdom
//
// src/components/CommandCenter/sections/BookFinding.jsdom.test.jsx
//
// What the owner of a book has under the board on Plans (BookIdeas.jsx BookFinding; the design's split of Dec 28, 2026): the three parts of the
// Ideas tab about finding an idea, each exactly as Ideas draws it, and neither of the two that have another home. Where they stand in the hub is
// CommandCenterHub.plansTab.jsdom.test.jsx's; what each part says is CommandCenterHub.bookSheets.jsdom.test.jsx's, on Ideas.

import React from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }));

import { buildBookView } from '../../../../api/_utils/practiceField/bookView.js';
import { sceneInput } from '../../../../api/_utils/practiceField/__testsupport__/bookViewScenes.js';
import { byRole, click, injectTokens, mount } from '../__fixtures__/hubTestKit';
import { HUB_COPY as COPY } from '../hub/hubCopy';
import { RESEARCH_DOOR_STATUS } from '../hub/researchDoorView';
import BookIdeas, { BookFinding } from './BookIdeas';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const VIEW = JSON.parse(JSON.stringify(buildBookView(sceneInput('desksAdmit'))));
const DOOR = { status: RESEARCH_DOOR_STATUS.READY ?? 'ready', progress: { sessionId: 's1', line: 'Working on switchgear since Dec 21' }, refreshing: false, retryNotBefore: null };
const FAILED = { status: RESEARCH_DOOR_STATUS.ERROR, progress: null, refreshing: false, retryNotBefore: null };
const acts = () => ({ onWork: vi.fn(), onExplore: vi.fn(), onContinue: vi.fn(), onRetryDoor: vi.fn(() => true) });

let removeTokens;
let views;
beforeAll(() => { removeTokens = injectTokens(); });
afterAll(() => removeTokens());
beforeEach(() => { views = []; });
afterEach(() => { for (const view of views) view.unmount(); });
const show = (what) => { const view = mount(what); views.push(view); return view.host.querySelector('[data-hub-book-ideas]'); };
const sectionsOf = (root) => [...root.querySelectorAll(':scope > [data-hub-book-ideas-section]')].map((el) => el.dataset.hubBookIdeasSection);
const htmlOf = (root, name) => root.querySelector(`[data-hub-book-ideas-section="${name}"]`)?.outerHTML.replace(/_r_\w+_/g, '#') ?? null;

describe('the parts of Ideas that stand under the board on Plans', () => {
  it.each([['with a door and something being worked', { door: DOOR, ...acts() }, ['doors', 'worked', 'considered']], ['not admitted to research', { door: null }, ['considered']]])('%s: the same three, word for word, and neither the portfolio nor the finished list', (_what, props, expected) => {
    const ideas = show(<BookIdeas view={VIEW} onOpenResult={() => {}} {...props} />);
    const finding = show(<BookFinding view={VIEW} {...props} />);
    expect(sectionsOf(finding)).toEqual(expected);
    expect(sectionsOf(ideas).filter((name) => !['portfolio', 'finished'].includes(name))).toEqual(expected);
    for (const name of expected) expect(htmlOf(finding, name), name).toBe(htmlOf(ideas, name));
  });

  it('each door does what it did, and a Retry gives the focus to "Work an idea" as its row goes', () => {
    const did = acts();
    const root = show(<BookFinding view={VIEW} door={FAILED} {...did} />);
    click(root.querySelector('[data-hub-book-door="work"]'));
    click(root.querySelector('[data-hub-book-door="explore"]'));
    click(byRole(root, 'button', COPY.research.retry)[0]);
    expect([did.onWork, did.onExplore, did.onRetryDoor].map((fn) => fn.mock.calls.length)).toEqual([1, 1, 1]);
    expect(document.activeElement).toBe(root.querySelector('[data-hub-book-door="work"]'));
  });
});
