// src/components/CommandCenter/hub/replayDrawings.test.js
//
// Monitoring in tabs, the replay — where each thing stands on its chart and beside it (replayDrawings.js), on the server's own answers and at
// every width the open row can have. What is held here is what a person would see go wrong: a candle or a line outside the chart, a word on
// another, a level on the wrong side of a price, a chip over the next one. Whether real letters fit is measured in a browser.

import { describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ next: null }));
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => net.next }));

import * as service from '../../../services/directionPlansService';
import { readWorlds } from '../__fixtures__/monitoringWorlds';
import { formOf, widthOf } from './monitorDrawings';
import { followedDayOf } from './monitorModel';
import { edgeWordsOf, followWordOf, ladderOf, levelsOn, namesOn, REPLAY_LEAST, replayPlacesOf, roomOf, wordSizeOf } from './replayDrawings';
import { replayOf, VIEW, viewsOf } from './replayModel';

const { worlds: W } = await readWorlds(service, net);
const REPLAYED = Object.keys(W).filter((name) => W[name].replay);
const FORMS = [292, 332, 362, 388, 560, 692, 759, 760, 772, 776, 923, 924, 932, 1124].map(formOf);
const modelOf = (name, change = (r) => r) => {
  const { panel, replay } = W[name];
  return replayOf({ replay: change(structuredClone(replay)), price: panel.price, pattern: panel.pattern?.now ?? null, followed: followedDayOf(panel), stock: 'Quanta Services' });
};
const MODELS = REPLAYED.map((name) => [name, modelOf(name)]);
const DRAWN = MODELS.filter(([, model]) => model.days.length > 0);
const inside = (v) => v >= 0 && v <= 1000;
/** A word of the chart, as wide as it can be. */
const wide = (text, form) => widthOf(text, wordSizeOf(form)) + 8;

describe('the chart', () => {
  it.each(DRAWN)('%s: every candle, both lines and every level stand inside it, the days from left to right and a higher price higher', (_name, model) => {
    for (const form of FORMS) {
      const places = replayPlacesOf(model, form);
      const candles = [...places.before.candles, ...places.since.candles];
      expect(candles).toHaveLength(model.days.length - places.from);
      for (const [i, one] of candles.entries()) {
        const day = model.days[places.from + i];
        expect([one.x, one.high, one.low, one.top, one.top + one.tall].filter((v) => !inside(v)), `${form.width} ${day.date}`).toEqual([]);
        expect(one.high <= one.top && one.top + one.tall <= one.low + 3, day.date).toBe(true);
        expect(one.tone).toBe(day.close >= day.open ? 'pos' : 'neg');
        if (i > 0) expect(one.x).toBeGreaterThan(candles[i - 1].x);
      }
      for (const point of [...places.fast, ...places.slow].filter(Boolean)) expect(point.filter((v) => !inside(v)), `${form.width}`).toEqual([]);
      const { close, sma20, sma50, stop, target } = model.now;
      for (const { value } of [...model.levels, close, sma20, sma50, stop, target].filter((one) => typeof one?.value === 'number')) expect(inside(places.y(value)), `${value}`).toBe(true);
      expect(places.y(10)).toBeLessThan(places.y(9));
    }
  });
  it.each(DRAWN)('%s: the days end where the words at the right edge begin, with a week of room at the least', (_name, model) => {
    for (const form of FORMS) {
      const places = replayPlacesOf(model, form);
      const room = roomOf(model, form, VIEW.NOW, null);
      const step = places.x(1) - places.x(0);
      const words = edgeWordsOf(model, places, { view: VIEW.NOW, step: 0 }, room).filter((one) => one.id !== 'now');
      const longest = Math.max(0, ...words.map((one) => wide(one.text, form) + (1000 - one.x) * room.width / 1000));
      expect(places.last + step / 2, `${form.width}`).toBeLessThanOrEqual(1000 - (longest / room.width) * 1000 + 0.1);
      // Tonight's own word fits after its dot too.
      expect((1000 - places.last) * room.width / 1000, `${form.width}`).toBeGreaterThan(13 + wide('Now', form));
      expect((1000 - places.last) / step).toBeGreaterThan(5);
    }
  });
  it('up to the follow it has thirty days on a phone and forty-six on a wide row, the follow\'s own among them; one alone where none was kept', () => {
    const counts = (name) => [362, 932].map((width) => { const places = replayPlacesOf(modelOf(name), formOf(width)); return [places.before.candles.length, places.since.candles.length]; });
    expect([counts('quiet'), counts('weeks'), counts('replay_not_kept')]).toEqual([[[30, 5], [46, 5]], [[30, 24], [46, 24]], [[1, 5], [1, 5]]]);
  });
  it('the lines of the averages are the first night\'s picture\'s, and end with it: none is worked out for a day since', () => {
    const model = modelOf('weeks');
    const places = replayPlacesOf(model, formOf(932));
    expect([places.fast.length, places.slow.length, places.fast.at(-1)[0], places.slow.at(-1)[0]]).toEqual([46, 46, places.follow, places.follow]);
    expect(places.fast.at(-1)[1]).toBe(places.y(model.averages.at(-1).sma20));
    const bare = replayPlacesOf(modelOf('replay_not_kept'), formOf(932));
    expect([bare.fast, bare.slow]).toEqual([[], []]);
  });
  it('without one day there is no chart', () => expect(MODELS.filter(([, model]) => replayPlacesOf(model, formOf(362)) === null).map(([name]) => name).sort()).toEqual(MODELS.filter(([, model]) => model.days.length === 0).map(([name]) => name).sort()));
  it('one day at one price still has a chart', () => {
    const flat = { date: '2026-12-22', open: 10, high: 10, low: 10, close: 10 };
    const places = replayPlacesOf({ ...modelOf('price_split_since'), days: [flat], follow: 0 }, formOf(362));
    expect([places.y(10), places.since.candles, places.before.candles.length].flat().every((v) => typeof v === 'number' && Number.isFinite(v))).toBe(true);
  });
});

describe('the stop and the target on it', () => {
  it('on the first night only once the last step is lit, and only when that step holds; after it tonight\'s own', () => {
    const [whole, part] = [modelOf('quiet'), modelOf('replay_part')];
    const on = (model, moment) => { const { target, stop } = levelsOn(model, moment); return [target?.text ?? null, stop?.text ?? null]; };
    expect([-1, 0, 4].map((step) => on(whole, { view: VIEW.THEN, step }))).toEqual([[null, null], [null, null], [null, null]]);
    expect(on(whole, { view: VIEW.THEN, step: 5 })).toEqual(['$450.84', '$416.96']);
    expect([on(part, { view: VIEW.THEN, step: 2 }), on(part, { view: VIEW.NOW, step: 2 })]).toEqual([[null, null], [null, null]]);
    expect([VIEW.NOW, VIEW.NEXT].map((view) => on(whole, { view, step: 5 }))).toEqual([['$450.84', '$416.96'], ['$450.84', '$416.96']]);
    // The Diversifier that came in without a target has a stop alone.
    expect(on(modelOf('diversifier_no_target'), { view: VIEW.NOW, step: 4 })).toEqual([null, '$91.65']);
  });
});

describe('the words over it', () => {
  it.each(DRAWN)('%s: at the right edge none stands on another nor outside, in the least chart and in any taller one', (_name, model) => {
    for (const form of FORMS) {
      const places = replayPlacesOf(model, form);
      for (const view of viewsOf(model)) {
        const room = roomOf(model, form, view, ladderOf(model, places, form));
        const words = edgeWordsOf(model, places, { view, step: model.steps.length - 1 }, room);
        if (view === VIEW.NEXT) { expect(words).toEqual([]); continue; }
        for (const height of [room.height, room.height + 17, room.height * 1.5, room.height * 2.2]) {
          const at = words.map((one) => (one.y / 1000) * height + one.by);
          at.forEach((v, i) => {
            expect(v, `${form.width} ${view} ${height} ${words[i].text}`).toBeGreaterThanOrEqual(7.49);
            expect(v, `${form.width} ${view} ${height} ${words[i].text}`).toBeLessThanOrEqual(height - 7.49);
            if (i > 0) expect(v - at[i - 1], `${form.width} ${view} ${height}: ${words[i - 1].text}, ${words[i].text}`).toBeGreaterThanOrEqual(15.99);
          });
        }
      }
    }
  });
  it('the target\'s word is over its line and the stop\'s under it; on their other side once the price has passed them', () => {
    const by = (name, id) => { const model = modelOf(name); const places = replayPlacesOf(model, formOf(1124)); return edgeWordsOf(model, places, { view: VIEW.NOW, step: 5 }, { width: 500, height: 4000 }).find((one) => one.id === id)?.by; };
    expect([by('quiet', 'target'), by('quiet', 'stop'), by('replay_reached', 'target'), by('replay_broken', 'stop')]).toEqual([-10, 10, 10, -10]);
  });
  it('tonight\'s price and two averages are named on the second view alone, with the server\'s text for a level and the short names for an average', () => {
    const model = modelOf('quiet');
    const places = replayPlacesOf(model, formOf(932));
    const words = (view) => edgeWordsOf(model, places, { view, step: 5 }, roomOf(model, formOf(932), view, ladderOf(model, places, formOf(932)))).map((one) => one.text);
    expect([words(VIEW.THEN), words(VIEW.NOW), words(VIEW.NEXT)]).toEqual([['Target $450.84', 'Stop $416.96'], ['Target $450.84', 'Now', '20-day', 'Stop $416.96', '50-day'], []]);
    // A number of tonight that could not be read has neither a word nor a mark.
    const some = modelOf('diversifier_some_unknown');
    expect(edgeWordsOf(some, replayPlacesOf(some, formOf(932)), { view: VIEW.NOW, step: 4 }, { width: 500, height: 212 }).map((one) => one.id)).toEqual(['target', 'now', 'sma50', 'stop']);
  });
  it.each(DRAWN)('%s: the follow\'s word stands beside its line, inside the chart and off the averages\' names', (_name, model) => {
    for (const form of FORMS) {
      const places = replayPlacesOf(model, form);
      for (const view of viewsOf(model)) {
        const room = roomOf(model, form, view, ladderOf(model, places, form));
        const at = `${form.width} ${view}`;
        const px = (v) => (v / 1000) * room.width;
        const { word, day, isLow, left, right } = followWordOf(model, places, form, view, room);
        const own = wide(word, form) + (day ? widthOf(day, wordSizeOf(form)) + 6 : 0);
        const [from, to] = right === null ? [px(left), px(left) + own] : [px(right) - own, px(right)];
        expect([left, right].filter((v) => v === null), at).toHaveLength(1);
        expect(from, at).toBeGreaterThanOrEqual(-0.1);
        expect(to, at).toBeLessThanOrEqual(room.width + 0.1);
        const line = px(places.follow);
        // Over its own line only where neither side has the room.
        if (from < line && to > line) expect(Math.max(line, room.width - line) - 7, at).toBeLessThan(own);
        const names = namesOn(model, form, view);
        if (names && !isLow) expect(from, at).toBeGreaterThanOrEqual(names.width);
      }
    }
  });
  it('the averages have their names in full on a wide row and short on a narrower one; none where their lines are not drawn, nor beside a phone\'s levels', () => {
    const names = (name, width, view) => namesOn(modelOf(name), formOf(width), view)?.names ?? null;
    expect([names('quiet', 932, VIEW.THEN), names('quiet', 772, VIEW.NEXT), names('quiet', 362, VIEW.NOW), names('quiet', 362, VIEW.NEXT), names('replay_not_kept', 932, VIEW.NOW)])
      .toEqual([['20-day average', '50-day average'], ['20-day', '50-day'], ['20-day', '50-day'], null, null]);
  });
});

describe('the ladder', () => {
  it.each(MODELS)('%s: the highest price first, tonight\'s among them; no chip on another, on the report or outside; the names and the prices fit', (_name, model) => {
    for (const form of FORMS) {
      const places = replayPlacesOf(model, form);
      const { rows, report, chip, width, wire } = ladderOf(model, places, form);
      const px = (part) => (part / 100) * REPLAY_LEAST;
      const at = rows.map((row) => px(row.at));
      const label = `${form.width}`;
      expect(rows.map((row) => row.value), label).toEqual([...rows.map((row) => row.value)].sort((a, b) => b - a));
      expect(rows.filter((row) => row.code === 'now').length, label).toBe(model.now.close.value === null ? 0 : 1);
      expect([...rows.filter((row) => row.code !== 'now').map((row) => row.code), ...(report ? ['report'] : [])], label).toEqual(model.levels.map((level) => level.code));
      at.forEach((v, i) => {
        expect(v - chip / 2, label).toBeGreaterThanOrEqual(0);
        if (i > 0) expect(v - at[i - 1], label).toBeGreaterThanOrEqual(chip + 3.9);
      });
      // Its last chip ends before the report, which stands at the foot.
      if (at.length > 0) expect(at.at(-1) + chip / 2, label).toBeLessThanOrEqual(REPLAY_LEAST - (report ? chip + 3.9 : 0));
      const across = places === null ? form.picture : width;
      for (const row of [...rows, report].filter(Boolean)) expect(widthOf(row.name, 12) + widthOf(row.text, 12) + wire + 44, `${label} ${row.name}`).toBeLessThanOrEqual(across + 0.01);
      // The chart beside it keeps a real part of the row: two fifths of it on the narrowest phone, once the names have their room.
      if (places) expect(form.picture - width, label).toBeGreaterThanOrEqual(105);
    }
  });
  it('a chip is as near to its own price as its neighbors let it be', () => {
    const { rows } = ladderOf(modelOf('quiet'), replayPlacesOf(modelOf('quiet'), formOf(932)), formOf(932));
    // Tonight's price and the 20-day average are close to each other, so the three above share the way they give.
    const off = rows.map((row) => row.at - row.y);
    expect(off[0]).toBeLessThan(0);
    expect(off.at(-1)).toBeGreaterThan(0);
  });
  it('the names stand in full on a wide row and where there is no chart, and short beside a phone\'s chart', () => {
    const names = (name, width) => { const model = modelOf(name); const { rows, report } = ladderOf(model, replayPlacesOf(model, formOf(width)), formOf(width)); return [...rows.map((row) => row.name), report?.name]; };
    expect(names('quiet', 932)).toEqual(['Target', 'Now', '20-day average', 'Stop', '50-day average', 'Quanta Services\' report']);
    expect(names('quiet', 362)).toEqual(['Target', 'Now', '20-day', 'Stop', '50-day', 'Report']);
    expect(names('replay_too_long_ago', 292)).toEqual(['20-session high', 'Now', '20-day average', '50-day average', 'Quanta Services\' report']);
  });
  it('beside a phone\'s chart the chips have the room their names and prices take in Inter, the widest font a player can have', () => {
    // Measured in Edge on Dec 28, 2026, at 12 px: a name at the weight 500, a price at 700 with digits of one width.
    const NAMES = { target: 36.8, now: 26.5, sma20: 44.3, sma50: 44.3, stop: 26.4, high20: 26.6, report: 38.3 };
    const priceWide = (text) => [...text].reduce((sum, one) => sum + (/[0-9$]/.test(one) ? 7.95 : 3.6), 0);
    // The chip's own: its two edges and sides, its mark, and the air on both sides of the name.
    const OWN = 2 + 5 + 18 + 5 + 5 + 7;
    let seen = 0;
    for (const [name, model] of MODELS) for (const width of [292, 332, 362, 388]) {
      const places = replayPlacesOf(model, formOf(width));
      if (places === null) continue;
      const { rows, report, wire, width: has } = ladderOf(model, places, formOf(width));
      for (const row of rows) { expect(NAMES[row.code] + priceWide(row.text) + OWN, `${name}, ${width}: ${row.name} ${row.text}`).toBeLessThanOrEqual(has - wire); seen += 1; }
      if (report) expect(NAMES.report + 41 + OWN, `${name}, ${width}: ${report.name} ${report.text}`).toBeLessThanOrEqual(has - wire);
    }
    expect(seen).toBeGreaterThan(100);
  });
});
