// @vitest-environment jsdom
//
// src/components/CommandCenter/Connections.jsdom.test.jsx
//
// Connections — THE SCREENS (sections/ConnectionsView.jsx) on their own, over the sample's places and over made-up ones, in each of the three forms: what
// a player can start from, a place with what is tied to it, a stop opened and closed, the walk, a phone's groups, the focus and the keys, and what is
// said about every place and every stop of the sample. One row draws them as they ship, with the real file (sections/Connections.jsx). How they are held by
// the hub, and the way into the box on Plans, are ConnectionsTab.jsdom.test.jsx's and CommandCenterHub.connections.jsdom.test.jsx's. Where things stand is
// hub/connectionsSlots.test.js's, and what they look like was measured in a browser.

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
import { rowsOf, startsOf } from './hub/connectionsModel';
import { formOf } from './hub/connectionsSlots';
import { PLACES as REAL } from '../../data/connectionsMap';
import { PLACES } from './__fixtures__/connectionsSample';
import { click, installFakeLayout, mount, press } from './__fixtures__/hubTestKit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WIDTHS = { beside: 932, under: 786, phone: 362 };
const GROUPS = { needs: 'What this needs', boughtBy: 'Who buys this', goesWith: 'What goes with this' };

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
const at = (...way) => ({ current: { way, open: null, group: null, seen: [...way] } });
/** Where a name stands, by the picture it belongs to. */
const standsAt = ({ style: { right, left, top } }) => (right.startsWith('calc(100%') ? 'left of it' : left.startsWith('calc(100%') ? 'right of it' : top.startsWith('calc(100%') ? 'under it' : 'elsewhere');
/** What is open, by the stop's own button. */
const open = () => all('[data-hub-connections-stop][aria-pressed="true"]').map((el) => el.dataset.hubConnectionsStop);

describe('the first screen: a place to start', () => {
  const NAMES = ['Chips', 'Chip-making machines', 'Testing and packaging', 'Materials and gases', 'Design software', 'Memory', 'Fast links', 'Cooling', 'Power plants', 'Cars', 'Phones', 'Data centers', 'Chip factories', 'Machine parts', 'Grid equipment', 'Power lines', 'Building crews', 'Heavy machines', 'Copper', 'Natural gas', 'Water', 'Factory robots', 'Homes', 'Home internet'];

  it.each([['beside', 8], ['under', 4], ['phone', 3]])('%s: the 24 places with three rows or more, in the file\'s order, %i in a row; that four are left out is not said', (form, inARow) => {
    show(form);
    expect(part('first').textContent).toBe(['Pick a place to start', 'See what is tied to it, one step at a time.', ...NAMES].join(''));
    expect(all('[data-hub-connections-from]').map((el) => [el.tagName, el.textContent])).toEqual(NAMES.map((name) => ['BUTTON', name]));
    expect(part('from').parentElement.style.gridTemplateColumns).toBe(`repeat(${inARow}, minmax(0, 1fr))`);
    expect([q('h2').textContent, all('[data-hub-place-picture]').length, part('way'), part('map')]).toEqual(['Pick a place to start', 24, null, null]);
  });

  it('a press on one puts it in the middle, and its name has the focus; nothing else happens', () => {
    show('beside');
    tap('from="memory"');
    expect([named('middle'), named('to'), part('first'), focused(), part('heading').textContent]).toEqual([['memory'], ['memory'], null, 'heading', 'Memory']);
    expect([did, open()]).toEqual([{ directions: [], companies: [] }, []]);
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

  it('a step brings the walk into view, with what stands over it, and "All places" the first heading; the focus goes there without moving the page itself', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    show('phone', { above: 56 });
    tap('from="chips"');
    expect([scrolls, part('way').style.scrollMarginTop]).toEqual([[['hubConnectionsWay', 'nearest', 'instant']], '56px']);
    tap('stop="design-software"');
    tap('walk');
    tap('to="chips"');
    tap('all');
    expect(scrolls.slice(1)).toEqual([['hubConnectionsWay', 'start', 'instant'], ['hubConnectionsWay', 'nearest', 'instant'], ['hubConnectionsWay', 'nearest', 'instant'], ['hubConnectionsTitle', 'nearest', 'instant']]);
    expect(focus.mock.calls.map(([how]) => how?.preventScroll)).toEqual([true, true, true, true, true]);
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
    expect([named('to'), named('middle'), focused(), kept.current]).toEqual([['chips', 'cooling'], ['cooling'], 'heading', { way: ['chips', 'cooling'], open: null, group: null, seen: ['chips', 'cooling', 'data-centers', 'power-plants'] }]);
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
    expect([part('first') !== null, focused(), part('way'), kept.current]).toEqual([true, 'title', null, { way: [], open: null, group: null, seen: ['chips', 'cooling'] }]);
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
  it('the screens have the real file: its own places to start from, and a stop says that file\'s sentence and its fact', () => {
    layout.state.connectionsWidth = WIDTHS.beside;
    view = mount(<Connections kept={{ current: null }} onDirection={() => {}} onCompany={() => {}} reducedMotion />);
    const starts = startsOf(REAL);
    expect(starts.length).toBeGreaterThan(0);
    expect(all('[data-hub-connections-from]').map((el) => el.textContent)).toEqual(starts.map(({ name }) => name));
    const [place] = starts;
    const [row] = rowsOf(REAL, place.id);
    tap(`from="${place.id}"`);
    tap(`stop="${row.to}"`);
    expect(lines()).toContain(row.say);
    expect(lines().filter((line) => line.startsWith(`${row.fact} ${row.source}, `))).toHaveLength(1);
  });
});

describe('motion', () => {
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
      if (this.matches('[data-hub-connections-stop] [data-hub-place-picture]')) return box(258, 469, 70);
      return this.matches('[data-hub-connections-middle]') ? box(334, 257, 132) : before.call(this);
    });
  };
  it('after a step the picture comes from where it was pressed, and the stops out of the middle; with reduced motion all of it stands there at once', () => {
    places();
    show('beside', { kept: at('chips'), moves: true });
    tap('stop="fast-links"');
    tap('walk');
    expect(part('middle').style.transform).toMatch(/^translateX\(-76px\) translateY\(212px\) scale\(0\.5303\d*\)$/);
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
    tap('from="chips"');
    tap('stop="testing-and-packaging"');
    for (const [name, height] of heights()) expect(height, `${form}: ${name}`).toBeGreaterThanOrEqual(44);
    expect(all('button').filter((el) => /\d/.test(el.style.fontSize))).toEqual([]);
  }
});
