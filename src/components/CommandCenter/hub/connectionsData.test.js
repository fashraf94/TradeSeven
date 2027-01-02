// src/components/CommandCenter/hub/connectionsData.test.js
//
// Connections — THE DATA THE TAB READS: its form, what the first screen makes of it, and where it comes from.
//   - The rows on the form run on both files: the real one (src/data/connectionsMap.js), and the sample the screens were built on and are tested with.
//     They hold no count of the real one, which may still lose or gain a row: the counts are the sample's (the plan thread's page of Jan 1, 2027).
//   - The last rows hold that the tab reads the real one, and that the sample is in nothing that ships.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as realFile from '../../../data/connectionsMap';
import { IDEA_PICTURES, PLACE_PICTURES } from '../../../data/ideaPictures';
import * as sample from '../__fixtures__/connectionsSample';
import { formatHubMarketDate } from './activityDates';
import { GROUPS, KINDS, MOST_OF_A_KIND, ROWS_TO_START, kindsOf, placeOf, rowsOf, startsOf } from './connectionsModel';

const FILES = [['the real file', realFile], ['the sample', sample]];

/** The longest texts the screens were measured with in a browser. A file that says more has to be looked at again. */
const MOST = { rowsOfAGroup: 4, sayWords: 13, factWords: 14, sourceLetters: 30, doesLetters: 40, smaller: 3, big: 4 };
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/**
 * The server's offered directions, their words by their ids, read from their file AS TEXT: their folder names each file that may import it,
 * and no file under src/ is one, a test included (offeredDirectionsImportGuard.test.js). A list that is not found leaves every id without words.
 */
const OFFERED = new Map([...readFileSync(path.join(SRC, '..', 'api', '_utils', 'offeredDirections', 'lines.js'), 'utf8')
  .matchAll(/^ {2}\['([a-z-]+)', '([^']+)'(?:, '[A-Z]+')+\],$/gm)].map(([, id, text]) => [id, text]));
const words = (text) => text.trim().split(/\s+/).length;
const isText = (value) => typeof value === 'string' && value.trim() === value && value !== '';

describe.each(FILES)('the form of %s', (_name, { PLACES, ...rest }) => {
  const rows = PLACES.flatMap((place) => GROUPS.flatMap((group) => place[group].map((row) => ({ ...row, on: place.id, group }))));

  it('has the two exports, and places with the same fields and a name, a picture and a text of their own', () => {
    expect(Object.keys(rest)).toEqual(['CONNECTIONS_READ_ON']);
    expect(formatHubMarketDate(rest.CONNECTIONS_READ_ON)).not.toBe('');
    expect(PLACES.length).toBeGreaterThan(0);
    for (const place of PLACES) expect(Object.keys(place), place.id).toEqual(['id', 'name', 'picture', 'direction', 'offeredId', 'needs', 'boughtBy', 'goesWith', 'smaller', 'big']);
    for (const field of ['id', 'name', 'picture', 'direction']) {
      expect(PLACES.every((place) => isText(place[field])), field).toBe(true);
      expect(new Set(PLACES.map((place) => place[field])).size, field).toBe(PLACES.length);
    }
  });

  it('each place\'s picture is one of the 54 or one of the eight, and all eight are used', () => {
    expect(PLACES.filter(({ picture }) => !IDEA_PICTURES[picture] && !PLACE_PICTURES[picture])).toEqual([]);
    expect(PLACES.map(({ picture }) => picture).filter((id) => PLACE_PICTURES[id]).sort()).toEqual(Object.keys(PLACE_PICTURES).sort());
  });

  it('an offered direction a place names is one the server has, with the same text', () => {
    const named = PLACES.filter(({ offeredId }) => offeredId !== null);
    expect(named.length).toBeGreaterThan(0);
    expect(named.map(({ offeredId }) => OFFERED.get(offeredId))).toEqual(named.map(({ direction }) => direction));
  });

  it('a row leads to another place of the file, no place stands twice on one map, and each row has its sentence and its source', () => {
    for (const row of rows) {
      const { on, group, ...own } = row;
      expect(Object.keys(own).sort(), `${on} ${group} ${row.to}`).toEqual(['day', 'fact', 'say', 'source', 'to', 'url']);
      expect(Object.values(own).every(isText), `${on} ${group} ${row.to}`).toBe(true);
      expect(placeOf(PLACES, row.to), `${on} ${group} ${row.to}`).not.toBeNull();
      expect(row.to).not.toBe(on);
      expect(formatHubMarketDate(row.day), row.day).not.toBe('');
      expect(row.url).toMatch(/^https:\/\/[^\s"<>]+$/);
    }
    for (const place of PLACES) {
      const all = GROUPS.flatMap((group) => place[group].map(({ to }) => to));
      expect(new Set(all).size, place.id).toBe(all.length);
    }
  });

  it('a company has its name and its ticker, a smaller one also its line, and none stands on both sides', () => {
    for (const { id, smaller, big } of PLACES) {
      for (const company of smaller) expect([Object.keys(company), Object.values(company).every(isText)], id).toEqual([['symbol', 'name', 'does'], true]);
      for (const company of big) expect([Object.keys(company), Object.values(company).every(isText)], id).toEqual([['symbol', 'name'], true]);
      const all = [...smaller, ...big].map(({ symbol }) => symbol);
      expect(new Set(all).size, id).toBe(all.length);
    }
  });

  it('every place is in exactly one group of the first screen, and no group has one that is not in the file', () => {
    const inGroups = KINDS.flatMap(({ places }) => places);
    expect([...inGroups].sort()).toEqual(PLACES.map(({ id }) => id).sort());
  });

  it('its groups show places to start from alone, each once; and one that does not show has none, or a name that is not approved', () => {
    const starts = startsOf(PLACES).map(({ id }) => id);
    const shown = kindsOf(PLACES);
    const its = shown.flatMap(({ places }) => places.map(({ id }) => id));
    expect(shown.length).toBeGreaterThan(0);
    expect([its.filter((id) => !starts.includes(id)), new Set(its).size]).toEqual([[], its.length]);
    for (const { id, places } of shown) expect([places.length > 0, places.length <= MOST_OF_A_KIND], id).toEqual([true, true]);
    for (const kind of KINDS.filter(({ id }) => !shown.some((one) => one.id === id))) expect(kind.isApproved && kind.places.some((id) => starts.includes(id)), kind.id).toBe(false);
  });

  it('nothing in it is longer than what the screens were measured with', () => {
    expect(PLACES.flatMap((place) => GROUPS.map((group) => place[group].length)).filter((n) => n > MOST.rowsOfAGroup)).toEqual([]);
    expect(rows.filter(({ say, fact, source }) => words(say) > MOST.sayWords || words(fact) > MOST.factWords || source.length > MOST.sourceLetters)).toEqual([]);
    expect(PLACES.filter(({ smaller, big }) => smaller.length > MOST.smaller || big.length > MOST.big).map(({ id }) => id)).toEqual([]);
    expect(PLACES.flatMap(({ smaller }) => smaller).filter(({ does }) => does.length > MOST.doesLetters)).toEqual([]);
  });
});

describe('the sample holds every case of a place to start from', () => {
  const { PLACES } = sample;
  const count = (id) => rowsOf(PLACES, id).length;

  it('28 places, and 14 of them name a direction the server offers', () => {
    expect([PLACES.length, PLACES.filter(({ offeredId }) => offeredId !== null).length]).toEqual([28, 14]);
  });

  it('six, six, five and four places show in the four groups; the fifth has three that could, and does not show', () => {
    expect(kindsOf(PLACES).map(({ id, places }) => [id, places.length])).toEqual([['computers', 6], ['chipmaking', 6], ['power', 5], ['materials', 4]]);
    expect(KINDS.at(-1).places.filter((id) => count(id) >= ROWS_TO_START)).toEqual(['cars', 'homes', 'home-internet']);
  });

  it('24 places have three rows or more and are there, in the file\'s order; two have two, one has one and one has none, and are not', () => {
    const left = PLACES.map(({ id }) => id).filter((id) => !startsOf(PLACES).some((place) => place.id === id));
    expect(startsOf(PLACES).map(({ id }) => id)).toEqual(PLACES.map(({ id }) => id).filter((id) => count(id) >= ROWS_TO_START));
    expect(startsOf(PLACES)).toHaveLength(24);
    expect(left.map((id) => [id, count(id)])).toEqual([['nuclear-fuel', 2], ['pipelines', 0], ['business-software', 2], ['hospitals', 1]]);
  });

  it('each of those with one or two is a stop on the map of a place a player can start from', () => {
    const reached = startsOf(PLACES).flatMap(({ id }) => rowsOf(PLACES, id).map(({ to }) => to));
    for (const id of ['nuclear-fuel', 'business-software', 'hospitals']) expect(reached, id).toContain(id);
  });

  it('the place with none is on no map: one row leads to it, Natural gas\'s, and that one is left out', () => {
    const inFile = PLACES.flatMap(({ id, ...place }) => GROUPS.flatMap((group) => place[group].filter(({ to }) => to === 'pipelines').map(() => id)));
    expect(inFile).toEqual(['natural-gas']);
    expect(PLACES.flatMap(({ id }) => rowsOf(PLACES, id)).filter(({ to }) => to === 'pipelines')).toEqual([]);
    expect([placeOf(PLACES, 'natural-gas').needs.length, rowsOf(PLACES, 'natural-gas').filter(({ group }) => group === 'needs').length]).toEqual([2, 1]);
  });
});

describe('where the tab\'s data comes from', () => {
  const shipped = readdirSync(SRC, { recursive: true }).map((name) => name.split(path.sep).join('/'))
    .filter((name) => /\.jsx?$/.test(name) && !/\.test\.jsx?$/.test(name) && !/(?:^|\/)__\w+__\//.test(name));
  // Taken by its path in quotes, whatever takes it: an import, an import(), a glob. A comment that names it takes nothing.
  const takers = (file) => shipped.filter((name) => new RegExp(`['"\`][^'"\`\\n]*/${file}(?:\\.js)?['"\`]`).test(readFileSync(path.join(SRC, name), 'utf8')));
  const [real, made] = [takers('connectionsMap'), takers('connectionsSample')];

  it('one file reads it, and hands it on', () => {
    expect(shipped.length).toBeGreaterThan(500);
    expect([...real, ...made]).toEqual(['components/CommandCenter/sections/Connections.jsx']);
  });

  it('the tab reads src/data/connectionsMap.js, and no file that ships takes a sample', () => {
    expect({ readsTheRealFile: real, takesTheSample: made }).toEqual({ readsTheRealFile: ['components/CommandCenter/sections/Connections.jsx'], takesTheSample: [] });
  });
});
