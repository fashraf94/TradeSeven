// @vitest-environment jsdom
//
// src/components/CommandCenter/Connections.jsdom.test.jsx
//
// Connections — THE SCREENS (sections/ConnectionsView.jsx) on their own, over the sample's places and over made-up ones, in each of the three forms: what
// a player can start from, group by group, a place with what is tied to it, a stop opened and closed, the walk, a phone's groups, the focus and the keys,
// where the page is scrolled, and what is said about every place and every stop of the sample. One row draws them as they ship, with the real file
// (sections/Connections.jsx). How they are held by the hub, and the way into the box on Plans, are ConnectionsTab.jsdom.test.jsx's and
// CommandCenterHub.connections.jsdom.test.jsx's. Where things stand is hub/connectionsSlots.test.js's, and what they look like was measured in a browser.

import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** When each light that is drawn sets out, in seconds, as the animation is told. */
const f = vi.hoisted(() => ({ delays: [] }));
vi.mock('./sections/MonitorParts', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, Light: (props) => { const light = real.Light(props); if (light) f.delays.push(light.props.transition.delay); return light; } };
});

import Connections from './sections/Connections';
import ConnectionsView from './sections/ConnectionsView';
import { kindsOf, rowsOf } from './hub/connectionsModel';
import { formOf } from './hub/connectionsSlots';
import { PLACES as REAL } from '../../data/connectionsMap';
import { PLACES } from './__fixtures__/connectionsSample';
import { click, installFakeLayout, mount, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WIDTHS = { beside: 932, under: 786, phone: 362 };
const GROUPS = { needs: 'What this needs', boughtBy: 'Who buys this', goesWith: 'What goes with this' };
/** The groups of the first screen, in their order. */
const KIND_ORDER = ['computers', 'chipmaking', 'power', 'materials'];

let layout;
let view;
let did;
let scrolls;
beforeEach(() => {
  layout = installFakeLayout();
  view = null;
  did = { directions: [], companies: [] };
  scrolls = [];
  Element.prototype.scrollIntoView = function scrollIntoView(how) { scrolls.push([Object.keys(this.dataset)[0], how.block, how.behavior]); };
});
afterEach(() => {
  view?.unmount();
  layout.restore();
  delete Element.prototype.scrollIntoView;
  vi.restoreAllMocks();
});

const element = ({ places = PLACES, kept = { current: null }, moves = false, ...room }) => (
  <ConnectionsView places={places} kept={kept} onDirection={(place) => did.directions.push(place.id)} onCompany={(company) => did.companies.push(company.symbol)} reducedMotion={!moves} {...room} />
);
/** The screens in one form, over what is kept. */
function show(form, more = {}) {
  view?.unmount();
  layout.state.connectionsWidth = WIDTHS[form];
  view = mount(element(more));
}
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const part = (name) => q(`[data-hub-connections-${name}]`);
const named = (name) => all(`[data-hub-connections-${name}]`).map((el) => el.getAttribute(`data-hub-connections-${name}`));
const tap = (name) => { const el = part(name); if (!el) throw new Error(`nothing there: ${name}`); click(el); };
/** A browser gives a button the focus as it is pressed by its keys. */
const pressOn = (name) => { act(() => part(name).focus()); tap(name); };
const stop = (id) => part(`stop="${id}"`);
const focused = () => { const at = document.activeElement; return at === document.body ? 'body' : Object.entries(at.dataset).filter(([key]) => key.startsWith('hubConnections')).map(([key, value]) => `${key.replace('hubConnections', '').toLowerCase()}${value && `=${value}`}`).join(' '); };
/** Each thing the box says on its own: a line, a row of the companies, a button. */
const lines = () => [...part('box').querySelectorAll('h2, p, button')].filter((el) => !el.closest('[data-hub-connections-holds]')).map((el) => el.textContent);
const at = (...way) => ({ current: { way, open: null, group: null, seen: [...way], kind: null } });
/** Where a name stands, by the picture it belongs to. */
const standsAt = ({ style: { right, left, top } }) => (right.startsWith('calc(100%') ? 'left of it' : left.startsWith('calc(100%') ? 'right of it' : top.startsWith('calc(100%') ? 'under it' : 'elsewhere');
/** What is open, by the stop's own button. */
const open = () => all('[data-hub-connections-stop][aria-pressed="true"]').map((el) => el.dataset.hubConnectionsStop);

describe('the first screen: a place to start, one group at a time', () => {
  const NAMES = { computers: 'Computers', chipmaking: 'Making chips', power: 'Power and building', materials: 'Raw materials' };
  /** What the sample shows of each group, in the approved page's order. Three of the fifth group's places have rows enough too, and its name is not approved. */
  const SHOWS = {
    computers: ['Chips', 'Memory', 'Data centers', 'Phones', 'Fast links', 'Cooling'],
    chipmaking: ['Chip factories', 'Chip-making machines', 'Machine parts', 'Testing and packaging', 'Design software', 'Factory robots'],
    power: ['Power plants', 'Power lines', 'Grid equipment', 'Building crews', 'Heavy machines'],
    materials: ['Copper', 'Natural gas', 'Water', 'Materials and gases'],
  };
  const KIND_IDS = Object.keys(NAMES);
  const starts = () => all('[data-hub-connections-from]').map((el) => el.textContent);
  /** What the screen says, line by line, without what only holds its room. */
  const says = () => [...part('first').querySelectorAll('h2, p, button')].map((el) => el.textContent || el.getAttribute('aria-label'));
  const labelOf = (group) => document.getElementById(group.getAttribute('aria-labelledby')).textContent;
  /** The pictures on the screen, by the place whose button holds them. */
  const pictures = () => all('[data-hub-place-picture]').map((el) => [el.closest('button').textContent, el.dataset.hubPlacePicture]);
  /** The sample, with so many places to start from in Power and building. */
  const powerWith = (many) => { const its = ['power-plants', 'power-lines', 'grid-equipment', 'building-crews', 'heavy-machines']; return PLACES.map((place) => (its.indexOf(place.id) < many ? place : { ...place, needs: [], boughtBy: [], goesWith: [] })); };

  it.each(['beside', 'under'])('%s: the four names in a row, the open one pressed, and its places alone, each with its picture', (form) => {
    show(form);
    expect(says()).toEqual(['Pick a place to start', 'See what is tied to it, one step at a time.', ...Object.values(NAMES), ...SHOWS.computers]);
    expect([part('way'), part('map'), q('h2').textContent]).toEqual([null, null, 'Pick a place to start']);
    for (const kind of [...KIND_IDS, 'computers']) {
      tap(`kind="${kind}"`);
      expect(all('[data-hub-connections-kind]').map((el) => [el.tagName, el.textContent, el.getAttribute('aria-pressed')]), kind).toEqual(KIND_IDS.map((id) => ['BUTTON', NAMES[id], String(id === kind)]));
      expect([starts(), pictures()], kind).toEqual([SHOWS[kind], SHOWS[kind].map((name) => [name, PLACES.find((place) => place.name === name).picture])]);
      expect(all('[role="group"]').map(labelOf), kind).toEqual([NAMES[kind]]);
    }
  });

  it('on a phone one name stands there, with a dot for each of the others and an arrow on each side, named by the group it leads to; they go through all four and back', () => {
    show('phone');
    expect(says()).toEqual(['Pick a place to start', 'See what is tied to it, one step at a time.', 'Computers', 'Making chips', ...SHOWS.computers]);
    const row = () => {
      const sides = [...part('kind-shown').parentElement.children];
      const sign = (el) => `${el.tagName === 'BUTTON' ? el.getAttribute('aria-label') : 'none'}${/l-/.test(el.querySelector('path').getAttribute('d')) ? ' <' : ' >'}`;
      return [sign(sides[0]), ...[...part('kind-shown').children].map((el) => el.textContent || '.'), sign(sides[2])];
    };
    const ROWS = [
      ['none <', 'Computers', '.', '.', '.', 'Making chips >'],
      ['Computers <', '.', 'Making chips', '.', '.', 'Power and building >'],
      ['Making chips <', '.', '.', 'Power and building', '.', 'Raw materials >'],
      ['Power and building <', '.', '.', '.', 'Raw materials', 'none >'],
    ];
    const seen = (i) => { expect([row(), starts(), labelOf(q('[role="group"]')), part('kind-shown').getAttribute('aria-live')]).toEqual([ROWS[i], Object.values(SHOWS)[i], Object.values(NAMES)[i], 'polite']); };
    seen(0);
    for (const i of [1, 2, 3]) { tap(`kind="${KIND_IDS[i]}"`); seen(i); }
    for (const i of [2, 1, 0]) { tap(`kind="${KIND_IDS[i]}"`); seen(i); }
  });

  const touch = (type, points, key = 'touches') => act(() => { part('kinds').dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { [key]: points.map(([clientX, clientY]) => ({ clientX, clientY })) })); });
  const swipe = (from, to) => { touch('touchstart', from); touch('touchend', to, 'changedTouches'); };
  it('a swipe on a phone does what the arrows do, and stops at both ends; a short one and one that goes down do nothing, and on a wide tab none does', () => {
    const [left, right] = [() => swipe([[300, 200]], [[180, 210]]), () => swipe([[100, 200]], [[240, 190]])];
    show('phone');
    const seen = [];
    for (const go of [right, left, left, left, left, right]) { go(); seen.push(named('kind-places')[0]); }
    expect(seen).toEqual(['computers', 'chipmaking', 'power', 'materials', 'materials', 'power']);
    swipe([[300, 200]], [[255, 200]]);
    swipe([[300, 200]], [[200, 320]]);
    expect([named('kind-places'), part('kinds').style.touchAction]).toEqual([['power'], 'pan-y pinch-zoom']);
    show('under');
    left();
    expect([named('kind-places'), part('kinds').style.touchAction]).toEqual([['computers'], '']);
  });

  it('the focus stays on the name or the arrow that was pressed, which some browsers do not give it; where an arrow goes with its press the other one has it', () => {
    show('beside');
    tap('kind="power"');
    expect(focused()).toBe('kind=power');
    act(() => part('title').focus());
    tap('kind="power"');
    expect([focused(), named('kind-places')]).toEqual(['kind=power', ['power']]);
    show('phone');
    tap('kind="chipmaking"');
    expect(focused()).toBe('kind=power');
    tap('kind="power"');
    expect(focused()).toBe('kind=materials');
    tap('kind="materials"');
    expect([named('kind'), focused()]).toEqual([['power'], 'kind=power']);
    for (const kind of ['power', 'chipmaking', 'computers']) tap(`kind="${kind}"`);
    expect([named('kind'), focused()]).toEqual([['chipmaking'], 'kind=chipmaking']);
  });

  it('a press lands on what stands in a button: a place pressed on its picture or its words is picked, and a group\'s name or an arrow pressed on its words or its sign has the focus', () => {
    for (const within of [(place) => place.querySelector('svg').firstElementChild, (place) => place.lastElementChild]) {
      show('beside');
      click(within(part('from="memory"')));
      expect([named('middle'), focused()]).toEqual([['memory'], 'heading']);
    }
    show('beside');
    click(part('kind="power"').firstElementChild);
    expect([named('kind-places'), focused()]).toEqual([['power'], 'kind=power']);
    show('phone');
    click(part('kind="chipmaking"').querySelector('path'));
    expect([named('kind-places'), focused()]).toEqual([['chipmaking'], 'kind=power']);
  });

  it('it looks as drawn: the open name stands out, each picture has its ring and its name the size of its form, a group\'s places stand in their own order, and the frame cuts off what slides in', () => {
    const style = (el, ...keys) => keys.map((key) => el.style[key]).join(' | ');
    const ROOM = { 900: 'flex |  | nowrap | 8px | 30px 20px 34px', 899: 'flex |  | wrap | 16px 8px | 26px 12px 30px', 620: 'flex |  | wrap | 16px 8px | 26px 12px 30px', 619: 'grid |  |  | 10px 6px | 16px 10px', 352: 'grid |  |  | 10px 6px | 16px 10px', 351: 'grid |  |  | 10px 6px | 16px 10px' };
    for (const [width, room] of Object.entries(ROOM)) {
      const [size, phone] = [Number(width), Number(width) < 620];
      show('beside');
      layout.resize({ connectionsWidth: size });
      const frame = part('kinds').parentElement;
      expect([style(part('first').querySelector('p'), 'margin'), style(frame, 'overflow', 'borderRadius'), style(part('kinds'), 'gridTemplateColumns'), style(part('kind-places'), 'display', 'flexDirection', 'flexWrap', 'gap', 'padding')], width)
        .toEqual([phone ? '3px 0px 12px' : '3px 0px 18px', `hidden | ${phone ? 18 : 20}px`, 'minmax(0, 1fr)', room]);
      const name = { 900: '15.5px', 899: '14.5px', 620: '14.5px', 619: '14px', 352: '14px', 351: '13px' }[width];
      const places = all('[data-hub-connections-from]').map((el) => [style(el, 'minHeight', 'gap', 'padding'), style(el.lastElementChild, 'fontSize', 'overflowWrap'), el.querySelector('[data-hub-place-picture]').style.boxShadow]);
      expect(places, width).toEqual(Array.from({ length: 6 }, () => [phone ? '126px | 9px | 4px 2px' : '44px | 13px | 8px 2px', `${name} | anywhere`, expect.stringMatching(/^inset 0 0 0 2px rgba\(.+0\.5\)$/)]));
      // The names in a row from 620 px, and under it a phone's row with its arrows, over a thin rule.
      const names = all('[data-hub-connections-kind]');
      const row = phone ? part('kind-shown').parentElement : names[0].parentElement;
      expect([row.parentElement === frame, names.map((el) => el.tagName + (el.getAttribute('aria-label') === null ? '' : ' arrow')), style(row, 'flexWrap', 'gap', 'padding'), /^1px solid/.test(row.style.borderBottom)], width)
        .toEqual([true, phone ? ['BUTTON arrow'] : Array.from({ length: 4 }, () => 'BUTTON'), phone ? ' |  | 6px 10px' : 'wrap | 6px | 16px 16px 0px', phone]);
      if (phone) continue;
      const [open, ...others] = names.map((el) => style(el, 'background', 'boxShadow', 'color', 'whiteSpace'));
      expect([open, new Set(others).size], width).toEqual([expect.stringMatching(/^rgba\(.+0\.13\) \| inset 0 0 0 1\.5px rgba\(.+0\.5\) \| var\(--ft-.+\) \| nowrap$/), 1]);
      expect(others[0], width).toMatch(/^transparent \| none \| var\(--ft-.+\) \| nowrap$/);
      expect(others[0].split(' | ')[2], width).not.toBe(open.split(' | ')[2]);
    }
  });

  it('the fifth group never shows: neither its name, which is not approved, nor one of its places, though three of them have rows enough', () => {
    const its = PLACES.filter(({ id }) => ['cars', 'homes', 'hospitals', 'home-internet'].includes(id));
    expect(its.map(({ id }) => rowsOf(PLACES, id).length >= 3)).toEqual([true, true, false, true]);
    for (const form of Object.keys(WIDTHS)) {
      show(form, { kept: { current: { way: [], open: null, group: null, seen: [], kind: 'everyday' } } });
      for (const kind of KIND_IDS) {
        if (part(`kind="${kind}"`)) tap(`kind="${kind}"`);
        const said = part('first').outerHTML;
        for (const words of ['Everyday', 'everyday', ...its.map(({ name }) => `>${name}<`)]) expect(said, `${form} ${kind}`).not.toContain(words);
      }
    }
  });

  it('the largest pictures in one row from 900 px; under that five and six are rows of three; on a phone rows of two, so the third of three begins one, at the left', () => {
    const room = (many, width) => {
      // Power and building has five places at most: six are the sample's own Making chips.
      const [kind, places] = many === 6 ? ['chipmaking', PLACES] : ['power', powerWith(many)];
      show('beside', { places, kept: { current: { way: [], open: null, group: null, seen: [], kind } } });
      layout.resize({ connectionsWidth: width });
      const { style } = part('kind-places');
      const { flex } = part('from').style;
      return [starts().length, `${part('from').querySelector('[data-hub-place-picture]').style.width}`, style.display === 'grid' ? style.gridTemplateColumns : `${style.flexWrap} ${style.justifyContent} ${flex.replace(/^0 1 /, '')}`];
    };
    const THIRD = 'calc(33.3333% - 8px)';
    for (const many of [3, 4]) expect([932, 900, 899, 620].map((width) => room(many, width))).toEqual([[many, '136px', 'nowrap center 196px'], [many, '136px', 'nowrap center 196px'], [many, '120px', 'nowrap center 196px'], [many, '120px', 'nowrap center 196px']]);
    for (const many of [5, 6]) expect([900, 899, 620].map((width) => room(many, width))).toEqual([[many, '136px', 'nowrap center 196px'], [many, '120px', `wrap center ${THIRD}`], [many, '120px', `wrap center ${THIRD}`]]);
    for (const many of [3, 4, 5, 6]) expect([619, 362, 292].map((width) => room(many, width))).toEqual(Array.from({ length: 3 }, () => [many, '94px', 'repeat(2, minmax(0, 1fr))']));
  });

  it('all groups have one height: those that do not show lie under the one that does, with their names and the room of their pictures, unseen, unheard and out of reach of every key', () => {
    for (const [form, picture] of [['beside', '136px'], ['under', '120px'], ['phone', '94px']]) {
      const room = ({ style }) => style.cssText.replace(/ ?(?:visibility|pointer-events): [^;]+;/g, '');
      const ofShown = Object.fromEntries(KIND_IDS.map((kind) => { show(form, { kept: { current: { way: [], open: null, group: null, seen: [], kind } } }); return [named('kind-places')[0], room(part('kind-places'))]; }));
      show(form);
      for (const shown of ['computers', 'chipmaking']) {
        if (shown !== 'computers') tap(`kind="${shown}"`);
        const held = all('[data-hub-connections-kind-held]');
        expect(held.map((el) => [el.dataset.hubConnectionsKindHeld, [...el.children].map((one) => one.textContent)]), form).toEqual(Object.entries(SHOWS).filter(([id]) => id !== shown));
        for (const el of held) expect([el.getAttribute('aria-hidden'), el.style.visibility, el.querySelectorAll('button, a, svg, [tabindex], [role], [id]').length, room(el)], form).toEqual(['true', 'hidden', 0, ofShown[el.dataset.hubConnectionsKindHeld]]);
        // Each place has the room it has when it shows: the same style, and a picture's own width and height.
        const look = (el) => [el.style.cssText.replace(/ ?(?:transform|opacity): [^;]+;/g, ''), el.lastElementChild.style.cssText];
        for (const one of held.flatMap((el) => [...el.children])) expect([look(one), one.firstElementChild.style.width, one.firstElementChild.style.height], form).toEqual([look(part('from')).map((css, i) => (i === 0 ? css.replace(/flex: [^;]+;/, one.style.cssText.match(/flex: [^;]+;/)[0]) : css)), picture, picture]);
        // All in one cell of the grid, the one that shows too: the tallest gives the height.
        const cells = [...part('kinds').children].map((el) => el.style.gridArea);
        expect([cells.length, new Set(cells).size, cells[0] !== '']).toEqual([4, 1, true]);
      }
    }
  });

  it('a press on a place puts it in the middle, and its name has the focus; nothing else happens', () => {
    show('beside');
    tap('from="memory"');
    expect([named('middle'), named('to'), part('first'), focused(), part('heading').textContent]).toEqual([['memory'], ['memory'], null, 'heading', 'Memory']);
    expect([did, open()]).toEqual([{ directions: [], companies: [] }, []]);
  });

  it('"All places" opens the group that was open when the walk began, and a tab that is opened again the one that was open; another player\'s ref the first', () => {
    for (const form of Object.keys(WIDTHS)) {
      const kept = { current: null };
      show(form, { kept });
      if (form === 'phone') tap('kind="chipmaking"');
      tap('kind="power"');
      tap('from="power-plants"');
      // On to a place of another group, which changes nothing of it.
      tap('stop="nuclear-fuel"');
      tap('walk');
      tap('all');
      expect([named('kind-places'), starts(), focused()], form).toEqual([['power'], SHOWS.power, 'title']);
      show(form, { kept });
      expect(named('kind-places'), form).toEqual(['power']);
      show(form, { kept: { current: null } });
      expect(named('kind-places'), form).toEqual(['computers']);
    }
  });

  it('a group that has gone from the file is not waited for, and with no place to start from there is no group at all', () => {
    const kept = { current: { way: [], open: null, group: null, seen: [], kind: 'power' } };
    show('beside', { kept, places: powerWith(0) });
    expect([named('kind'), named('kind-places')]).toEqual([['computers', 'chipmaking', 'materials'], ['computers']]);
    show('beside', { places: PLACES.map((place) => ({ ...place, needs: [], boughtBy: [], goesWith: [] })) });
    expect([says(), part('kinds')]).toEqual([['Pick a place to start', 'See what is tied to it, one step at a time.'], null]);
  });

  it('a group slides in from the side it comes from; it stands there at once as the tab is opened, after "All places", when its own name is pressed again, and with reduced motion', () => {
    const coming = () => [...new Set(all('[data-hub-connections-from]').map(({ style }) => `${style.transform} ${style.opacity}`))];
    const [STANDS, FROM_RIGHT, FROM_LEFT] = [['none 1'], ['translateX(56px) 0'], ['translateX(-56px) 0']];
    for (const form of ['beside', 'phone']) {
      const kept = { current: null };
      show(form, { kept, moves: true });
      expect(coming(), form).toEqual(STANDS);
      tap('kind="chipmaking"');
      expect(coming(), form).toEqual(FROM_RIGHT);
      tap('kind="power"');
      tap('kind="chipmaking"');
      expect(coming(), form).toEqual(FROM_LEFT);
      tap('from="machine-parts"');
      tap('all');
      expect([named('kind-places'), coming()], form).toEqual([['chipmaking'], STANDS]);
      show(form, { kept, moves: true });
      expect([named('kind-places'), coming()], form).toEqual([['chipmaking'], STANDS]);
      show(form, { moves: false });
      tap('kind="chipmaking"');
      expect([named('kind-places'), coming()], form).toEqual([['chipmaking'], STANDS]);
    }
    // To the last name and back to the first, over the two between them: no further than to the next one.
    show('beside', { moves: true });
    tap('kind="materials"');
    expect([named('kind-places'), coming()]).toEqual([['materials'], FROM_RIGHT]);
    tap('kind="computers"');
    expect([named('kind-places'), coming()]).toEqual([['computers'], FROM_LEFT]);
    // A swipe does as the arrows do.
    show('phone', { moves: true });
    swipe([[300, 200]], [[180, 210]]);
    expect([named('kind-places'), coming()]).toEqual([['chipmaking'], FROM_RIGHT]);
    swipe([[100, 200]], [[240, 190]]);
    expect([named('kind-places'), coming()]).toEqual([['computers'], FROM_LEFT]);
    // Its own name again: the same buttons, drawn once.
    show('beside', { moves: true });
    const before = all('[data-hub-connections-from]');
    tap('kind="computers"');
    expect([all('[data-hub-connections-from]').every((el, i) => el === before[i]), coming()]).toEqual([true, STANDS]);
  });
});

describe('a place and what is tied to it', () => {
  it('wide: its three groups at once, each with its words, and the box with the place\'s own', () => {
    for (const form of ['beside', 'under']) {
      show(form, { kept: at('chips') });
      expect(named('stop')).toEqual(['chip-making-machines', 'materials-and-gases', 'testing-and-packaging', 'design-software', 'data-centers', 'phones', 'cars', 'memory', 'fast-links', 'cooling', 'power-plants']);
      expect(all('[data-hub-connections-caption]').map((el) => el.textContent)).toEqual(Object.values(GROUPS));
      expect(all('[role="group"]').map((el) => [document.getElementById(el.getAttribute('aria-labelledby')).textContent, el.querySelectorAll('button').length])).toEqual([[GROUPS.needs, 4], [GROUPS.boughtBy, 3], [GROUPS.goesWith, 4]]);
      expect(named('line')).toEqual(named('stop'));
      expect(lines()).toEqual([
        'Chips', '11 things are tied to chips. Tap one to see how.', 'Smaller companies first', 'AllegroALGMSensor chips for cars', 'RambusRMBSChips that speed up memory', 'SemtechSMTCChips that carry signals', 'Big names: Nvidia, Broadcom, AMD', 'Make it my direction',
      ]);
      expect(part('turn')).toBeNull();
    }
  });

  it('a group with nothing in it has no words; with nothing below, the map is the low one', () => {
    // The light behind the middle stands with it: 36 % of the way down, and 46 % on the low one.
    const glow = () => part('map').style.background.match(/at 50% \d+%/)?.[0];
    show('beside', { kept: at('cars') });
    expect([named('caption'), part('map').dataset.hubConnectionsMap, glow()]).toEqual([['needs', 'goesWith'], '', 'at 50% 36%']);
    show('beside', { kept: at('natural-gas') });
    expect([named('caption'), part('map').dataset.hubConnectionsMap, glow()]).toEqual([['needs', 'boughtBy'], 'low', 'at 50% 46%']);
    // Its row to pipelines, which has none of its own, is on no screen and in no number.
    expect([named('stop'), lines()[1]]).toEqual([['water', 'power-plants', 'homes', 'materials-and-gases'], '4 things are tied to natural gas. Tap one to see how.']);
  });

  it('a name stands beside its picture on the two sides of a wide map and under it everywhere else, and a group\'s words on the group\'s own side', () => {
    const names = () => all('[role="group"]').map((group) => [...new Set([...group.querySelectorAll('button')].map((el) => standsAt(el.lastElementChild)))].join());
    show('beside', { kept: at('chips') });
    expect([...names(), standsAt(part('middle').lastElementChild)]).toEqual(['left of it', 'right of it', 'under it', 'under it']);
    expect(all('[data-hub-connections-caption]').map(({ style }) => [style.left, style.right, style.top, style.bottom])).toEqual([['20px', '', '16px', ''], ['', '20px', '16px', ''], ['0px', '0px', '', '12px']]);
    show('phone', { kept: at('chips') });
    expect(names()).toEqual(['under it']);
    tap('stop="design-software"');
    expect([part('middle'), stop('design-software')].map((el) => [el.textContent, standsAt(el.lastElementChild)])).toEqual([['Chips', 'under it'], ['Design software', 'under it']]);
  });

  it('a long name in the middle of a wide map stands on two lines under its picture, and the lines down begin under it; a shorter one, and any on a phone, stands on one', () => {
    const LONG = ['chip-making-machines', 'testing-and-packaging', 'materials-and-gases', 'business-software'];
    expect(PLACES.filter(({ name }) => name.length > 16).map(({ id }) => id)).toEqual(LONG);
    const two = { whiteSpace: '', width: '132px', textAlign: 'center', lineHeight: '1.2', textWrap: 'balance' };
    const one = { whiteSpace: 'nowrap', width: '', textAlign: '', lineHeight: '1.5', textWrap: '' };
    const look = () => { const { style } = part('middle').lastElementChild; return [style.top, Object.fromEntries(Object.keys(one).map((key) => [key, style[key] ?? '']))]; };
    /** How far under the middle of the picture the line to something below begins, where there is one. */
    const begins = () => { const line = [...all('[role="group"]')].at(-1).querySelector('button')?.dataset.hubConnectionsStop; const { top, height } = part('middle').style; return Number(q(`[data-hub-connections-line="${line}"] path`).getAttribute('d').match(/^M[\d.]+ ([\d.]+)/)[1]) - parseFloat(top) - parseFloat(height) / 2; };
    const drawn = PLACES.filter((place) => rowsOf(PLACES, place.id).length > 0);
    for (const [form, its] of [['under', drawn], ['beside', drawn.filter(({ id }) => id === 'chips' || LONG.includes(id))]]) {
      for (const { id, name } of its) {
        show(form, { kept: at(id) });
        expect(look(), `${form} ${name}`).toEqual(['calc(100% + 9px)', LONG.includes(id) ? two : one]);
        if (rowsOf(PLACES, id).some(({ group }) => group === 'goesWith')) expect(begins(), `${form} ${name}`).toBe(LONG.includes(id) ? 118 : 100);
      }
    }
    for (const id of [...LONG, 'chips']) { show('phone', { kept: at(id) }); expect([look(), begins()], id).toEqual([['calc(100% + 9px)', one], 86]); }
  });

  it('one with a single thing says so, and its words fit', () => {
    show('beside', { kept: at('hospitals') });
    expect([lines()[1], named('stop')]).toEqual(['One thing is tied to hospitals. Tap it to see how.', ['business-software']]);
  });
});

describe('a stop', () => {
  it('pressed: the box says how it is tied, and it has the focus, which some browsers do not give it; pressed again: as before', () => {
    show('beside', { kept: at('chips') });
    tap('stop="fast-links"');
    expect([open(), focused(), named('stop').length]).toEqual([['fast-links'], 'stop=fast-links', 11]);
    expect(lines()).toEqual([
      GROUPS.goesWith, 'Fast links', 'Thousands of chips have to talk to each other.', 'Nvidia and Corning expand U.S. fiber production. Nvidia, May 6, 2026',
      'Smaller companies first', 'SemtechSMTCChips that carry signals', 'MACOMMTSIChips for light and radio signals', 'CredoCRDOCables that link computers', 'Big names: Broadcom, Corning, Arista, Lumentum',
      'See the 6 things around it', 'Make it my direction',
    ]);
    tap('stop="fast-links"');
    expect([open(), focused(), lines()[1]]).toEqual([[], 'stop=fast-links', '11 things are tied to chips. Tap one to see how.']);
    // Another one takes its place at once.
    tap('stop="cars"');
    tap('stop="phones"');
    expect([open(), lines().slice(0, 2)]).toEqual([['phones'], [GROUPS.boughtBy, 'Phones']]);
  });

  it('open, its line and its ring are lit, and every other line, picture and name steps back; with none open all look alike', () => {
    const looks = (open) => {
      show('beside', { kept: { current: { ...at('chips').current, open } } });
      return Object.fromEntries(all('[data-hub-connections-stop]').map((el) => {
        const line = q(`[data-hub-connections-line="${el.dataset.hubConnectionsStop}"] path`);
        const shown = (one) => Number(one.style.opacity);
        return [el.dataset.hubConnectionsStop, { line: Number(line.getAttribute('opacity')), width: Number(line.getAttribute('stroke-width')), ring: el.querySelector('[data-hub-place-picture]').style.boxShadow, picture: shown(el.firstElementChild), name: shown(el.lastElementChild.firstElementChild) }];
      }));
    };
    const { cars: plain, ...alike } = looks(null);
    expect([plain.picture, plain.name, plain.line > 0 && plain.line < 1]).toEqual([1, 1, true]);
    for (const one of Object.values(alike)) expect(one).toEqual(plain);
    const { cars: lit, ...others } = looks('cars');
    expect([lit.line, lit.width > plain.width, lit.ring !== plain.ring && lit.ring !== '', lit.picture, lit.name]).toEqual([1, true, true, 1, 1]);
    for (const [id, one] of Object.entries(others)) expect([one.line < plain.line, one.width, one.ring, one.picture < 1, one.name < 1], id).toEqual([true, plain.width, plain.ring, true, true]);
  });

  it('Escape closes it and gives it the focus, from wherever in the tab the key was pressed; with none open it does nothing', () => {
    show('beside', { kept: at('chips') });
    tap('stop="memory"');
    act(() => part('direction').focus());
    press(part('direction'), 'Escape');
    expect([open(), focused()]).toEqual([[], 'stop=memory']);
    act(() => part('all').focus());
    press(part('all'), 'Escape');
    expect([open(), focused(), named('middle')]).toEqual([[], 'all', ['chips']]);
    press(stop('memory'), 'Enter');
    expect(open()).toEqual([]);
    // A press on its words: the browser gives the focus to what holds them and can have it, and that is the screens as a whole, by no key.
    tap('stop="memory"');
    const held = part('said').closest('[tabindex]');
    expect([held === q('[data-hub-connections]'), held.tabIndex]).toEqual([true, -1]);
    act(() => held.focus());
    press(held, 'Escape');
    expect([open(), focused()]).toEqual([[], 'stop=memory']);
  });

  it('the source\'s name leads to its page, in a new tab that learns nothing of this one; the page\'s day stands behind it', () => {
    show('beside', { kept: at('chips') });
    tap('stop="fast-links"');
    const link = part('said').querySelector('a');
    expect([link.textContent, link.target, link.rel, link.getAttribute('href')]).toEqual(['Nvidia', '_blank', 'noopener noreferrer', PLACES[0].goesWith.find((row) => row.to === 'fast-links').url]);
    expect(link.parentElement.textContent.split(link.textContent)).toEqual(['', ' and Corning expand U.S. fiber production. ', ', May 6, 2026']);
  });

  it('with one thing or none around it there is nowhere to go on to, and it can still be taken', () => {
    show('beside', { kept: at('business-software') });
    tap('stop="hospitals"');
    expect([part('walk'), part('direction').textContent]).toEqual([null, 'Make it my direction']);
    tap('direction');
    expect(did.directions).toEqual(['hospitals']);
    show('beside', { kept: at('power-plants') });
    tap('stop="nuclear-fuel"');
    expect(part('walk').textContent).toBe('See the 2 things around it');
  });

  it('on a phone the two pictures with one line are left, the stop is the same button, and "Back to" gives it back the focus', () => {
    show('phone', { kept: at('chips') });
    const button = stop('design-software');
    const height = () => parseFloat(part('map').style.height);
    const before = height();
    tap('stop="design-software"');
    expect(height()).toBeLessThan(before);
    expect([part('map').dataset.hubConnectionsMap, named('stop'), named('line'), named('middle'), part('turn')]).toEqual(['pair', ['design-software'], ['design-software'], ['chips'], null]);
    expect([stop('design-software') === button, focused(), part('back').textContent]).toEqual([true, 'stop=design-software', 'Back to chips']);
    expect(q('[role="group"]').getAttribute('aria-label')).toBe(GROUPS.needs);
    // Brought to the top, so that what is said stands under it.
    expect(scrolls).toEqual([['hubConnectionsWay', 'start', 'instant']]);
    act(() => part('back').focus());
    tap('back');
    expect([open(), focused(), stop('design-software') === button, named('stop')]).toEqual([[], 'stop=design-software', true, ['chip-making-machines', 'materials-and-gases', 'testing-and-packaging', 'design-software']]);
    expect(scrolls).toHaveLength(1);
    // Pressed again it closes too, and that moves the page as little.
    tap('stop="design-software"');
    tap('stop="design-software"');
    expect([open(), focused(), scrolls.length]).toEqual([[], 'stop=design-software', 2]);
  });

  it('wide, a stop that is opened or closed moves the page nowhere, and there is no "Back to"', () => {
    for (const form of ['beside', 'under']) {
      show(form, { kept: at('chips') });
      tap('stop="cars"');
      expect(part('back')).toBeNull();
      tap('stop="cars"');
    }
    expect(scrolls).toEqual([]);
  });
});

describe('the walk', () => {
  it('on to a stop: it is in the middle, the way has one more, the place before it has a tick, and the focus is on its name', () => {
    show('beside');
    tap('from="chips"');
    tap('stop="fast-links"');
    tap('walk');
    expect([named('middle'), named('to'), open(), focused()]).toEqual([['fast-links'], ['chips', 'fast-links'], [], 'heading']);
    expect(lines().slice(0, 2)).toEqual(['Fast links', '6 things are tied to fast links. Tap one to see how.']);
    expect(all('[data-hub-connections-stop]').filter((el) => el.querySelector('[data-hub-connections-tick]')).map((el) => el.textContent)).toEqual(['Chips seen']);
    expect(all('[data-hub-connections-to]').map((el) => el.getAttribute('aria-current'))).toEqual([null, 'true']);
    expect(part('way').getAttribute('aria-label')).toBe('Your walk so far');
  });

  describe('after a step the player sees where they are', () => {
    /** Where a browser would have them, in px down the window, which is 768 px high: the walk's upper edge, and that of the box's words, whose heading is 25 px high. */
    const lay = (way, words, pane = null) => {
      vi.restoreAllMocks();
      const before = Element.prototype.getBoundingClientRect;
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function height() { return this.matches('[data-hub-connections-heading]') ? 25 : 0; });
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
        if (this.matches('[data-hub-connections-way]')) return { top: way, bottom: way + 48 };
        if (this.matches('[data-hub-connections-said]')) return { top: words };
        // The heading comes up from 7 px lower: read by itself it would stand too low.
        if (this.matches('[data-hub-connections-heading]')) return { top: words + 7, bottom: words + 32 };
        if (pane && this.hasAttribute('data-pane')) return pane;
        return before.call(this);
      });
    };
    /** A place picked, a walk on, and a step back. */
    const STEPS = ['from="chips"', 'walk', 'to="chips"'];
    /** What each of the three steps scrolls, with the focus after it. */
    const stepsIn = (form, more) => {
      show(form, more);
      return STEPS.map((step) => {
        if (step === 'walk') tap('stop="design-software"');
        scrolls.length = 0;
        tap(step);
        return [...scrolls.map((one) => one.join(' ')), focused()];
      });
    };
    const STAYS = STEPS.map(() => ['heading']);
    const GOES = (behavior) => STEPS.map(() => [`hubConnectionsWay start ${behavior}`, 'heading']);

    it.each(['beside', 'under', 'phone'])('%s: where the walk or the heading is out of sight the walk goes to the top of the window, smoothly, and at once with reduced motion; where both are in view nothing moves; the heading has the focus either way', (form) => {
      for (const [way, words, goes] of [[0, 743, false], [-2, 400, true], [300, 745, true]]) {
        lay(way, words);
        expect(stepsIn(form, { moves: true }), `${way} ${words}`).toEqual(goes ? GOES('smooth') : STAYS);
        expect(stepsIn(form), `${way} ${words}`).toEqual(goes ? GOES('instant') : STAYS);
      }
    });

    it('a step is measured with the new map\'s height: each place has a box of its own, and it stays while a stop opens and closes', () => {
      // With reduced motion a box that stays has its old height until the next frame: the app gives every change of a style a very short transition.
      show('phone');
      const boxes = STEPS.flatMap((step) => {
        if (step === 'walk') tap('stop="design-software"');
        const was = part('map');
        tap(step);
        const now = part('map');
        tap(`stop="${named('stop')[0]}"`);
        const isSame = [part('map') === was, part('map') === now];
        tap('back');
        return [...isSame, part('map') === now];
      });
      expect(boxes).toEqual(STEPS.flatMap(() => [false, true, true]));
    });

    it('what lies over the edges of the phone\'s pane is not in view: the row of sections over it and the app\'s own row under it; a part that only cuts off at its sides is as high as the window', () => {
      const inPane = (style, box) => (way, words) => {
        lay(way, words, box);
        view?.unmount();
        scrolls.length = 0;
        layout.state.connectionsWidth = WIDTHS.phone;
        view = mount(<div data-pane="" style={style}>{element({})}</div>);
        tap('from="chips"');
        return scrolls.length;
      };
      const phone = inPane({ overflowX: 'hidden', overflowY: 'auto', scrollPaddingTop: 56, scrollPaddingBottom: 64 }, { top: 0, bottom: 768 });
      expect([phone(56, 679), phone(54, 400), phone(300, 681)]).toEqual([0, 1, 1]);
      // The desktop hub: taller than the window, and begun above it.
      const desktop = inPane({ overflowY: 'auto' }, { top: -300, bottom: 1400 });
      expect([desktop(0, 743), desktop(-2, 400), desktop(300, 745)]).toEqual([0, 1, 1]);
      // A pane that ends before the window does.
      const low = inPane({ overflowY: 'scroll' }, { top: 100, bottom: 500 });
      expect([low(100, 475), low(98, 400), low(300, 477)]).toEqual([0, 1, 1]);
      // Of two it is the nearer one, and a part between them that cuts off what stands over its edges is none.
      lay(100, 475, { top: 100, bottom: 500 });
      view?.unmount();
      scrolls.length = 0;
      view = mount(<div style={{ overflowY: 'auto' }}><div data-pane="" style={{ overflowY: 'auto' }}><div style={{ overflowX: 'hidden', overflowY: 'hidden' }}>{element({})}</div></div></div>);
      tap('from="chips"');
      expect(scrolls).toEqual([]);
    });

    it('the walk\'s own row slides sideways, and a browser then says that it scrolls both ways: it is not what the page is seen through', () => {
      lay(300, 400);
      show('phone', { kept: at('chips') });
      part('way').style.overflowY = 'auto';
      tap('stop="design-software"');
      scrolls.length = 0;
      tap('walk');
      expect([part('way').style.overflowY, scrolls]).toEqual(['auto', []]);
    });

    it('the px asked for stay free over the walk; "All places" brings the first heading into view; the focus moves the page itself nowhere', () => {
      lay(-200, 400);
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      show('phone', { above: 6 });
      tap('from="chips"');
      expect([scrolls, part('way').style.scrollMarginTop]).toEqual([[['hubConnectionsWay', 'start', 'instant']], '6px']);
      tap('stop="design-software"');
      tap('walk');
      tap('to="chips"');
      tap('all');
      expect(scrolls.slice(1)).toEqual([...Array.from({ length: 3 }, () => ['hubConnectionsWay', 'start', 'instant']), ['hubConnectionsTitle', 'nearest', 'instant']]);
      expect(focus.mock.calls.map(([how]) => how?.preventScroll)).toEqual([true, true, true, true, true]);
    });

    it('the last one on the way, pressed, and a group of the first screen move the page nowhere: neither is a step', () => {
      lay(-200, 900);
      show('beside', { kept: at('chips', 'cooling') });
      tap('to="cooling"');
      tap('stop="homes"');
      tap('to="cooling"');
      tap('all');
      scrolls.length = 0;
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      tap('kind="power"');
      show('phone');
      for (const kind of KIND_ORDER.slice(1)) tap(`kind="${kind}"`);
      // The last arrow goes with its press, and the other one has the focus. None of it moves the page by itself.
      expect([scrolls, focused(), focus.mock.calls.map(([how]) => how?.preventScroll)]).toEqual([[], 'kind=power', Array.from({ length: 5 }, () => true)]);
    });
  });

  it('"seen" and the name of the way are for a screen reader alone: neither is drawn; the tick stays on a stop that is open on a phone', () => {
    show('phone', { kept: at('chips', 'fast-links') });
    const unseen = () => { const { style, textContent } = stop('chips').lastElementChild; return [textContent, style.position, style.width, style.height, style.overflow]; };
    expect([unseen(), document.body.textContent.includes('Your walk')]).toEqual([[' seen', 'absolute', '1px', '1px', 'hidden'], false]);
    tap('stop="chips"');
    expect([unseen()[0], stop('chips').querySelector('[data-hub-connections-tick]') !== null]).toEqual([' seen', true]);
  });

  it('"All places" stays at the edge of the row on a phone, over what slides under it, and stands behind the last place otherwise', () => {
    const edge = (form, more) => { show(form, { kept: at('chips', 'cooling'), ...more }); const { position, right, background } = part('all').style; return [position, parseFloat(right), background.includes('linear-gradient')]; };
    expect([edge('phone', { bleed: 14 }), edge('phone'), edge('under')]).toEqual([['sticky', -12, true], ['sticky', 0, true], ['', NaN, false]]);
  });

  it('one on the way is gone back to, and the later ones fall away; the ticks stay', () => {
    const kept = at('chips', 'cooling', 'data-centers', 'power-plants');
    show('beside', { kept });
    tap('to="cooling"');
    expect([named('to'), named('middle'), focused(), kept.current]).toEqual([['chips', 'cooling'], ['cooling'], 'heading', { way: ['chips', 'cooling'], open: null, group: null, seen: ['chips', 'cooling', 'data-centers', 'power-plants'], kind: null }]);
    expect(all('[data-hub-connections-stop]').filter((el) => el.querySelector('[data-hub-connections-tick]')).map((el) => el.dataset.hubConnectionsStop)).toEqual(['data-centers', 'power-plants']);
  });

  it('the way stands at its end after each step, and where the player slid it while a stop is opened', () => {
    const wide = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(700);
    show('phone', { kept: at('chips', 'cooling') });
    expect(part('way').scrollLeft).toBe(700);
    part('way').scrollLeft = 20;
    const [next] = named('stop');
    tap(`stop="${next}"`);
    expect([open(), part('way').scrollLeft]).toEqual([[next], 20]);
    wide.mockReturnValue(900);
    tap('walk');
    expect([named('to'), part('way').scrollLeft]).toEqual([['chips', 'cooling', next], 900]);
    // And where the row has another width.
    part('way').scrollLeft = 20;
    layout.resize({ connectionsWidth: 340 });
    expect(part('way').scrollLeft).toBe(900);
  });

  it('what takes the focus by the keys comes wholly into the row: a place, on a phone clear of "All places", and "All places" itself where it does not stay in view; a press of a finger slides nothing', () => {
    const WIDE = 120;
    const ALL = 110;
    /** The row, 362 px from the left edge 14, with each place 120 px wide and "All places" at its end: over it on a phone, after the last place otherwise. */
    const walkIn = (form, byKeys) => {
      show(form, { kept: at('chips', 'cooling', 'data-centers', 'power-plants', 'grid-equipment') });
      const row = part('way');
      const x = (i) => 14 + i * WIDE - row.scrollLeft;
      row.getBoundingClientRect = () => ({ left: 14, right: 376 });
      all('[data-hub-connections-to]').forEach((el, i) => Object.assign(el, { getBoundingClientRect: () => ({ left: x(i), right: x(i) + WIDE }), matches: (sel) => sel === ':focus-visible' && byKeys }));
      Object.assign(part('all'), { getBoundingClientRect: () => (form === 'phone' ? { left: 376 - ALL, right: 376 } : { left: x(5), right: x(5) + ALL }), matches: () => byKeys });
      return (from, name) => { row.scrollLeft = from; act(() => { part('title')?.focus(); document.activeElement.blur(); part(name).focus(); }); return row.scrollLeft; };
    };
    // On a phone 252 px are free: the third place ends at 374 of them, so the row goes as far as its end is clear; the first comes back with its ring.
    const phone = walkIn('phone', true);
    expect([phone(0, 'to="cooling"'), phone(0, 'to="data-centers"'), phone(300, 'to="data-centers"'), phone(300, 'to="chips"'), phone(130, 'all')]).toEqual([0, 108, 236, -4, 130]);
    const wide = walkIn('under', true);
    expect([wide(0, 'to="cooling"'), wide(0, 'to="power-plants"'), wide(300, 'to="data-centers"'), wide(242, 'all')]).toEqual([0, 122, 236, 352]);
    const finger = walkIn('phone', false);
    expect([finger(0, 'to="power-plants"'), finger(300, 'to="chips"')]).toEqual([0, 300]);
  });

  it('a walk back to a place that is on the way already makes the way no longer', () => {
    const kept = at('chips', 'cooling', 'data-centers');
    show('beside', { kept });
    tap('stop="chips"');
    tap('walk');
    expect([named('to'), named('middle')]).toEqual([['chips'], ['chips']]);
  });

  it('the last one on the way, pressed: a stop that is open closes, and nothing else moves', () => {
    const kept = at('chips', 'cooling');
    show('beside', { kept });
    tap('stop="homes"');
    expect(all('[data-hub-connections-to]').map((el) => el.getAttribute('aria-current'))).toEqual([null, null]);
    pressOn('to="cooling"');
    expect([open(), named('to'), focused()]).toEqual([[], ['chips', 'cooling'], 'to=cooling']);
    tap('to="cooling"');
    expect([open(), named('to')]).toEqual([[], ['chips', 'cooling']]);
  });

  it('"All places" ends it and has the heading of the first screen take the focus; the ticks are there on the next walk', () => {
    const kept = at('chips', 'cooling');
    show('phone', { kept });
    tap('all');
    expect([part('first') !== null, focused(), part('way'), kept.current]).toEqual([true, 'title', null, { way: [], open: null, group: null, seen: ['chips', 'cooling'], kind: null }]);
    tap('kind="chipmaking"');
    tap('kind="computers"');
    tap('from="fast-links"');
    expect(all('[data-hub-connections-tick]').map((el) => el.closest('button').textContent)).toEqual(['Chips seen']);
  });

  it('it is kept as it changes: taken away and drawn again it is as it was, an open stop and a phone\'s group too; another player\'s ref starts anew', () => {
    const kept = { current: null };
    show('phone', { kept });
    tap('from="data-centers"');
    tap('turn="boughtBy"');
    tap('turn="goesWith"');
    show('phone', { kept });
    expect([named('middle'), named('group'), named('stop')]).toEqual([['data-centers'], ['goesWith'], ['building-crews', 'grid-equipment', 'home-internet']]);
    tap('stop="grid-equipment"');
    show('beside', { kept });
    expect([open(), lines()[1]]).toEqual([['grid-equipment'], 'Grid equipment']);
    show('beside', { kept: { current: null } });
    expect(part('first')).not.toBeNull();
  });
});

describe('a phone\'s groups, one at a time', () => {
  const groupLine = () => part('group').textContent;

  it('the first that has something, its words under it, an arrow named by where it leads, and none where it leads nowhere', () => {
    show('phone', { kept: at('chips') });
    expect([groupLine(), named('stop').length, named('turn')]).toEqual([GROUPS.needs, 4, ['boughtBy']]);
    expect([part('turn').getAttribute('aria-label'), part('group').getAttribute('aria-live')]).toEqual([GROUPS.boughtBy, 'polite']);
    expect(document.getElementById(q('[role="group"]').getAttribute('aria-labelledby')).textContent).toBe(GROUPS.needs);
    pressOn('turn="boughtBy"');
    expect([groupLine(), named('stop'), named('turn'), lines()[1]]).toEqual([GROUPS.boughtBy, ['data-centers', 'phones', 'cars'], ['needs', 'goesWith'], '11 things are tied to chips. Tap one to see how.']);
  });

  it('under the map: the one before to the left, the next to the right, and a dot for each that is not shown; where there is none, the sign alone, faint, so that nothing moves', () => {
    show('phone', { kept: at('chips') });
    const row = () => {
      const sides = [...part('group').parentElement.children];
      const sign = (el) => `${el.tagName}${/l-/.test(el.querySelector('path').getAttribute('d')) ? ' <' : ' >'}`;
      return [sides.length, sign(sides[0]), ...[...part('group').children].map((el) => el.textContent || (parseFloat(el.style.width) > 0 && parseFloat(el.style.height) > 0 ? '.' : 'nothing')), sign(sides[2])];
    };
    expect(row()).toEqual([3, 'SPAN <', GROUPS.needs, '.', '.', 'BUTTON >']);
    tap('turn="boughtBy"');
    expect(row()).toEqual([3, 'BUTTON <', '.', GROUPS.boughtBy, '.', 'BUTTON >']);
    tap('turn="goesWith"');
    expect(row()).toEqual([3, 'BUTTON <', '.', '.', GROUPS.goesWith, 'SPAN >']);
  });

  it('an arrow that goes with its press hands the focus to the other one', () => {
    show('phone', { kept: at('chips') });
    pressOn('turn="boughtBy"');
    expect(focused()).toBe('turn=goesWith');
    pressOn('turn="goesWith"');
    expect([named('turn'), focused()]).toEqual([['boughtBy'], 'turn=boughtBy']);
  });

  it('a group with nothing in it is passed by; with one group there is no arrow at all', () => {
    show('phone', { kept: at('cars') });
    expect(named('turn')).toEqual(['goesWith']);
    show('phone', { kept: at('hospitals') });
    expect([named('turn'), groupLine()]).toEqual([[], GROUPS.needs]);
  });

  const touch = (type, points, key = 'touches') => act(() => { part('map').dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { [key]: points.map(([clientX, clientY]) => ({ clientX, clientY })) })); });
  const swipe = (from, to) => { touch('touchstart', from); touch('touchend', to, 'changedTouches'); };
  it('a swipe to the left goes on and one to the right goes back; a short one, one that goes down, and one with two fingers do nothing', () => {
    show('phone', { kept: at('chips') });
    swipe([[300, 200]], [[180, 210]]);
    expect(named('group')).toEqual(['boughtBy']);
    swipe([[100, 200]], [[240, 190]]);
    expect(named('group')).toEqual(['needs']);
    swipe([[100, 200]], [[240, 190]]);
    swipe([[300, 200]], [[255, 200]]);
    swipe([[300, 200]], [[200, 320]]);
    swipe([[300, 200], [320, 260]], [[150, 200]]);
    expect(named('group')).toEqual(['needs']);
    expect(part('map').style.touchAction).toBe('pan-y pinch-zoom');
    // Over the two pictures of an open stop there is nothing to turn: it closes into its own group.
    tap('stop="design-software"');
    swipe([[300, 200]], [[180, 210]]);
    tap('back');
    expect([named('group'), focused()]).toEqual([['needs'], 'stop=design-software']);
  });

  it('a stop from a group is closed into that group', () => {
    show('beside', { kept: at('chips') });
    const kept = at('chips');
    show('beside', { kept });
    tap('stop="memory"');
    show('phone', { kept });
    expect(part('map').dataset.hubConnectionsMap).toBe('pair');
    tap('back');
    expect(named('group')).toEqual(['goesWith']);
  });
});

it('whatever stands in the file\'s words, it is text', () => {
  const marked = (words) => `<b>${words}</b>`;
  const places = PLACES.map((place) => (place.id === 'chips' ? { ...place, name: marked(place.name), smaller: [{ name: marked('Allegro'), symbol: 'ALGM', does: marked('Sensor chips') }], big: [{ name: marked('Nvidia') }], needs: place.needs.map((row) => ({ ...row, say: marked(row.say), fact: marked(row.fact), source: marked(row.source) })) } : place));
  show('beside', { places, kept: at('chips') });
  const [{ say, fact, source }] = places[0].needs;
  expect([part('middle').textContent, part('heading').textContent, part('company').textContent, lines().at(-2)]).toEqual(['<b>Chips</b>', '<b>Chips</b>', '<b>Allegro</b>ALGM<b>Sensor chips</b>', 'Big names: <b>Nvidia</b>']);
  tap(`stop="${places[0].needs[0].to}"`);
  expect([lines()[2], lines()[3].startsWith(`${fact} ${source}, `), all('b')]).toEqual([say, true, []]);
});

describe('the three forms', () => {
  it('the map is drawn for the room that the box leaves it: beside it on the widest, over it otherwise', () => {
    for (const [form, width] of Object.entries(WIDTHS)) {
      show(form, { kept: at('chips') });
      const { left, width: size } = part('middle').style;
      const columns = part('box').parentElement.style.gridTemplateColumns;
      expect([columns, parseFloat(left) + parseFloat(size) / 2], form).toEqual([form === 'beside' ? 'minmax(0, 1fr) 296px' : 'minmax(0, 1fr)', (width - 2 - (form === 'beside' ? 296 : 0)) / 2]);
      expect(formOf(width).map, form).toBe(width - 2 - (form === 'beside' ? 296 : 0));
    }
  });

  it('companies and buttons stand beside each other only where the box lies under a wide map; the buttons stand at the foot of the box, and the filled one\'s words are not its own color', () => {
    const laid = (form) => { show(form, { kept: at('chips') }); tap('stop="testing-and-packaging"'); const acts = part('direction').parentElement; return [part('box').querySelector('ul').style.gridTemplateColumns, acts.style.gridTemplateColumns, acts.style.marginTop]; };
    expect(['beside', 'under', 'phone'].map(laid)).toEqual([['minmax(0, 1fr)', 'minmax(0, 1fr)', 'auto'], ['repeat(auto-fit, minmax(200px, 1fr))', 'repeat(auto-fit, minmax(200px, 1fr))', 'auto'], ['minmax(0, 1fr)', 'minmax(0, 1fr)', 'auto']]);
    const { background, color } = part('walk').style;
    expect([background !== '', color !== '', background === color]).toEqual([true, true, false]);
  });

  it('a long walk slides inside its own row, and a picture is cut off by its round window, which shows the whole drawing', () => {
    show('phone', { kept: at('chips', 'cooling') });
    expect([part('way').style.overflowX, ...new Set(all('[data-hub-place-picture]').map((el) => `${el.style.overflow} ${el.style.borderRadius} ${el.firstElementChild.getAttribute('viewBox')}`))]).toEqual(['auto', 'hidden 50% -13 -178 226 226']);
  });
});

describe('the companies', () => {
  it('only the smaller ones can be pressed, and the one pressed is handed on; the big names are text', () => {
    show('beside', { kept: at('chips') });
    expect(named('company')).toEqual(['ALGM', 'RMBS', 'SMTC']);
    tap('company="RMBS"');
    expect(did).toEqual({ directions: [], companies: ['RMBS'] });
    for (const el of all('button, a')) expect(el.textContent).not.toMatch(/Nvidia|Broadcom|AMD/);
  });

  it('with none of the smaller ones: "Only big names here" and the names; with none of the big ones no line for them; with none at all no part', () => {
    show('beside', { kept: at('design-software') });
    expect([lines().slice(2, 4), named('company')]).toEqual([['Only big names here', 'Synopsys, Cadence, Arm'], []]);
    show('beside', { kept: at('machine-parts') });
    expect([named('company'), lines().some((line) => line.includes('ig names'))]).toEqual([['UCTT', 'AEIS', 'MKSI'], false]);
    show('beside', { places: PLACES.map((place) => (place.id === 'chips' ? { ...place, smaller: [], big: [] } : place)), kept: at('chips') });
    expect(lines()).toEqual(['Chips', '11 things are tied to chips. Tap one to see how.', 'Make it my direction']);
  });

  it('a company called by its ticker is named once', () => {
    show('beside', { places: PLACES.map((place) => (place.id === 'chips' ? { ...place, smaller: [{ name: 'MKS', symbol: 'MKS', does: 'Parts for machines' }] } : place)), kept: at('chips') });
    expect(part('company').textContent).toBe('MKSParts for machines');
  });
});

describe('what it takes as a direction', () => {
  it('the place in the middle, or the stop that is open', () => {
    show('phone', { kept: at('chips') });
    tap('direction');
    tap('stop="testing-and-packaging"');
    tap('direction');
    expect(did).toEqual({ directions: ['chips', 'testing-and-packaging'], companies: [] });
  });
});

describe('read aloud', () => {
  it('every button is reached by the Tab key and is called by the words that stand in it; an arrow has a sign alone, and is called by the group it leads to', () => {
    const arrows = [...Object.values(GROUPS), 'Computers', 'Making chips', 'Power and building', 'Raw materials'];
    const look = (form) => {
      const buttons = all('button, a');
      expect(buttons.length).toBeGreaterThan(4);
      for (const el of buttons) {
        expect([el.hasAttribute('tabindex'), el.hasAttribute('disabled'), el.hasAttribute('aria-labelledby'), el.hasAttribute('title')], `${form}: ${el.outerHTML.slice(0, 120)}`).toEqual([false, false, false, false]);
        if (el.textContent === '') expect(arrows, form).toContain(el.getAttribute('aria-label'));
        else expect([el.getAttribute('aria-label'), /[A-Za-z]/.test(el.textContent)], `${form}: ${el.textContent}`).toEqual([null, true]);
      }
      return buttons.filter((el) => el.textContent === '').length;
    };
    const arrowsIn = Object.keys(WIDTHS).map((form) => {
      show(form);
      const onFirst = look(form);
      tap('from="chips"');
      const onMap = look(form);
      tap('stop="design-software"');
      return [onFirst, onMap, look(form)];
    });
    expect(arrowsIn).toEqual([[0, 0, 0], [0, 0, 0], [1, 1, 0]]);
  });

  it('the box\'s words are one polite place that stays while a stop opens and closes, and is a new one with the next place', () => {
    show('beside', { kept: at('chips') });
    const region = part('said');
    expect([region.getAttribute('aria-live'), region.getAttribute('aria-atomic'), region.querySelectorAll('button').length]).toEqual(['polite', 'true', 0]);
    tap('stop="cooling"');
    expect([part('said') === region, region.textContent.startsWith(GROUPS.goesWith)]).toEqual([true, true]);
    tap('walk');
    expect(part('said') === region).toBe(false);
  });

  it('a picture, a line, a tick\'s sign and a walk\'s dashes say nothing of their own', () => {
    show('beside', { kept: at('chips', 'cooling') });
    const dashes = [...part('way').children].filter((el) => el.tagName !== 'BUTTON');
    expect(dashes).toHaveLength(1);
    for (const el of [...all('svg, [data-hub-connections-tick]'), ...dashes]) expect(el.closest('[aria-hidden="true"]'), el.outerHTML.slice(0, 90)).not.toBeNull();
  });

  it('a group of the first screen is said by its name: as pressed on a wide tab, and on a phone in one polite place that stays', () => {
    show('phone');
    const region = part('kind-shown');
    tap('kind="chipmaking"');
    expect([part('kind-shown') === region, region.textContent, all('[aria-live]').length]).toEqual([true, 'Making chips', 1]);
    show('beside');
    expect(all('[aria-live]')).toEqual([]);
  });

  it('the headings: the first screen\'s and a place\'s are the second level, the companies\' under it the third', () => {
    show('beside');
    expect(all('h1, h2, h3, [role="heading"]').map((el) => el.tagName)).toEqual(['H2']);
    tap('from="chips"');
    expect(all('h1, h2, h3, [role="heading"]').map((el) => [el.textContent, el.getAttribute('aria-level')])).toEqual([['Chips', null], ['Smaller companies first', '3']]);
  });
});

describe('the room the box holds beside the map', () => {
  it('what it can say about the place and each of its stops lies under it, unseen, unheard and out of reach of every key; the other forms hold none', () => {
    show('beside', { kept: at('chips') });
    const held = all('[data-hub-connections-holds]');
    expect(held.map((el) => [el.getAttribute('aria-hidden'), el.style.visibility, el.querySelectorAll('button, a, h1, h2, h3, [tabindex], [role], [aria-live]').length])).toEqual(Array.from({ length: 12 }, () => ['true', 'hidden', 0]));
    // Each says what the box itself does with that stop open.
    const words = (el) => el.textContent;
    expect(words(held[0])).toBe([...part('box').firstElementChild.children].map(words).join(''));
    for (const [i, id] of named('stop').entries()) {
      tap(`stop="${id}"`);
      expect(words(all('[data-hub-connections-holds]')[i + 1]), id).toBe([...part('box').firstElementChild.children].map(words).join(''));
    }
    // All in one cell of the grid, the box itself too: the tallest gives the height, and none lies under another.
    const cells = [...part('box').children].map((el) => el.style.gridArea);
    expect([cells.length, new Set(cells).size, cells[0] !== '']).toEqual([13, 1, true]);
    for (const form of ['under', 'phone']) { show(form, { kept: at('chips') }); expect(part('holds')).toBeNull(); }
  });
});

describe('every place and every stop of the sample', () => {
  const dayOf = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  const inside = (name) => name[0].toLowerCase() + name.slice(1);
  const PLACE = Object.fromEntries(PLACES.map((place) => [place.id, place]));
  /** Its rows, by the page's own words: all three groups, without one that leads to a place that has none. */
  const own = (place) => Object.keys(GROUPS).flatMap((group) => place[group].map((row) => ({ ...row, group }))).filter((row) => Object.keys(GROUPS).some((group) => PLACE[row.to][group].length > 0));
  const companies = ({ smaller, big }) => [
    ...(smaller.length + big.length === 0 ? [] : [smaller.length > 0 ? 'Smaller companies first' : 'Only big names here']),
    ...smaller.map(({ name, symbol, does }) => `${name}${name === symbol ? '' : symbol}${does}`),
    ...(big.length === 0 ? [] : [`${smaller.length > 0 ? 'Big names: ' : ''}${big.map(({ name }) => name).join(', ')}`]),
  ];

  const tied = (place) => { const n = own(place).length; return n === 1 ? `One thing is tied to ${inside(place.name)}. Tap it to see how.` : `${n} things are tied to ${inside(place.name)}. Tap one to see how.`; };
  const around = (place) => (own(place).length > 1 ? [`See the ${own(place).length} things around it`] : []);
  const ofRow = (row) => { const to = PLACE[row.to]; return [GROUPS[row.group], to.name, row.say, `${row.fact} ${row.source}, ${dayOf(row.day)}`, ...companies(to), ...around(to), 'Make it my direction']; };
  const WITH_ROWS = PLACES.filter((one) => own(one).length > 0);

  it('each place says its own words and its own number, and each of its stops how it is tied, where that comes from and its own companies', () => {
    const seen = [];
    for (const place of WITH_ROWS) {
      show('under', { kept: at(place.id) });
      expect(lines(), place.id).toEqual([place.name, tied(place), ...companies(place), 'Make it my direction']);
      for (const row of own(place)) {
        tap(`stop="${row.to}"`);
        expect(lines(), `${place.id} to ${row.to}`).toEqual(ofRow(row));
        seen.push(row);
      }
    }
    expect([WITH_ROWS.length, seen.length]).toEqual([27, 141]);
  }, 60_000);

  it('on a phone a stop says the same, under the way back to its place', () => {
    for (const place of WITH_ROWS) {
      const [row] = own(place);
      show('phone', { kept: at(place.id) });
      tap(`stop="${row.to}"`);
      expect(lines(), place.id).toEqual([`Back to ${inside(place.name)}`, ...ofRow(row)]);
    }
  }, 60_000);
});

describe('as the hub loads it (sections/Connections.jsx)', () => {
  it('the screens have the real file: its own groups and places to start from, and a stop says that file\'s sentence and its fact', () => {
    layout.state.connectionsWidth = WIDTHS.beside;
    view = mount(<Connections kept={{ current: null }} onDirection={() => {}} onCompany={() => {}} reducedMotion />);
    const kinds = kindsOf(REAL);
    expect(kinds.length).toBeGreaterThan(0);
    expect(named('kind')).toEqual(kinds.map(({ id }) => id));
    for (const { id, places } of [...kinds].reverse()) {
      tap(`kind="${id}"`);
      expect(all('[data-hub-connections-from]').map((el) => el.textContent), id).toEqual(places.map(({ name }) => name));
    }
    const [{ places: [place] }] = kinds;
    const [row] = rowsOf(REAL, place.id);
    tap(`from="${place.id}"`);
    tap(`stop="${row.to}"`);
    expect(lines()).toContain(row.say);
    expect(lines().filter((line) => line.startsWith(`${row.fact} ${row.source}, `))).toHaveLength(1);
  });
});

describe('motion', () => {
  it('under a mouse a picture of the first screen grows and its ring lights up, in a moment, and both go back; the others stay, and a finger does neither; with reduced motion it is there at once', async () => {
    const frame = () => act(() => new Promise((r) => { requestAnimationFrame(r); }));
    const looks = () => all('[data-hub-connections-near]').map((ring) => `${ring.style.opacity} ${ring.parentElement.style.transform || 'none'}`);
    const [CALM, LIT] = ['0 none', '1 scale(1.04)'];
    const [allCalm, second] = [Array.from({ length: 6 }, () => CALM), [CALM, LIT, CALM, CALM, CALM, CALM]];
    /** A mouse or a finger comes or goes, and how strong the ring is in each frame from then on until the pictures look like `then`. */
    const point = async (type, then, pointerType = 'mouse') => {
      act(() => { part('from="memory"').dispatchEvent(Object.assign(new MouseEvent(type), { pointerType })); });
      const ring = [];
      for (let i = 0; i < 300 && (i < 4 || JSON.stringify(looks()) !== JSON.stringify(then)); i += 1) { await frame(); ring.push(Number(looks()[1].split(' ')[0])); }
      expect(looks()).toEqual(then);
      return ring.filter((opacity) => opacity > 0 && opacity < 1).length;
    };
    show('beside');
    expect(looks()).toEqual(allCalm);
    expect([await point('pointerenter', allCalm, 'touch'), await point('pointerenter', second), await point('pointerleave', allCalm)]).toEqual([0, 0, 0]);
    show('beside', { moves: true });
    expect(looks()).toEqual(allCalm);
    // A machine that is busy may leave out the frames on the way once.
    let onItsWay = 0;
    for (let i = 0; i < 5 && onItsWay === 0; i += 1) { onItsWay = await point('pointerenter', second); await point('pointerleave', allCalm); }
    expect(onItsWay).toBeGreaterThan(0);
    // The lit ring is the accent at its full strength, with its glow, over the picture's own, and no one is told of it.
    const ring = part('near');
    expect([ring.style.boxShadow, ring.style.position, ring.style.borderRadius, ring.getAttribute('aria-hidden'), ring.previousElementSibling.dataset.hubPlacePicture !== undefined]).toEqual([expect.stringMatching(/^inset 0 0 0 2px var\(--ft-[a-z-]+\), 0 0 30px rgba\(.+0\.28\)$/), 'absolute', '50%', 'true', true]);
  });

  it('the places of a group come one after the other, going on from the first and going back from the last, and soon all of them stand there', async () => {
    const frame = () => act(() => new Promise((r) => { requestAnimationFrame(r); }));
    /** In which frame each place has left where it came in, and how all of them stand within three seconds. They need about half of one. */
    const comeIn = async (kind) => {
      tap(`kind="${kind}"`);
      const els = all('[data-hub-connections-from]');
      const look = () => els.map((el) => `${el.style.transform} ${el.style.opacity}`);
      const [began, before, left] = [performance.now(), look(), els.map(() => null)];
      for (let i = 0; performance.now() - began < 3000 && look().some((one) => one !== 'none 1'); i += 1) { await frame(); look().forEach((one, n) => { if (left[n] === null && one !== before[n]) left[n] = i; }); }
      expect(look(), kind).toEqual(els.map(() => 'none 1'));
      return left;
    };
    const isUp = (left) => left.every((n, i) => i === 0 || left[i - 1] <= n);
    show('beside', { moves: true });
    // A machine that is busy may draw all of them in one frame once.
    let ways = [];
    for (let i = 0; i < 5 && ways.some((left) => left[0] !== left.at(-1)) === false; i += 1) ways = [await comeIn('chipmaking'), await comeIn('computers')];
    const [on, back] = ways;
    expect([isUp(on), isUp([...back].reverse())]).toEqual([true, true]);
    expect([on.at(-1) - on[0] >= 0, back[0] - back.at(-1) >= 0, on.at(-1) - on[0] + back[0] - back.at(-1) > 0]).toEqual([true, true, true]);
  }, 40_000);

  const lights = () => all('[data-hub-monitor-light]').map((el) => el.closest('[data-hub-connections-line]').dataset.hubConnectionsLine);

  it('a light runs along each line, along the lit one alone while a stop is open, and along none with reduced motion', () => {
    show('beside', { kept: at('chips'), moves: true });
    expect(new Set(lights())).toEqual(new Set(named('stop')));
    tap('stop="cars"');
    expect(new Set(lights())).toEqual(new Set(['cars']));
    show('beside', { kept: at('chips') });
    expect(lights()).toEqual([]);
  });

  it('no two lines\' lights set out together, and the lit one has two, by turns; in a map of another width each sets out anew, on the line as it is now', () => {
    const delays = () => f.delays.slice(-lights().length);
    show('beside', { kept: at('chips'), moves: true });
    expect([lights().length, new Set(delays()).size]).toEqual([11, 11]);
    const before = all('[data-hub-monitor-light]');
    layout.resize({ connectionsWidth: 1000 });
    expect([lights().length, all('[data-hub-monitor-light]').some((el) => before.includes(el))]).toEqual([11, false]);
    tap('stop="cars"');
    expect(delays()).toEqual([0, 0.95]);
  });

  /** Where a browser would have the pictures: the pressed one 70 px wide with its middle at 258, 469, and the one in the middle 132 px at 334, 257. */
  const places = () => {
    const before = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const box = (x, y, width) => ({ left: x - width / 2, top: y - width / 2, width, height: width });
      if (this.matches('[data-hub-connections-stop] [data-hub-place-picture], [data-hub-connections-from] [data-hub-place-picture]')) return box(258, 469, 70);
      return this.matches('[data-hub-connections-middle]') ? box(334, 257, 132) : before.call(this);
    });
  };
  it('after a step the picture comes from where it was pressed, and the stops out of the middle; with reduced motion all of it stands there at once', () => {
    places();
    const FROM_THERE = /^translateX\(-76px\) translateY\(212px\) scale\(0\.5303\d*\)$/;
    show('beside', { moves: true });
    tap('from="memory"');
    expect(part('middle').style.transform).toMatch(FROM_THERE);
    show('beside', { kept: at('chips'), moves: true });
    tap('stop="fast-links"');
    tap('walk');
    expect(part('middle').style.transform).toMatch(FROM_THERE);
    expect(all('[data-hub-connections-stop]').every((el) => Number(el.style.opacity) < 1 && el.style.transform.includes('scale(0.3)'))).toBe(true);
    show('beside', { kept: at('chips') });
    tap('stop="fast-links"');
    tap('walk');
    expect([part('middle').style.transform, ...all('[data-hub-connections-stop]').map((el) => el.style.transform)].every((transform) => transform === 'none')).toBe(true);
  });

  it('they come out of the middle as the tab is opened too, and with a phone\'s other group; a stop that is opened or closed moves none of the others', () => {
    const coming = () => all('[data-hub-connections-stop]').map((el) => el.style.transform.includes('scale(0.3)'));
    show('beside', { kept: at('chips'), moves: true });
    const before = all('[data-hub-connections-stop]');
    expect(coming()).toEqual(Array.from({ length: 11 }, () => true));
    tap('stop="cars"');
    expect(all('[data-hub-connections-stop]').every((el, i) => el === before[i])).toBe(true);
    show('phone', { kept: at('chips'), moves: true });
    tap('turn="boughtBy"');
    expect(coming()).toEqual([true, true, true]);
    // On a phone the two others go as this one is opened and are drawn anew as it is closed: they stand where they stood.
    tap('stop="cars"');
    tap('back');
    expect(coming().slice(0, 2)).toEqual([false, false]);
  });
});

it('every button is at least 44 px high, and none has a size of its own, which the app would take from it', () => {
  const heights = () => all('button').map((el) => [el.textContent.slice(0, 20), parseFloat(el.style.minHeight || el.style.height) || null]);
  for (const form of Object.keys(WIDTHS)) {
    show(form);
    for (const [name, height] of heights()) expect(height, `${form}: ${name}`).toBeGreaterThanOrEqual(44);
    expect(all('button').filter((el) => /\d/.test(el.style.fontSize))).toEqual([]);
    tap('from="chips"');
    tap('stop="testing-and-packaging"');
    for (const [name, height] of heights()) expect(height, `${form}: ${name}`).toBeGreaterThanOrEqual(44);
    expect(all('button').filter((el) => /\d/.test(el.style.fontSize))).toEqual([]);
  }
});
