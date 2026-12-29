// src/components/CommandCenter/hub/monitorDigModel.test.js
//
// Monitoring in tabs — what the Dig Deeper tab says (monitorDigModel.js), on the server's own answers as an invited player is sent them. The sentences
// are typed out here from the approved pages, never taken from the words file.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { digSlides, openSlideOf, sourcesSlideOf } from './monitorDigModel';

const { worlds: W } = await readWorlds(service, net);
const STOCK = 'Quanta Services';
const read = ({ lead, text }) => [lead, text].filter(Boolean).join(' ');
/** The same example with a part of its panel changed: for a rule none of the examples meets. */
const changed = (name, over) => ({ ...W[name], panel: { ...W[name].panel, ...over } });
const NO_SOURCE = 'No source yet shows this part of the idea: "Data centers are running short of power."';
const NOT_SUPPORTED = `How it reaches ${STOCK}. Not supported yet.`;
const FROM_A_DIRECTION = `A source shows how it reaches ${STOCK}. Whether it is happening is still open.`;
const [CENTERS, GRID] = [{ id: 'data-centers-and-cell-towers', label: 'Data centers' }, { id: 'electric-grid-equipment', label: 'Grid equipment' }];
const COMPANY = { id: 'building-crews', label: STOCK };

it('two slides, whatever was sent', () => expect(digSlides()).toEqual([{ id: 'open', name: 'Still open' }, { id: 'sources', name: 'What the research stands on' }]));

describe('what is still open', () => {
  it.each([
    ['quiet', [NO_SOURCE], { ...CENTERS, state: 'open' }, 'sourced'],
    ['parts_second_open', [NOT_SUPPORTED], { ...CENTERS, state: 'sourced' }, 'open'],
    ['parts_both_open', [NO_SOURCE, NOT_SUPPORTED], { ...CENTERS, state: 'open' }, 'open'],
    // An old source is still one: the first part is not open.
    ['parts_stale', ['Every part of the idea has a source.'], { ...CENTERS, state: 'sourced' }, 'sourced'],
    ['parts_shown', ['Every part of the idea has a source.'], { ...CENTERS, state: 'sourced' }, 'sourced'],
    // A plan from a direction has its second part alone. What the sentence says is open is what the picture marks.
    ['parts_one', [FROM_A_DIRECTION], { ...GRID, state: 'open' }, 'sourced'],
    // A plan with no part has its own question.
    ['parts_none', ['The open question: Will the backlog keep growing?'], null, 'open'],
  ])('%s: %s', (name, lines, left, ring) => {
    const slide = openSlideOf(W[name]);
    expect([slide.lines.map(read), slide.gap]).toEqual([lines, { left, ring, company: COMPANY }]);
  });
  it('a direction\'s plan whose way to the stock has no source says that, and nothing of whether it is happening: its picture has no mark', () => {
    const slide = openSlideOf(changed('parts_one', { parts: { premise: null, link: W.parts_second_open.panel.parts.link } }));
    expect([slide.lines.map(read), slide.gap]).toEqual([[NOT_SUPPORTED], { left: { ...GRID, state: null }, ring: 'open', company: COMPANY }]);
  });
  it('a plan whose words call no picture has its part\'s own name there; a plan with a first part alone has no mark on the wire', () => {
    const { row, panel } = W.quiet;
    const quiet = { ...row, direction: 'Something new is happening.', idea: 'It helps.' };
    expect(openSlideOf({ row: quiet, panel }).gap).toEqual({ left: { id: null, label: 'What has to be true', state: 'open' }, ring: 'sourced', company: COMPANY });
    expect(openSlideOf({ row: quiet, panel: { ...panel, parts: { ...panel.parts, link: null } } }).gap).toEqual({ left: { id: null, label: 'What has to be true', state: 'open' }, ring: null, company: COMPANY });
  });
  it('parts that could not be read are said as that, and have no picture', () => {
    expect(openSlideOf(changed('quiet', { parts: null }))).toEqual({ lines: [{ lead: null, text: 'Not known this time' }], gap: null });
  });
  it('a plan with no part and no question has its picture and says nothing', () => {
    const { row, panel } = W.parts_none;
    expect(openSlideOf({ row: { ...row, idea: '' }, panel })).toEqual({ lines: [], gap: { left: null, ring: 'open', company: COMPANY } });
  });
});

describe('what the research stands on', () => {
  const told = (name, over) => { const { sources, alone } = sourcesSlideOf(over ? changed(name, over) : W[name]); return [sources.map((one) => [one.title, one.foot, read(one.line)]), alone]; };
  it('each source by what it was cited for, its day and its site, and what it says when it is chosen', () => {
    expect(told('quiet')).toEqual([[
      [`About ${STOCK} · Companies around it`, 'Dec 9 · utilitybrief.example', `About ${STOCK} · Companies around it. utilitybrief.example, Wed Dec 9. It was there when you made the plan.`],
      [`How it reaches ${STOCK} · Companies around it`, 'Nov 30 · powerwatch.example', `How it reaches ${STOCK} · Companies around it. powerwatch.example, Mon Nov 30. It was there when you made the plan.`],
      ['A fact in the plan', 'Dec 14 · gridwork.example', 'A fact in the plan. gridwork.example, Mon Dec 14. It was there when you made the plan.'],
      ['The plan\'s test · The open question', 'Dec 18 · orderbook.example', 'The plan\'s test · The open question. orderbook.example, Fri Dec 18. It was there when you made the plan.'],
    ], null]);
    expect(told('parts_shown')[0][0][0]).toBe('What has to be true · A fact in the plan');
  });
  it('a source with no day says so; one from another year says its year', () => {
    expect(told('sources_undated')[0].slice(1, 3).map(([, foot, line]) => [foot, line])).toEqual([
      ['date not stated · powerwatch.example', `How it reaches ${STOCK} · Companies around it. powerwatch.example, date not stated. It was there when you made the plan.`],
      ['date not stated · gridwork.example', 'A fact in the plan. gridwork.example, date not stated. It was there when you made the plan.'],
    ]);
    expect(W.weeks.today).toBe('2027-01-29');
    expect(told('weeks')[0][2]).toEqual(['A fact in the plan', 'Dec 14, 2026 · gridwork.example', 'A fact in the plan. gridwork.example, Mon Dec 14, 2026. It was there when you made the plan.']);
  });
  it('no source that counts, and sources that could not be read, are two different things', () => {
    expect([told('sources_none'), told('not_read'), told('quiet', { sources: null })]).toEqual([[[], 'No source counts toward this plan yet.'], [[], 'Not known this time'], [[], 'Not known this time']]);
  });
  it('what one was cited for that has no word here, of a newer server, is left out; with nothing else its day and its site stand alone', () => {
    const [source] = W.quiet.panel.sources;
    const cited = (...parts) => told('quiet', { sources: [{ ...source, parts }] })[0][0];
    const [foot, line] = ['Dec 9 · utilitybrief.example', 'utilitybrief.example, Wed Dec 9. It was there when you made the plan.'];
    for (const parts of [['a_new_one', 'company'], ['company', 'a_new_one'], ['company']]) expect(cited(...parts), parts.join()).toEqual([`About ${STOCK}`, foot, `About ${STOCK}. ${line}`]);
    expect(cited('company', 'a_new_one', 'fact')[0]).toBe(`About ${STOCK} · A fact in the plan`);
    expect([cited('a_new_one'), cited('a_new_one', 'another'), cited()]).toEqual(Array(3).fill([null, foot, line]));
  });
  it('every word a source can be cited for has one, for every example', () => {
    const every = new Set(Object.values(W).flatMap(({ panel }) => (panel.sources ?? []).flatMap((one) => one.parts)));
    expect([...every].sort()).toEqual(['company', 'fact', 'link', 'peers', 'premise', 'question', 'wrong_if']);
    for (const [name, one] of Object.entries(W)) for (const { title, line } of sourcesSlideOf(one).sources) expect(`${title} ${read(line)}`, name).not.toMatch(/undefined|null|NaN/);
  });
});
