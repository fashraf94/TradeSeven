// @vitest-environment node
//
// src/components/IdeaPage/ideaPageModel.test.js
//
// THE IDEA'S PAGE, slice I1 — the page's pure model against the twelve sample views (spec V1.1 with Amendments A and B).
// The build prompt's test rows 1 to 7 and 10 live here. Rows 8 and 9 test the sample files themselves, so they live
// beside the files' builder (scripts/idea-page/build-sample-views.test.js), the one file of the slice that reads api/.
//
// Plain words only in this file, in names, strings and comments alike (spec RP-16): the app's style scanner reads it.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
// THE DEPENDENCY-SURFACE GUARD (BUILD_RULES §4). The Practice Field's server tests will import this module to check
// their own view. This import, by the module's real path in the Node environment, is the guard: if a browser-only
// dependency ever enters the module's import graph, this file fails to load. Never mock it.
import {
  IDEA_VIEW_VERSION, CHART_BOX, MAX_PINS, checkIdeaView, readIdeaView, chartGeometry, pinGeometry, openingPin,
  nightOf, lastNight, repeatsLastNight,
} from './ideaPageModel.js';
import { markedView } from './__fixtures__/markedView.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, '__fixtures__');
const FILES = readdirSync(FIXTURES).filter((f) => /^ideaView\.\d{2}\..+\.json$/.test(f)).sort();
const textOf = (file) => readFileSync(path.join(FIXTURES, file), 'utf8');
const fileOf = (n) => FILES.find((f) => f.startsWith(`ideaView.${String(n).padStart(2, '0')}.`));
/** A fresh copy of sample n, safe to change. */
const sample = (n) => JSON.parse(textOf(fileOf(n)));
const planted = (n, plant) => { const v = sample(n); plant(v); return v; };

/** Every string and every number a value holds, keys aside. */
function leaves(value, out = { strings: [], numbers: [] }) {
  if (typeof value === 'string') out.strings.push(value);
  else if (typeof value === 'number') out.numbers.push(value);
  else if (Array.isArray(value)) for (const x of value) leaves(x, out);
  else if (value !== null && typeof value === 'object') for (const x of Object.values(value)) leaves(x, out);
  return out;
}

describe('the samples on disk', () => {
  it('there are twelve, numbered 01 to 12 in order', () => {
    expect(FILES.map((f) => f.slice(9, 11))).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
  });
  it('the module reads version 1 and sends at most five pins', () => {
    expect(IDEA_VIEW_VERSION).toBe(1);
    expect(MAX_PINS).toBe(5);
  });
});

// ── ROW 1 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('row 1: every sample passes the checker, but sample 12', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])('sample %i passes with no problem', (n) => {
    expect(checkIdeaView(sample(n))).toEqual({ ok: true, problems: [] });
  });
  it('sample 12 fails in the one part it was made to break, the first mark\'s colour, and nowhere else', () => {
    expect(checkIdeaView(sample(12))).toEqual({ ok: false, problems: [{ path: 'soFar.gainOrLoss.dir', rule: 'C-6' }] });
  });
});

// ── ROW 2 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Each row plants one defect in a sample. `only`: the defect is the view's one problem; otherwise the row expects its
// rule at its path among others the same defect brings.

const del = (o, k) => { delete o[k]; };
/** Sample 10 with its five pins all sales: a count of more shakes, and no shake pin shown (RP-8: sales come first). */
const fiveSales = (v) => {
  v.pins = v.pins.map((p) => ({ kind: 'sold_at_line', from: p.from, to: p.to, fact: 'A sale', night: p.night }));
  v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }];
};
/**
 * A view whose newest night trails the chart's last point by one session, still rising (C-20): the night before the
 * newest goes, and the newest takes the session before the last point's. Sample 1's nights are one a session, and its
 * one pin's night is earlier, so nothing else moves.
 */
const trailNewest = (v) => {
  const last = v.chart.points[v.chart.points.length - 1].i;
  v.nights.splice(v.nights.length - 2, 1);
  v.nights[v.nights.length - 1].i = last - 1;
};
const DEFECTS = [
  // C-1, C-2: the base
  { rule: 'C-1', at: 'version', n: 1, why: 'version 2', only: true, plant: (v) => { v.version = 2; } },
  { rule: 'C-1', at: 'version', n: 1, why: 'version as words', only: true, plant: (v) => { v.version = '1'; } },
  { rule: 'C-2', at: 'state', n: 1, why: 'a state not of the four', only: true, plant: (v) => { v.state = 'open'; } },
  { rule: 'C-2', at: 'state', n: 1, why: 'no state', only: true, plant: (v) => del(v, 'state') },
  // C-2, as Amendment B files the thesis's heading (IB-6): a bad one drops the thesis part alone, not the view
  { rule: 'C-2', at: 'thesis.label', n: 1, why: 'a thesis with no heading (IB-6)', only: true, plant: (v) => del(v.thesis, 'label') },
  { rule: 'C-2', at: 'thesis.label', n: 9, why: 'an empty heading', only: true, plant: (v) => { v.thesis.label = ''; } },
  { rule: 'C-2', at: 'thesis.label', n: 6, why: 'a heading of null before the first close', only: true, plant: (v) => { v.thesis.label = null; } },
  { rule: 'C-2', at: 'thesis.label', n: 7, why: 'a heading that is a number', only: true, plant: (v) => { v.thesis.label = 1; } },
  // C-3: slot and place
  { rule: 'C-3', at: 'slot', n: 1, why: 'a slot not of the book', only: true, plant: (v) => { v.slot = 'weekly'; } },
  { rule: 'C-3', at: 'place', n: 1, why: 'place 0', only: true, plant: (v) => { v.place = 0; } },
  { rule: 'C-3', at: 'place', n: 1, why: 'place 1.5', only: true, plant: (v) => { v.place = 1.5; } },
  { rule: 'C-3', at: 'place', n: 1, why: 'place as words', only: true, plant: (v) => { v.place = '1'; } },
  { rule: 'C-3', at: 'place', n: 1, why: 'place 2, where version 1 is always 1', only: true, plant: (v) => { v.place = 2; } },
  // C-4: the head's words, the desk, the thesis's own fields
  { rule: 'C-4', at: 'slotLabel', n: 1, why: 'an empty slot label', only: true, plant: (v) => { v.slotLabel = ''; } },
  { rule: 'C-4', at: 'deskName', n: 1, why: 'no desk name', only: true, plant: (v) => del(v, 'deskName') },
  { rule: 'C-4', at: 'kind', n: 1, why: 'a kind that is a number', only: true, plant: (v) => { v.kind = 7; } },
  { rule: 'C-4', at: 'subject', n: 1, why: 'an empty subject', only: true, plant: (v) => { v.subject = ''; } },
  { rule: 'C-4', at: 'namesText', n: 1, why: 'an empty names line', only: true, plant: (v) => { v.namesText = ''; } },
  { rule: 'C-4', at: 'desk', n: 1, why: 'an empty desk key', only: true, plant: (v) => { v.desk = ''; } },
  { rule: 'C-4', at: 'thesis', n: 1, why: 'a thesis that is null', only: true, plant: (v) => { v.thesis = null; } },
  { rule: 'C-4', at: 'thesis.text', n: 1, why: 'an empty thesis', only: true, plant: (v) => { v.thesis.text = ''; } },
  { rule: 'C-4', at: 'thesis.byline', n: 1, why: 'a byline that is a number', only: true, plant: (v) => { v.thesis.byline = 5; } },
  { rule: 'C-4', at: 'thesis.date', n: 1, why: 'an empty date', only: true, plant: (v) => { v.thesis.date = ''; } },
  { rule: 'C-4', at: 'thesis.byline', n: 1, why: 'no byline field at all, where it is null', only: true, plant: (v) => del(v.thesis, 'byline') },
  // C-5: each later thesis part
  { rule: 'C-5', at: 'thesis.question.text', n: 9, why: 'a part with no words', only: true, plant: (v) => { v.thesis.question.text = ''; } },
  { rule: 'C-5', at: 'thesis.riskLimit.label', n: 9, why: 'a part with no label', only: true, plant: (v) => del(v.thesis.riskLimit, 'label') },
  { rule: 'C-5', at: 'thesis.observation', n: 9, why: 'a part sent as bare words', only: true, plant: (v) => { v.thesis.observation = 'What it saw'; } },
  // C-6: the first mark
  { rule: 'C-6', at: 'soFar', n: 6, why: 'a first mark before the first close', only: true, plant: (v) => { v.soFar = sample(1).soFar; } },
  { rule: 'C-6', at: 'soFar', n: 1, why: 'no first mark while holding', only: true, plant: (v) => del(v, 'soFar') },
  { rule: 'C-6', at: 'soFar', n: 1, why: 'the figures and the waiting form at once', only: true, plant: (v) => { v.soFar.waiting = 'Waiting'; } },
  { rule: 'C-6', at: 'soFar.waiting', n: 5, why: 'an empty reason', only: true, plant: (v) => { v.soFar.waiting = ''; } },
  { rule: 'C-6', at: 'soFar.label', n: 1, why: 'an empty label', only: true, plant: (v) => { v.soFar.label = ''; } },
  { rule: 'C-6', at: 'soFar.gainOrLoss.sub', n: 1, why: 'no amount under the percent', only: true, plant: (v) => del(v.soFar.gainOrLoss, 'sub') },
  { rule: 'C-6', at: 'soFar.against.dir', n: 1, why: 'a colour sent as words', only: true, plant: (v) => { v.soFar.against.dir = '1'; } },
  { rule: 'C-6', at: 'soFar.against.text', n: 1, why: 'an empty percent', only: true, plant: (v) => { v.soFar.against.text = ''; } },
  { rule: 'C-6', at: 'soFar', n: 5, why: 'the figures while the last close is not final (RP-6)', only: true, plant: (v) => { v.soFar = sample(1).soFar; } },
  { rule: 'C-6', at: 'soFar', n: 5, why: 'the waiting form beside 1 figure', only: true, plant: (v) => { v.soFar.gainOrLoss = sample(1).soFar.gainOrLoss; } },
  { rule: 'C-6', at: 'soFar.gainOrLoss', n: 1, why: 'a figure that is null', only: true, plant: (v) => { v.soFar.gainOrLoss = null; } },
  { rule: 'C-6', at: 'soFar', n: 6, why: 'a first mark of null before the first close, where it is absent', only: true, plant: (v) => { v.soFar = null; } },
  { rule: 'C-6', at: 'soFar', n: 9, why: 'the figures while a delisting leaves the last close not final', only: true, plant: (v) => { v.soFar = sample(1).soFar; } },
  // C-7: the second mark
  { rule: 'C-7', at: 'shakesLive', n: 1, why: 'shakesLive sent as words', only: false, plant: (v) => { v.shakesLive = 'yes'; } },
  { rule: 'C-7', at: 'held', n: 4, why: 'a second mark while shakes are not live', only: true, plant: (v) => { v.held = { text: 'Not shaken yet', form: 'none' }; } },
  { rule: 'C-7', at: 'held', n: 6, why: 'a second mark before the first close', only: true, plant: (v) => { v.held = { text: 'Not shaken yet', form: 'none' }; } },
  { rule: 'C-7', at: 'held', n: 1, why: 'no second mark while shakes are live', only: true, plant: (v) => { v.held = null; } },
  { rule: 'C-7', at: 'held.form', n: 1, why: 'a form not of the two', only: true, plant: (v) => { v.held.form = 'calm'; } },
  { rule: 'C-7', at: 'held.text', n: 1, why: 'an empty line', only: true, plant: (v) => { v.held.text = ''; } },
  { rule: 'C-7', at: 'held', n: 4, why: 'no second mark field at all, where it is null', only: true, plant: (v) => del(v, 'held') },
  // IB-17: the second mark's form against the pins
  { rule: 'C-7', at: 'held.form', n: 1, why: 'form none beside a shake pin (IB-17)', only: true, plant: (v) => { v.held.form = 'none'; } },
  { rule: 'C-7', at: 'held.form', n: 10, why: 'form none beside 4 shake pins and a count of more (IB-17)', only: true, plant: (v) => { v.held.form = 'none'; } },
  {
    rule: 'C-7', at: 'held.form', n: 10, why: 'form none beside a count of more shakes, with no shake pin shown (IB-17)', only: true,
    plant: (v) => { fiveSales(v); v.held.form = 'none'; },
  },
  { rule: 'C-7', at: 'held.form', n: 2, why: 'form shaken with no shake pin and no count of more (IB-17)', only: true, plant: (v) => { v.held.form = 'shaken'; } },
  { rule: 'C-7', at: 'held.form', n: 9, why: 'form shaken beside a delisting alone (IB-17)', only: true, plant: (v) => { v.held.form = 'shaken'; } },
  // A pin of no known kind beside a good shake pin: the shake pin still settles that form none is wrong.
  {
    rule: 'C-7', at: 'held.form', n: 1, why: 'form none beside a shake pin and a pin of no known kind (IB-17)', only: false,
    plant: (v) => { v.held.form = 'none'; v.pins.push({ kind: 'news', from: 7, to: 7, fact: 'A pin' }); },
  },
  {
    rule: 'C-7', at: 'held.form', n: 10, why: 'form none beside 4 shake pins, a count, and a sale of no known kind (IB-17)', only: false,
    plant: (v) => { v.held.form = 'none'; v.pins[2].kind = 'news'; },
  },
  // C-8: the chart
  { rule: 'C-8', at: 'chart', n: 6, why: 'a chart before the first close', only: false, plant: (v) => { v.chart = sample(1).chart; } },
  { rule: 'C-8', at: 'chart', n: 1, why: 'no chart while holding', only: false, plant: (v) => { v.chart = null; } },
  { rule: 'C-8', at: 'chart', n: 6, why: 'no chart field at all before the first close, where it is null', only: true, plant: (v) => del(v, 'chart') },
  { rule: 'C-8', at: 'chart.points[3]', n: 1, why: 'a point that is null', only: true, plant: (v) => { v.chart.points[3] = null; } },
  { rule: 'C-8', at: 'chart.points[0].i', n: 1, why: 'an index below 0', only: true, plant: (v) => { v.chart.points[0].i = -1; } },
  { rule: 'C-8', at: 'chart.points[3].i', n: 1, why: 'an index of 2.5', only: true, plant: (v) => { v.chart.points[3].i = 2.5; } },
  { rule: 'C-8', at: 'chart.labels.entry', n: 1, why: 'no date label for the entry', only: true, plant: (v) => del(v.chart.labels, 'entry') },
  { rule: 'C-8', at: 'chart.labels.review', n: 1, why: 'an empty date label for the review', only: true, plant: (v) => { v.chart.labels.review = ''; } },
  { rule: 'C-8', at: 'chart.points', n: 1, why: 'no points', only: false, plant: (v) => { v.chart.points = []; } },
  { rule: 'C-8', at: 'chart.points[3].i', n: 1, why: 'an index that does not rise', only: true, plant: (v) => { v.chart.points[3].i = 2; } },
  // The foot reads the last index (IB-18): one that fails C-8 is the chart's problem alone (RP-10), as are the length
  // rows below.
  { rule: 'C-8', at: 'chart.points[11].i', n: 1, why: 'an index past the last session', only: true, plant: (v) => { v.chart.points[11].i = 31; } },
  { rule: 'C-8', at: 'chart.points[11]', n: 1, why: 'a last point that is null', only: true, plant: (v) => { v.chart.points[11] = null; } },
  { rule: 'C-8', at: 'chart.points[11].i', n: 1, why: 'a last index of 10.5', only: true, plant: (v) => { v.chart.points[11].i = 10.5; } },
  { rule: 'C-8', at: 'chart.points[11].i', n: 1, why: 'a last index that repeats the one before', only: true, plant: (v) => { v.chart.points[11].i = 10; } },
  { rule: 'C-8', at: 'chart.points[11].i', n: 1, why: 'a last index below the one before', only: true, plant: (v) => { v.chart.points[11].i = 5; } },
  { rule: 'C-8', at: 'chart.points[10].idea', n: 5, why: 'a close that is not final, with a value', only: true, plant: (v) => { v.chart.points[10].idea = 0.5; } },
  { rule: 'C-8', at: 'chart.points[6].context', n: 8, why: 'a close that is not final, with a comparison value', only: true, plant: (v) => { v.chart.points[6].context = 0.1; } },
  { rule: 'C-8', at: 'chart.points[0].idea', n: 1, why: 'a final close with no value', only: true, plant: (v) => { v.chart.points[0].idea = null; } },
  { rule: 'C-8', at: 'chart.points[0].context', n: 1, why: 'a final close with no comparison value', only: true, plant: (v) => { v.chart.points[0].context = null; } },
  { rule: 'C-8', at: 'chart.points[0].final', n: 1, why: 'final sent as words', only: true, plant: (v) => { v.chart.points[0].final = 'yes'; } },
  { rule: 'C-8', at: 'chart.sessions', n: 1, why: 'a length of 0', only: true, plant: (v) => { v.chart.sessions = 0; } },
  { rule: 'C-8', at: 'chart.sessions', n: 1, why: 'a length of 30.5', only: true, plant: (v) => { v.chart.sessions = 30.5; } },
  { rule: 'C-8', at: 'chart.key', n: 1, why: 'no key', only: true, plant: (v) => { v.chart.key = null; } },
  { rule: 'C-8', at: 'chart.key.idea.dir', n: 1, why: 'a key colour of 2', only: true, plant: (v) => { v.chart.key.idea.dir = 2; } },
  { rule: 'C-8', at: 'chart.key.context.label', n: 1, why: 'an empty comparison name', only: true, plant: (v) => { v.chart.key.context.label = ''; } },
  { rule: 'C-8', at: 'chart.labels', n: 1, why: 'no date labels', only: true, plant: (v) => { v.chart.labels = null; } },
  { rule: 'C-8', at: 'chart.labels.today', n: 1, why: 'an empty date label', only: true, plant: (v) => { v.chart.labels.today = ''; } },
  { rule: 'C-8', at: 'chart.line', n: 1, why: 'a level that is null', only: true, plant: (v) => { v.chart.line = null; } },
  { rule: 'C-8', at: 'chart.line.at', n: 1, why: 'a level sent as words', only: true, plant: (v) => { v.chart.line.at = '-6.5'; } },
  { rule: 'C-8', at: 'chart.line.label', n: 1, why: 'a level with no label', only: true, plant: (v) => { v.chart.line.label = ''; } },
  { rule: 'C-8', at: 'chart.line', n: 2, why: 'a level for an idea of 3 names', only: true, plant: (v) => { v.chart.line = { label: 'Its line', at: -8 }; } },
  { rule: 'C-8', at: 'chart.line', n: 4, why: 'a level for an idea of 2 names, 1 of them sold', only: true, plant: (v) => { v.chart.line = { label: 'Its line', at: -8 }; } },
  // C-9: the pins
  { rule: 'C-9', at: 'pins', n: 1, why: 'pins that are null', only: false, plant: (v) => { v.pins = null; } },
  { rule: 'C-9', at: 'pins', n: 10, why: 'six pins', only: false, plant: (v) => { v.pins.push({ ...v.pins[4], from: 19, to: 19 }); } },
  { rule: 'C-9', at: 'pins[0].from', n: 1, why: 'a start that is not a point', only: true, plant: (v) => { v.pins[0].from = 40; } },
  { rule: 'C-9', at: 'pins[0].from', n: 1, why: 'a start between two points', only: true, plant: (v) => { v.pins[0].from = 5.5; } },
  { rule: 'C-9', at: 'pins[0].to', n: 1, why: 'a start after its end', only: true, plant: (v) => { v.pins[0].from = 7; } },
  // These two move a pin's end, so its night goes too: IB-20 would read that night against the new end.
  { rule: 'C-9', at: 'pins[0].to', n: 1, why: 'an end on the review date, where no point is (IA-6)', only: true, plant: (v) => { v.pins[0].to = 30; del(v.pins[0], 'night'); } },
  // A shake's ends must also be final, which would catch the rows above on its own: so a sale's start and end, too.
  { rule: 'C-9', at: 'pins[0].to', n: 4, why: 'a sale ending on the review date, where no point is (IA-6)', only: true, plant: (v) => { v.pins[0].to = 60; del(v.pins[0], 'night'); } },
  { rule: 'C-9', at: 'pins[0].from', n: 4, why: 'a sale starting between two points (IA-6)', only: true, plant: (v) => { v.pins[0].from = 8.5; } },
  { rule: 'C-9', at: 'pins[1].from', n: 10, why: 'pins out of order', only: true, plant: (v) => { v.pins[1].from = 2; } },
  { rule: 'C-9', at: 'pins[0].kind', n: 1, why: 'a kind not of the three', only: false, plant: (v) => { v.pins[0].kind = 'news'; } },
  {
    rule: 'C-9', at: 'pins[0].kind', n: 4, why: 'a shake pin while shakes are not live', only: false,
    plant: (v) => { v.pins.unshift({ kind: 'shake', from: 3, to: 4, fact: 'A shake', tag: 'Fell alone' }); },
  },
  { rule: 'C-9', at: 'pins[0].fact', n: 1, why: 'a pin with no fact', only: true, plant: (v) => { v.pins[0].fact = ''; } },
  {
    rule: 'C-9', at: 'pins[1].to', n: 5, why: 'a shake ending on a close that is not final (RP-6)', only: true,
    plant: (v) => { v.pins.push({ kind: 'shake', from: 9, to: 10, fact: 'A shake', tag: 'Fell alone' }); },
  },
  {
    rule: 'C-9', at: 'pins[0].from', n: 1, why: 'a shake starting on a close that is not final (RP-6)', only: true,
    plant: (v) => { v.chart.points[5] = { i: 5, idea: null, context: null, final: false }; },
  },
  { rule: 'C-9', at: 'pins[0].tag', n: 1, why: 'an empty tag', only: true, plant: (v) => { v.pins[0].tag = ''; } },
  { rule: 'C-9', at: 'pins[0]', n: 1, why: 'a pin sent as words', only: false, plant: (v) => { v.pins[0] = 'A shake'; } },
  // C-10: the legend
  { rule: 'C-10', at: 'pinsLegend', n: 3, why: 'a kind present with no entry', only: true, plant: (v) => { v.pinsLegend.pop(); } },
  { rule: 'C-10', at: 'pinsLegend', n: 1, why: 'an entry for a kind not present', only: true, plant: (v) => { v.pinsLegend.push({ kind: 'delisted', text: 'Removed by a delisting' }); } },
  { rule: 'C-10', at: 'pinsLegend', n: 3, why: 'the same kind twice', only: true, plant: (v) => { v.pinsLegend.push({ ...v.pinsLegend[0] }); } },
  { rule: 'C-10', at: 'pinsLegend', n: 3, why: 'entries out of the legend\'s order', only: true, plant: (v) => { v.pinsLegend.reverse(); } },
  { rule: 'C-10', at: 'pinsLegend', n: 2, why: 'a legend that is null', only: true, plant: (v) => { v.pinsLegend = null; } },
  { rule: 'C-10', at: 'pinsLegend[0].text', n: 1, why: 'an entry with no words', only: true, plant: (v) => { v.pinsLegend[0].text = ''; } },
  // C-11: the empty line
  { rule: 'C-11', at: 'noPins', n: 2, why: 'no empty line with shakes live and no pins', only: true, plant: (v) => del(v, 'noPins') },
  { rule: 'C-11', at: 'noPins', n: 2, why: 'an empty line with no words', only: true, plant: (v) => { v.noPins = ''; } },
  { rule: 'C-11', at: 'noPins', n: 1, why: 'an empty line beside a pin', only: true, plant: (v) => { v.noPins = 'Nothing has shaken it yet.'; } },
  { rule: 'C-11', at: 'noPins', n: 6, why: 'an empty line with no chart (IA-4)', only: true, plant: (v) => { v.noPins = 'Nothing has shaken it yet.'; } },
  { rule: 'C-11', at: 'noPins', n: 8, why: 'an empty line while shakes are not live', only: true, plant: (v) => { v.noPins = 'Nothing has shaken it yet.'; } },
  // C-12: the nights
  { rule: 'C-12', at: 'nights', n: 1, why: 'nights that are null', only: true, plant: (v) => { v.nights = null; } },
  { rule: 'C-12', at: 'nights[1].i', n: 1, why: 'a night that does not rise', only: true, plant: (v) => { v.nights[1].i = 0; } },
  { rule: 'C-12', at: 'nights[1]', n: 1, why: 'a night that is null', only: true, plant: (v) => { v.nights[1] = null; } },
  { rule: 'C-12', at: 'nights[0].label', n: 1, why: 'a night with no date', only: true, plant: (v) => { v.nights[0].label = ''; } },
  { rule: 'C-12', at: 'nights[0].kind', n: 1, why: 'a kind not of the three', only: true, plant: (v) => { v.nights[0].kind = 'quiet'; } },
  { rule: 'C-12', at: 'nights[0].call', n: 1, why: 'a call night with no call', only: true, plant: (v) => del(v.nights[0], 'call') },
  { rule: 'C-12', at: 'nights[0].call.kind', n: 1, why: 'a call not Hold or Exit', only: true, plant: (v) => { v.nights[0].call.kind = 'Sell'; } },
  { rule: 'C-12', at: 'nights[0].call.text', n: 1, why: 'a call with no reason', only: true, plant: (v) => { v.nights[0].call.text = ''; } },
  { rule: 'C-12', at: 'nights[0].call.deskName', n: 1, why: 'a call with no desk', only: true, plant: (v) => { v.nights[0].call.deskName = ''; } },
  { rule: 'C-12', at: 'nights[0].call.date', n: 1, why: 'a call with no date', only: true, plant: (v) => del(v.nights[0].call, 'date') },
  { rule: 'C-12', at: 'nights[0].call.notCarriedOut', n: 1, why: 'an exit note on a Hold', only: true, plant: (v) => { v.nights[0].call.notCarriedOut = 'Not carried out'; } },
  { rule: 'C-12', at: 'nights[0].call.notCarriedOut', n: 8, why: 'an empty exit note', only: true, plant: (v) => { v.nights[0].call.notCarriedOut = ''; } },
  { rule: 'C-12', at: 'nights[0].text', n: 1, why: 'a call night with a line of its own', only: true, plant: (v) => { v.nights[0].text = 'No call that night'; } },
  { rule: 'C-12', at: 'nights[1].text', n: 11, why: 'a failed night with no line', only: true, plant: (v) => del(v.nights[1], 'text') },
  { rule: 'C-12', at: 'nights[2].call', n: 11, why: 'a night with no call, holding a call', only: true, plant: (v) => { v.nights[2].call = sample(11).nights[0].call; } },
  // A pin's own night in a form IB-20 cannot read is the nights' problem, not the pin's (RP-10).
  { rule: 'C-12', at: 'nights[6]', n: 1, why: 'the night of the pin sent as null', only: true, plant: (v) => { v.nights[6] = null; } },
  { rule: 'C-12', at: 'nights[6].i', n: 1, why: 'the night of the pin with its index as words', only: true, plant: (v) => { v.nights[6].i = '6'; } },
  { rule: 'C-12', at: 'nights[6].i', n: 1, why: 'the night of the pin with an index that does not rise', only: true, plant: (v) => { v.nights[6].i = 3; } },
  // C-13: a pin's night
  { rule: 'C-13', at: 'pins[0].night', n: 1, why: 'a place past the list', only: true, plant: (v) => { v.pins[0].night = 12; } },
  { rule: 'C-13', at: 'pins[0].night', n: 1, why: 'a place below 0', only: true, plant: (v) => { v.pins[0].night = -1; } },
  { rule: 'C-13', at: 'pins[0].night', n: 1, why: 'a place of 1.5', only: true, plant: (v) => { v.pins[0].night = 1.5; } },
  { rule: 'C-13', at: 'pins[0].night', n: 1, why: 'a place sent as words', only: true, plant: (v) => { v.pins[0].night = '6'; } },
  {
    rule: 'C-13', at: 'pins[0].night', n: 1, why: 'a place parsed from a file that cannot be compared', only: true,
    plant: (v) => { v.pins[0].night = JSON.parse('{"toString":null}'); },
  },
  // IB-20: the night is the night of the pin's end
  { rule: 'C-13', at: 'pins[0].night', n: 1, why: 'the night of its start, not of its end (IB-20)', only: true, plant: (v) => { v.pins[0].night = 5; } },
  { rule: 'C-13', at: 'pins[4].night', n: 10, why: 'the night after its end (IB-20)', only: true, plant: (v) => { v.pins[4].night = 5; } },
  { rule: 'C-13', at: 'pins[1].night', n: 3, why: 'a sale pinned to a night not of its end (IB-20)', only: true, plant: (v) => { v.pins[1].night = 1; } },
  // C-14: the names
  { rule: 'C-14', at: 'names', n: 1, why: 'no names', only: true, plant: (v) => { v.names = []; } },
  { rule: 'C-14', at: 'names', n: 1, why: 'names that are null', only: true, plant: (v) => { v.names = null; } },
  { rule: 'C-14', at: 'names[0]', n: 1, why: 'a name sent as words', only: true, plant: (v) => { v.names[0] = 'QZRV'; } },
  { rule: 'C-14', at: 'names[0].symbol', n: 1, why: 'a name with no symbol', only: true, plant: (v) => { v.names[0].symbol = ''; } },
  { rule: 'C-14', at: 'names[0].state', n: 1, why: 'a state not of the eight', only: true, plant: (v) => { v.names[0].state = 'open'; } },
  { rule: 'C-14', at: 'names[3].text', n: 3, why: 'a name sold at its line, with no sentence', only: true, plant: (v) => del(v.names[3], 'text') },
  { rule: 'C-14', at: 'names[1].text', n: 10, why: 'a name below its line, with no sentence', only: true, plant: (v) => del(v.names[1], 'text') },
  { rule: 'C-14', at: 'names[0].text', n: 6, why: 'an entering name with an empty sentence', only: true, plant: (v) => { v.names[0].text = ''; } },
  { rule: 'C-14', at: 'names[0].text', n: 5, why: 'a waiting name with no sentence', only: true, plant: (v) => del(v.names[0], 'text') },
  { rule: 'C-14', at: 'names[0].distance', n: 1, why: 'a held name with no distance field (IA-1)', only: true, plant: (v) => del(v.names[0], 'distance') },
  { rule: 'C-14', at: 'names[0].distance.gauge', n: 1, why: 'a gauge of 1.2', only: true, plant: (v) => { v.names[0].distance.gauge = 1.2; } },
  { rule: 'C-14', at: 'names[0].distance.gauge', n: 1, why: 'a gauge below 0', only: true, plant: (v) => { v.names[0].distance.gauge = -0.1; } },
  { rule: 'C-14', at: 'names[1].distance.gauge', n: 10, why: 'a gauge of 1.5 on a name below its line', only: true, plant: (v) => { v.names[1].distance.gauge = 1.5; } },
  { rule: 'C-14', at: 'names[0].distance.near', n: 1, why: 'near sent as words', only: true, plant: (v) => { v.names[0].distance.near = 'no'; } },
  { rule: 'C-14', at: 'names[0].distance.text', n: 1, why: 'a distance with no words', only: true, plant: (v) => { v.names[0].distance.text = ''; } },
  // IB-7: a bought-today name's entry, text or null
  { rule: 'C-14', at: 'names[0].entry', n: 7, why: 'a bought-today entry sent as a number (IB-7)', only: true, plant: (v) => { v.names[0].entry = 31.4; } },
  { rule: 'C-14', at: 'names[0].entry', n: 7, why: 'an empty bought-today entry (IB-7)', only: true, plant: (v) => { v.names[0].entry = ''; } },
  { rule: 'C-14', at: 'names[1].entry', n: 7, why: 'a bought-today name with no entry field, where it is text or null (IB-7)', only: true, plant: (v) => del(v.names[1], 'entry') },
  // C-15: the foot
  { rule: 'C-15', at: 'foot', n: 6, why: 'a foot before the first close (IA-8)', only: true, plant: (v) => { v.foot = sample(1).foot; } },
  { rule: 'C-15', at: 'foot', n: 1, why: 'no foot while holding', only: true, plant: (v) => del(v, 'foot') },
  // A figure that fails its own rule is not compared with the chart as well (IB-18 under RP-10), so each fails once.
  { rule: 'C-15', at: 'foot.day', n: 1, why: 'a day past the length', only: true, plant: (v) => { v.foot.day = 31; } },
  { rule: 'C-15', at: 'foot.day', n: 1, why: 'a day below 0', only: true, plant: (v) => { v.foot.day = -1; } },
  { rule: 'C-15', at: 'foot.day', n: 1, why: 'a day of 11.5', only: true, plant: (v) => { v.foot.day = 11.5; } },
  { rule: 'C-15', at: 'foot.of', n: 1, why: 'a length of 0', only: true, plant: (v) => { v.foot.of = 0; } },
  { rule: 'C-15', at: 'foot.progress', n: 1, why: 'progress of 1.2', only: true, plant: (v) => { v.foot.progress = 1.2; } },
  { rule: 'C-15', at: 'foot.progress', n: 1, why: 'progress below 0', only: true, plant: (v) => { v.foot.progress = -0.1; } },
  { rule: 'C-15', at: 'foot.progress', n: 1, why: 'progress sent as words', only: true, plant: (v) => { v.foot.progress = '0.37'; } },
  { rule: 'C-15', at: 'foot.text', n: 1, why: 'a foot with no line', only: true, plant: (v) => { v.foot.text = ''; } },
  // IB-18: the foot against the chart. Each defect is planted alone, the foot's other figures kept in step with it.
  { rule: 'C-15', at: 'foot', n: 1, why: 'a length that is not the chart length (IB-18)', only: true, plant: (v) => { v.foot.of = 31; v.foot.progress = 11 / 31; } },
  { rule: 'C-15', at: 'foot', n: 1, why: 'a day that is not the last point index (IB-18)', only: true, plant: (v) => { v.foot.day = 10; v.foot.progress = 10 / 30; } },
  {
    rule: 'C-15', at: 'foot', n: 5, why: 'a last point not final, and a day not its index (IB-18)', only: true,
    plant: (v) => { v.foot.day = 9; v.foot.progress = 9 / 30; },
  },
  { rule: 'C-15', at: 'foot', n: 1, why: 'progress that is not day over length (IB-18)', only: true, plant: (v) => { v.foot.progress = 0.4; } },
  { rule: 'C-15', at: 'foot', n: 1, why: 'progress rounded to 4 places (IB-18)', only: true, plant: (v) => { v.foot.progress = 0.3667; } },
  // C-16: the source chip
  { rule: 'C-16', at: 'source', n: 1, why: 'an empty source', only: true, plant: (v) => { v.source = ''; } },
  { rule: 'C-16', at: 'source', n: 1, why: 'no source', only: true, plant: (v) => del(v, 'source') },
  // C-17: the count of more pins
  { rule: 'C-17', at: 'morePins', n: 1, why: 'a count of more shakes beside 1 pin', only: true, plant: (v) => { v.morePins = '3 more shakes'; } },
  { rule: 'C-17', at: 'morePins', n: 10, why: 'an empty count', only: true, plant: (v) => { v.morePins = ''; } },
  { rule: 'C-17', at: 'morePins', n: 10, why: 'a count of more shakes while shakes are not live', only: false, plant: (v) => { v.shakesLive = false; } },
  // IB-17 reads the count only where it passes C-17: a bad count beside form none is the chart's problem alone (RP-10).
  { rule: 'C-17', at: 'morePins', n: 2, why: 'a count of more sent as null, beside form none', only: true, plant: (v) => { v.morePins = null; } },
  { rule: 'C-17', at: 'morePins', n: 9, why: 'a count of more beside 1 pin, with form none', only: true, plant: (v) => { v.morePins = '3 more shakes'; } },
  // ...and beside form shaken, a count that is sent at all is not read as no count.
  {
    rule: 'C-17', at: 'morePins', n: 10, why: 'a count sent as a number, beside form shaken and no shake pin', only: true,
    plant: (v) => { fiveSales(v); v.morePins = 5; },
  },
  // C-18: the night labels
  { rule: 'C-18', at: 'nightLabels', n: 1, why: 'no night labels', only: true, plant: (v) => { v.nightLabels = null; } },
  { rule: 'C-18', at: 'nightLabels.last', n: 1, why: 'an empty label for the newest night', only: true, plant: (v) => { v.nightLabels.last = ''; } },
  { rule: 'C-18', at: 'nightLabels.call', n: 1, why: 'no label for a call', only: true, plant: (v) => del(v.nightLabels, 'call') },
  // C-19: the selling line (IB-6), a part of its own
  { rule: 'C-19', at: 'selling', n: 8, why: 'no selling line while selling', only: true, plant: (v) => del(v, 'selling') },
  { rule: 'C-19', at: 'selling', n: 8, why: 'a selling line of null', only: true, plant: (v) => { v.selling = null; } },
  { rule: 'C-19', at: 'selling', n: 8, why: 'a selling line sent as words', only: true, plant: (v) => { v.selling = 'Exit'; } },
  { rule: 'C-19', at: 'selling.word', n: 8, why: 'a selling line with no word', only: true, plant: (v) => del(v.selling, 'word') },
  { rule: 'C-19', at: 'selling.word', n: 8, why: 'a word that is a number', only: true, plant: (v) => { v.selling.word = 1; } },
  { rule: 'C-19', at: 'selling.rest', n: 8, why: 'an empty rest of the line', only: true, plant: (v) => { v.selling.rest = ''; } },
  { rule: 'C-19', at: 'selling', n: 1, why: 'a selling line while holding', only: true, plant: (v) => { v.selling = sample(8).selling; } },
  { rule: 'C-19', at: 'selling', n: 7, why: 'a selling line while bought today', only: true, plant: (v) => { v.selling = sample(8).selling; } },
  { rule: 'C-19', at: 'selling', n: 1, why: 'a selling line of null while holding, where it is absent (IB-12)', only: true, plant: (v) => { v.selling = null; } },
  // C-20: the newest night is the night of the chart's last point (Amendment C's addendum, ID-29)
  { rule: 'C-20', at: 'nights', n: 1, why: 'a newest night one session before the last point, still rising', only: true, plant: (v) => trailNewest(v) },
  { rule: 'C-20', at: 'nights', n: 1, why: 'a newest night one session past the last point, within the sessions', only: true, plant: (v) => { v.nights[v.nights.length - 1].i += 1; } },
  { rule: 'C-20', at: 'nights', n: 2, why: 'a chart with points and no nights', only: true, plant: (v) => { v.nights = []; } },
  // Amendment D, IE-5 (ID-40, IQ-72): with no nights, the pins' nights are passed over, so the nights drop alone.
  { rule: 'C-20', at: 'nights', n: 11, why: 'a chart with three pins and no nights: the pins are not read against them (IE-5)', only: true, plant: (v) => { v.nights = []; } },
  // C-21: the key's date (Amendment D, IE-1)
  { rule: 'C-21', at: 'chart.key.asOf', n: 5, why: 'no date on the key while the last close is not final', only: true, plant: (v) => del(v.chart.key, 'asOf') },
  { rule: 'C-21', at: 'chart.key.asOf', n: 9, why: 'no date on the key while four closes at the end are not final', only: true, plant: (v) => del(v.chart.key, 'asOf') },
  { rule: 'C-21', at: 'chart.key.asOf', n: 1, why: 'a date on the key while the last close is final', only: true, plant: (v) => { v.chart.key.asOf = 'As of 13 Nov'; } },
  { rule: 'C-21', at: 'chart.key.asOf', n: 5, why: 'a date of null, where it is text (IB-12)', only: true, plant: (v) => { v.chart.key.asOf = null; } },
  { rule: 'C-21', at: 'chart.key.asOf', n: 1, why: 'a date of null on a final close, where it is absent (IB-12)', only: true, plant: (v) => { v.chart.key.asOf = null; } },
  { rule: 'C-21', at: 'chart.key.asOf', n: 8, why: 'an empty date', only: true, plant: (v) => { v.chart.key.asOf = ''; } },
  { rule: 'C-21', at: 'chart.key.asOf', n: 9, why: 'a date sent as a number', only: true, plant: (v) => { v.chart.key.asOf = 30; } },
  {
    rule: 'C-21', at: 'chart.key.asOf', n: 5, why: 'a date on the key while no close is final at all', only: false,
    plant: (v) => { v.chart.points = v.chart.points.map((p) => ({ i: p.i, idea: null, context: null, final: false })); },
  },
];

describe('row 2: every rule can fail, at its path', () => {
  it('every rule from C-1 to C-21 has a row', () => {
    const rules = new Set(DEFECTS.map((d) => d.rule));
    expect([...rules].sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)))).toEqual(
      Array.from({ length: 21 }, (_, k) => `C-${k + 1}`),
    );
  });
  it.each(DEFECTS)('$rule at "$at": $why (sample $n)', ({ rule, at, n, only, plant }) => {
    const result = checkIdeaView(planted(n, plant));
    expect(result.ok).toBe(false);
    if (only) expect(result.problems).toEqual([{ path: at, rule }]);
    else expect(result.problems).toContainEqual({ path: at, rule });
  });
  it.each([null, undefined, 'a view', 7, []])('a view that is not an object (%s) breaks C-1 at the view itself', (view) => {
    expect(checkIdeaView(view)).toEqual({ ok: false, problems: [{ path: '', rule: 'C-1' }] });
  });
  it('the checker never throws, even on a view that throws when read', () => {
    const view = new Proxy({}, { get() { throw new Error('unreadable'); } });
    expect(checkIdeaView(view)).toEqual({ ok: false, problems: [{ path: '', rule: 'C-1' }] });
    expect(readIdeaView(view)).toEqual({ readable: false, problems: [{ path: '', rule: 'C-1' }] });
  });
});

const ALLOWED = [
  { why: 'a byline and a date of null', n: 1, plant: (v) => { v.thesis.byline = null; v.thesis.date = null; } },
  { why: 'no level for an idea of 1 name: its line may be unknown (IA-1)', n: 1, plant: (v) => del(v.chart, 'line') },
  { why: 'the waiting form while every close is final: the book may hold its figures', n: 1, plant: (v) => { v.soFar = { label: 'So far', waiting: 'Waiting on the book' }; } },
  { why: 'a sale on a close that is not final (IA-6)', n: 8, plant: (v) => { v.pins = [{ kind: 'sold_at_line', from: 13, to: 13, fact: 'A sale' }]; v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }]; } },
  { why: 'a pin with no tag and no night', n: 1, plant: (v) => { del(v.pins[0], 'tag'); del(v.pins[0], 'night'); } },
  { why: 'a held name with a distance of null (IA-1)', n: 1, plant: (v) => { v.names[0].distance = null; } },
  { why: 'a thesis with one later part gone', n: 9, plant: (v) => del(v.thesis, 'question') },
  { why: 'a sale and a delisting while shakes are not live', n: 4, plant: (v) => { v.pins.push({ kind: 'delisted', from: 12, to: 12, fact: 'A delisting' }); v.pinsLegend.push({ kind: 'delisted', text: 'Removed by a delisting' }); } },
  { why: 'a gauge of exactly 0 and exactly 1', n: 3, plant: (v) => { v.names[0].distance.gauge = 0; v.names[1].distance.gauge = 1; } },
  // The foot agrees with the chart (IB-18), so these two give the chart its own day 0 and its own last day. The newest
  // night is the night of the last point (C-20, Amendment C's addendum), so each gives its nights that newest night too.
  {
    why: 'progress of exactly 0 on day 0, the entry session\'s own close', n: 1,
    plant: (v) => {
      v.chart.points = v.chart.points.slice(0, 1);
      v.nights = v.nights.slice(0, 1);
      v.pins = []; v.pinsLegend = []; v.noPins = 'Nothing has shaken it yet.';
      v.held = { text: 'Not shaken yet', form: 'none' };
      v.foot.day = 0; v.foot.progress = 0;
    },
  },
  {
    why: 'the last day: a day equal to the length, on a last point at the review date', n: 1,
    plant: (v) => {
      v.chart.points.push({ i: 30, idea: 3.4, context: 1.85, final: true }); v.foot.day = 30; v.foot.progress = 1;
      v.nights.push({ ...v.nights[v.nights.length - 1], i: 30 });
    },
  },
  { why: 'a bought-today entry of null (IB-7)', n: 7, plant: (v) => { v.names[0].entry = null; } },
  { why: 'an entry on a held name, which the page does not read (IA-11)', n: 1, plant: (v) => { v.names[0].entry = 5; } },
  { why: 'form shaken with a count of more shakes and no shake pin shown (IB-17)', n: 10, plant: fiveSales },
  {
    why: 'form none beside a sale and a delisting, with no shake (IB-17)', n: 2,
    plant: (v) => {
      v.pins = [{ kind: 'sold_at_line', from: 8, to: 8, fact: 'A sale', night: 0 }, { kind: 'delisted', from: 9, to: 9, fact: 'A delisting', night: 1 }];
      v.pinsLegend = [{ kind: 'sold_at_line', text: 'Sold at its line' }, { kind: 'delisted', text: 'Removed by a delisting' }];
      del(v, 'noPins');
    },
  },
  { why: 'a sale starting on the same session as a shake', n: 3, plant: (v) => { v.pins = [v.pins[0], { kind: 'sold_at_line', from: 7, to: 7, fact: 'A sale' }]; } },
  { why: 'a field the page does not know, at the top and inside parts', n: 1, plant: (v) => { v.extra = 1; v.chart.extra = 'x'; v.names[0].extra = [1]; v.pins[0].extra = null; } },
  // C-21 (Amendment D, IE-1): sample 1 the night its last close is not final, its key dated by the close before.
  {
    why: 'a dated key on a chart whose last close is not final, the first mark waiting (IE-1)', n: 1,
    plant: (v) => {
      v.chart.points[11] = { i: 11, idea: null, context: null, final: false };
      v.soFar = { label: 'So far', waiting: 'Waiting on the close' };
      v.chart.key.asOf = 'As of 16 Nov';
    },
  },
];

describe('row 2, its other half: what Appendix A allows passes', () => {
  it.each(ALLOWED)('$why (sample $n)', ({ n, plant }) => {
    expect(checkIdeaView(planted(n, plant))).toEqual({ ok: true, problems: [] });
  });
});

// ── C-20 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Amendment C's addendum (ID-29): with a chart, the newest night is the night of the chart's last point. The rows that
// fail it at its path are in row 2's table above; these are its reading, and where it asks nothing.

/** The rules a view breaks, by name. */
const rulesOf = (view) => checkIdeaView(view).problems.map((p) => p.rule);

describe('C-20: the newest night is the night of the chart\'s last point', () => {
  it('the ten samples with a chart meet it as they are, and samples 6 and 7 send neither a chart nor a night', () => {
    const charted = [];
    for (let n = 1; n <= 12; n += 1) {
      const v = sample(n);
      if (v.chart === null) { expect(v.nights, `sample ${n}`).toEqual([]); continue; }
      charted.push(n);
      expect(v.nights[v.nights.length - 1].i, `sample ${n}`).toBe(v.chart.points[v.chart.points.length - 1].i);
      expect(rulesOf(v), `sample ${n}`).not.toContain('C-20');
    }
    expect(charted).toEqual([1, 2, 3, 4, 5, 8, 9, 10, 11, 12]);
  });
  it('a newest night that trails drops the nights and their labels, and the chart, the pins and every other part stay', () => {
    const view = planted(1, trailNewest);
    const is = view.nights.map((n) => n.i);
    expect(is.every((i, k) => k === 0 || i > is[k - 1])).toBe(true);
    expect(is[is.length - 1]).toBe(view.chart.points[view.chart.points.length - 1].i - 1);
    const read = readIdeaView(view);
    expect(read.problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
    expect([read.page.nights, read.page.nightLabels]).toEqual([null, null]);
    const whole = readIdeaView(sample(1)).page;
    expect(read.page.chart).not.toBeNull();
    expect({ ...read.page, nights: whole.nights, nightLabels: whole.nightLabels }).toEqual(whole);
  });
  it('a last point whose i is malformed is C-8\'s problem alone: C-20 does not compare it', () => {
    // Whole numbers among them: one that repeats the point before, and one past the last session.
    for (const bad of ['11', 11.5, null, 10, 31]) {
      const view = planted(1, (v) => { v.chart.points[v.chart.points.length - 1].i = bad; });
      expect(checkIdeaView(view).problems, String(bad)).toEqual([{ path: 'chart.points[11].i', rule: 'C-8' }]);
    }
  });
  it('it compares the newest night with the last point\'s i, not its place in the list: points that skip a session', () => {
    // Sample 1 with no point and no night on session 3, before its one pin: the last point, i 11, is the list's eleventh.
    // A pin names its night by its place in the list, so the pin's night moves up one with it.
    const skip = (v) => {
      v.chart.points = v.chart.points.filter((p) => p.i !== 3);
      const gone = v.nights.findIndex((n) => n.i === 3);
      v.nights.splice(gone, 1);
      for (const p of v.pins) if (p.night > gone) p.night -= 1;
    };
    const view = planted(1, skip);
    expect(view.chart.points.map((p) => p.i).slice(-2)).toEqual([10, 11]);
    expect(view.chart.points).toHaveLength(11);
    expect(checkIdeaView(view)).toEqual({ ok: true, problems: [] });
    const trails = planted(1, (v) => { skip(v); trailNewest(v); });
    expect(trails.nights[trails.nights.length - 1].i).toBe(10);
    expect(checkIdeaView(trails).problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
  });
  it('an empty nights list beside a chart fails outright, even where the chart\'s points are C-8\'s problem (the addendum\'s step 2)', () => {
    for (const points of [[], 'x']) {
      const view = planted(2, (v) => { v.chart.points = points; v.nights = []; });
      expect(checkIdeaView(view).problems, JSON.stringify(points)).toEqual([{ path: 'chart.points', rule: 'C-8' }, { path: 'nights', rule: 'C-20' }]);
    }
  });
  it('a newest night whose i is malformed is C-12\'s problem alone: C-20 does not compare it', () => {
    for (const bad of ['11', 10, 11.5]) {
      const view = planted(1, (v) => { v.nights[v.nights.length - 1].i = bad; });
      expect(checkIdeaView(view).problems, String(bad)).toEqual([{ path: 'nights[11].i', rule: 'C-12' }]);
    }
  });
  it('with no chart, C-20 asks nothing: a chart of null and no nights, before the first close and on a running view', () => {
    expect(checkIdeaView(sample(6))).toEqual({ ok: true, problems: [] });
    expect(checkIdeaView(sample(7))).toEqual({ ok: true, problems: [] });
    const running = planted(2, (v) => { v.chart = null; v.nights = []; });
    expect(rulesOf(running)).toContain('C-8');
    expect(rulesOf(running)).not.toContain('C-20');
  });
  it('a chart sent before the first close is C-8\'s problem at its root: C-20 asks nothing of the empty nights beside it', () => {
    const view = planted(6, (v) => { v.chart = sample(1).chart; });
    expect(view.nights).toEqual([]);
    expect(checkIdeaView(view).problems).toContainEqual({ path: 'chart', rule: 'C-8' });
    expect(rulesOf(view)).not.toContain('C-20');
  });
});

// ── C-21 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Amendment D, IE-1 (ID-31): the key's date is there exactly when the last point is not final and an earlier point is
// final. The rows that fail it at its path are in row 2's table above; these are its reading, and where it asks nothing.

describe('C-21: the key is dated when its figures are an earlier close\'s', () => {
  it('samples 5, 8 and 9 carry a date and the other charts none, and every sample meets C-21 as it is', () => {
    const dated = [];
    for (let n = 1; n <= 12; n += 1) {
      const v = sample(n);
      expect(rulesOf(v), `sample ${n}`).not.toContain('C-21');
      if (v.chart !== null && v.chart.key.asOf !== undefined) dated.push(n);
    }
    expect(dated).toEqual([5, 8, 9]);
  });
  it('the reader keeps the date as sent, and reads null where the view leaves it out', () => {
    expect(readIdeaView(sample(5)).page.chart.key.asOf).toBe('As of 16 Nov');
    expect(readIdeaView(sample(1)).page.chart.key.asOf).toBeNull();
  });
  it('a C-21 fault drops the chart under RP-10, with its pins (row 3 shows nothing else goes)', () => {
    const read = readIdeaView(planted(5, (v) => del(v.chart.key, 'asOf')));
    expect(read.problems).toEqual([{ path: 'chart.key.asOf', rule: 'C-21' }]);
    expect([read.page.chart, read.page.pins]).toEqual([null, []]);
  });
  it('a malformed last point is C-8\'s problem alone: C-21 does not judge the date beside it', () => {
    for (const bad of ['no', null, 1]) {
      const view = planted(5, (v) => { v.chart.points[v.chart.points.length - 1].final = bad; });
      expect(checkIdeaView(view).problems, String(bad)).toEqual([{ path: 'chart.points[10].final', rule: 'C-8' }]);
    }
    // Marked final, but malformed otherwise: still C-8's alone, and not read as a final close that forbids the date.
    const markedFinal = planted(5, (v) => { const p = v.chart.points[v.chart.points.length - 1]; p.final = true; p.idea = 'x'; p.context = 0.5; });
    expect(checkIdeaView(markedFinal).problems).toEqual([{ path: 'chart.points[10].idea', rule: 'C-8' }]);
    // And on an undated key (sample 1): a malformed last point is not read as not final, which would ask for a date.
    const undated = planted(1, (v) => { v.chart.points[v.chart.points.length - 1].final = 'no'; });
    const lastAt = sample(1).chart.points.length - 1;
    expect(checkIdeaView(undated).problems).toEqual([{ path: `chart.points[${lastAt}].final`, rule: 'C-8' }]);
  });
  it('a key of null is C-8\'s problem alone', () => {
    expect(checkIdeaView(planted(5, (v) => { v.chart.key = null; })).problems).toEqual([{ path: 'chart.key', rule: 'C-8' }]);
  });
  it('a malformed earlier point leaves no proof that no close was final: C-21 asks nothing of a date then', () => {
    // Sample 5 with every close but one not final; that one is malformed, so it cannot be read as final or not.
    const view = planted(5, (v) => {
      v.chart.points = v.chart.points.map((p) => ({ i: p.i, idea: null, context: null, final: false }));
      v.chart.points[4].final = 'yes';
    });
    expect(rulesOf(view)).toContain('C-8');
    expect(checkIdeaView(view).problems).not.toContainEqual({ path: 'chart.key.asOf', rule: 'C-21' });
    // The same view with that point mended to not final: now no close is final, and the date is C-21's.
    const mended = planted(5, (v) => { v.chart.points = v.chart.points.map((p) => ({ i: p.i, idea: null, context: null, final: false })); });
    expect(checkIdeaView(mended).problems).toContainEqual({ path: 'chart.key.asOf', rule: 'C-21' });
  });
  it('an earlier final point that is malformed does not count: one well-formed final close still dates the key', () => {
    const view = planted(5, (v) => { v.chart.points[2].idea = 'up'; });
    expect(checkIdeaView(view).problems).toEqual([{ path: 'chart.points[2].idea', rule: 'C-8' }]);
    // The date is still asked for, by the well-formed final closes beside it (the lens A review's A3).
    const undated = planted(5, (v) => { v.chart.points[2].idea = 'up'; del(v.chart.key, 'asOf'); });
    expect(checkIdeaView(undated).problems).toEqual([{ path: 'chart.points[2].idea', rule: 'C-8' }, { path: 'chart.key.asOf', rule: 'C-21' }]);
    // A malformed point marked final is the only close marked final: it is not read as one, so no date is asked for.
    const alone = planted(5, (v) => {
      v.chart.points = v.chart.points.map((p) => ({ i: p.i, idea: null, context: null, final: false }));
      v.chart.points[2] = { i: v.chart.points[2].i, idea: 'up', context: 0.1, final: true };
      del(v.chart.key, 'asOf');
    });
    // (Its pins then stand on closes that are not final, C-9's; only the chart's own problems are read here.)
    expect(checkIdeaView(alone).problems.filter((p) => p.path.startsWith('chart'))).toEqual([{ path: 'chart.points[2].idea', rule: 'C-8' }]);
  });
});

// ── C-13 beside failing nights ──────────────────────────────────────────────────────────────────────────────────────
// Amendment D, IE-5 (ID-40, IQ-72): where the nights part fails its own rules, C-13 passes over a pin's night against
// them, and asks only that the night is a place: a whole number from 0.

describe('IE-5: a pin\'s night is not read against nights that fail', () => {
  it('sample 11 with no nights drops the nights alone: its chart and its three pins stay', () => {
    const view = planted(11, (v) => { v.nights = []; });
    expect(view.pins.map((p) => p.night)).toEqual([0, 1, 2]);
    const read = readIdeaView(view);
    expect(read.problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
    expect([read.page.nights, read.page.nightLabels]).toEqual([null, null]);
    expect(read.page.chart).not.toBeNull();
    expect(read.page.pins).toHaveLength(3);
    const whole = readIdeaView(sample(11)).page;
    expect({ ...read.page, nights: whole.nights, nightLabels: whole.nightLabels }).toEqual(whole);
  });
  it('a pin night past the end of failing nights passes; past the end of sound nights it is C-13', () => {
    const past = (v) => { v.pins[2].night = 9; };
    expect(checkIdeaView(planted(11, (v) => { past(v); v.nights = []; })).problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
    expect(checkIdeaView(planted(11, past)).problems).toEqual([{ path: 'pins[2].night', rule: 'C-13' }]);
  });
  // Sample 11's pins already name their own nights, so each row points pin 2 at night 1, on another session (the lens A
  // review's A1): the nights part fails in each way it can while the list is not empty, and the pin is passed over.
  it.each([
    ['a malformed night (C-12)', (v) => { v.nights[0].label = ''; }, { path: 'nights[0].label', rule: 'C-12' }],
    ['no labels for the nights (C-18)', (v) => { delete v.nightLabels; }, { path: 'nightLabels', rule: 'C-18' }],
    ['a newest night off the last close (C-20)', (v) => { v.nights[v.nights.length - 1].i -= 1; }, { path: 'nights', rule: 'C-20' }],
  ])('nights that fail by %s: a pin night on the wrong session is passed over, and the chart and its three pins stay; on sound nights it is C-13', (_, fail, fault) => {
    const wrong = (v) => { v.pins[2].night = 1; };
    const read = readIdeaView(planted(11, (v) => { wrong(v); fail(v); }));
    expect(read.problems).toEqual([fault]);
    expect(read.page.chart).not.toBeNull();
    expect(read.page.pins).toHaveLength(3);
    expect(checkIdeaView(planted(11, wrong)).problems).toEqual([{ path: 'pins[2].night', rule: 'C-13' }]);
  });
  it.each([['words', '2'], ['a part', 1.5], ['below 0', -1], ['null', null]])(
    'a pin night that is not a place (%s) is still C-13 beside failing nights',
    (_, bad) => {
      const view = planted(11, (v) => { v.pins[2].night = bad; v.nights = []; });
      expect(checkIdeaView(view).problems).toEqual([{ path: 'pins[2].night', rule: 'C-13' }, { path: 'nights', rule: 'C-20' }]);
    },
  );
});

// ── ROW 3 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Sample 12 with its one bad part mended, so the reader can drop nothing. */
const mended12 = () => planted(12, (v) => { v.soFar.gainOrLoss.dir = 1; });

const THESIS_KEYS = ['observation', 'question', 'wrongIf', 'ifItWorks', 'ifItDoesnt', 'riskLimit'];

/** Plant a field the page does not know in every part of a view, and in every object inside each part. */
function withUnknownFields(v) {
  v.extra = { text: 'An unknown line' };
  v.thesis.extra = 1;
  for (const key of THESIS_KEYS) if (v.thesis[key]) v.thesis[key].extra = 17;
  if (v.selling) v.selling.extra = 18;
  if (v.soFar) {
    v.soFar.extra = 2;
    if (v.soFar.gainOrLoss) v.soFar.gainOrLoss.extra = 3;
  }
  if (v.held) v.held.extra = 4;
  if (v.chart) {
    v.chart.extra = 5;
    v.chart.points[0].extra = 6;
    v.chart.key.idea.extra = 7;
    v.chart.labels.extra = 8;
    if (v.chart.line) v.chart.line.extra = 9;
  }
  for (const p of v.pins) p.extra = 15;
  for (const e of v.pinsLegend) e.extra = 16;
  if (v.nights.length > 0) {
    v.nights[0].extra = 10;
    if (v.nights[0].call) v.nights[0].call.extra = 11;
  }
  v.nightLabels.extra = 12;
  for (const name of v.names) {
    name.extra = 19;
    if (name.distance) name.distance.extra = 13;
  }
  if (v.foot) v.foot.extra = 14;
  return v;
}

/**
 * Sample n with every word of its own made unique: a reader that wrote a word of its own, even one the samples all
 * share, would show against it. The helper itself is shared with the page's tests (__fixtures__/markedView.js).
 */
const marked = (n) => markedView(sample(n));

describe('row 3: the reader drops a bad part and reads the rest', () => {
  it('sample 12 loses its first mark and keeps every other part', () => {
    const read = readIdeaView(sample(12));
    expect(read.readable).toBe(true);
    expect(read.problems).toEqual([{ path: 'soFar.gainOrLoss.dir', rule: 'C-6' }]);
    expect(read.page.soFar).toBeNull();
    const whole = readIdeaView(mended12());
    expect(whole.problems).toEqual([]);
    expect(whole.page.soFar).not.toBeNull();
    expect(read.page).toEqual({ ...whole.page, soFar: null });
  });
  it('sample 12\'s unknown field changes nothing', () => {
    const without = mended12();
    del(without, 'reviewDoor');
    expect(readIdeaView(mended12())).toEqual(readIdeaView(without));
  });
  it.each([1, 7, 8, 9, 10, 12])('an unknown field in every part of sample %i changes nothing', (n) => {
    expect(readIdeaView(withUnknownFields(sample(n)))).toEqual(readIdeaView(sample(n)));
  });
  it('a pin sent with no tag and no night reads both as null', () => {
    const read = readIdeaView(planted(1, (v) => { del(v.pins[0], 'tag'); del(v.pins[0], 'night'); }));
    expect(read.problems).toEqual([]);
    expect(read.page.pins[0]).toEqual({ ...sample(1).pins[0], tag: null, night: null });
  });
  it.each([
    ['version 2', (v) => { v.version = 2; }, [{ path: 'version', rule: 'C-1' }]],
    ['no version', (v) => del(v, 'version'), [{ path: 'version', rule: 'C-1' }]],
    ['a state not of the four', (v) => { v.state = 'closed'; }, [{ path: 'state', rule: 'C-2' }]],
  ])('a view with %s is not readable at all', (_why, plant, problems) => {
    expect(readIdeaView(planted(1, plant))).toEqual({ readable: false, problems });
  });
  it('a view that is not an object is not readable', () => {
    expect(readIdeaView(null)).toEqual({ readable: false, problems: [{ path: '', rule: 'C-1' }] });
  });

  // Each part on its own: plant a defect in it, and the page loses that part and nothing else.
  const PARTS = [
    { part: 'the head', n: 1, plant: (v) => { v.slotLabel = ''; }, lost: () => ({ head: null }) },
    { part: 'the first mark', n: 1, plant: (v) => { v.soFar.label = ''; }, lost: () => ({ soFar: null }) },
    { part: 'the second mark', n: 1, plant: (v) => { v.held.form = 'calm'; }, lost: () => ({ held: null }) },
    {
      part: 'the chart with its pins', n: 10, plant: (v) => { v.chart.sessions = 0; },
      lost: () => ({ chart: null, pins: [], pinsLegend: [], morePins: null, noPins: null }),
    },
    {
      part: 'the chart with its empty line', n: 2, plant: (v) => { v.pinsLegend = null; },
      lost: () => ({ chart: null, pins: [], pinsLegend: [], morePins: null, noPins: null }),
    },
    { part: 'the names', n: 3, plant: (v) => { v.names[2].distance = 'none'; }, lost: () => ({ names: null }) },
    { part: 'the nights', n: 11, plant: (v) => del(v.nights[1], 'text'), lost: () => ({ nights: null, nightLabels: null }) },
    { part: 'the thesis', n: 9, plant: (v) => { v.thesis.text = ''; }, lost: () => ({ thesis: null }) },
    ...['observation', 'question', 'wrongIf', 'ifItWorks', 'ifItDoesnt', 'riskLimit'].map((key) => ({
      part: `the thesis part ${key}`, n: 9, plant: (v) => { v.thesis[key].text = ''; },
      lost: (clean) => ({ thesisParts: { ...clean.thesisParts, [key]: null } }),
    })),
    { part: 'the foot', n: 1, plant: (v) => { v.foot.text = ''; }, lost: () => ({ foot: null }) },
    // Amendment B: the selling line is a part of its own, and each new check drops the part its path names.
    { part: 'the selling line', n: 8, plant: (v) => { v.selling.word = ''; }, lost: () => ({ selling: null }) },
    { part: 'the thesis, by its heading (IB-6)', n: 9, plant: (v) => { v.thesis.label = ''; }, lost: () => ({ thesis: null }) },
    { part: 'the second mark, by its form against the pins (IB-17)', n: 1, plant: (v) => { v.held.form = 'none'; }, lost: () => ({ held: null }) },
    {
      part: 'the foot, by its day against the chart (IB-18)', n: 1,
      plant: (v) => { v.foot.day = 10; v.foot.progress = 10 / 30; }, lost: () => ({ foot: null }),
    },
    {
      part: 'the chart, by the night of a pin against its end (IB-20)', n: 3, plant: (v) => { v.pins[1].night = 1; },
      lost: () => ({ chart: null, pins: [], pinsLegend: [], morePins: null, noPins: null }),
    },
    { part: 'the names, by a bought-today entry (IB-7)', n: 7, plant: (v) => { v.names[0].entry = 31.4; }, lost: () => ({ names: null }) },
    // Amendment D: a C-21 fault drops the chart (RP-10); the report asks whether only the date should go.
    {
      part: 'the chart, by its key\'s date (C-21, IE-1)', n: 5, plant: (v) => del(v.chart.key, 'asOf'),
      lost: () => ({ chart: null, pins: [], pinsLegend: [], morePins: null, noPins: null }),
    },
  ];
  it.each(PARTS)('$part is dropped on its own (sample $n)', ({ n, plant, lost }) => {
    const clean = readIdeaView(sample(n)).page;
    const view = planted(n, plant);
    const read = readIdeaView(view);
    expect(read.readable).toBe(true);
    expect(read.problems.length).toBeGreaterThan(0);
    expect(read.problems).toEqual(checkIdeaView(view).problems);
    expect(read.page).toEqual({ ...clean, ...lost(clean) });
  });

  // Some checks read another part: the figures against the chart's last close (RP-6), the level against the count of
  // names, the second mark against the pins (IB-17), the foot against the chart (IB-18), a pin's night against the
  // nights (IB-20). When that other part is itself at fault, it is the one dropped, and the check does not drop this
  // one too.
  it.each([
    ['a last point that is not final but holds a value', (v) => { v.chart.points[10].idea = 0.5; }, 'chart.points[10].idea'],
    ['points that are not a list', (v) => { v.chart.points = 'none'; }, 'chart.points'],
  ])('sample 5 sent with figures and %s loses its chart, not its first mark', (_why, plant, path) => {
    const view = planted(5, (v) => { v.soFar = sample(1).soFar; plant(v); });
    const read = readIdeaView(view);
    // Its pins lose their points too: every problem is the chart part's, and none is the first mark's.
    expect(read.problems).toContainEqual({ path, rule: 'C-8' });
    expect(read.problems.filter((p) => !/^(chart|pins)/.test(p.path))).toEqual([]);
    expect(read.page.chart).toBeNull();
    expect(read.page.soFar).toEqual(sample(1).soFar);
  });
  it('sample 1 sent with names that are not a list loses its names, not its chart or its level', () => {
    const read = readIdeaView(planted(1, (v) => { v.names = 'QZRV'; }));
    expect(read.problems).toEqual([{ path: 'names', rule: 'C-14' }]);
    expect(read.page.names).toBeNull();
    expect(read.page.chart.line).toEqual(sample(1).chart.line);
  });
  it('sample 1 sent with pins that are not a list loses its chart, not its second mark (IB-17)', () => {
    const read = readIdeaView(planted(1, (v) => { v.pins = 'none'; }));
    expect(read.problems).toContainEqual({ path: 'pins', rule: 'C-9' });
    expect(read.problems.filter((p) => !/^(chart|pins)/.test(p.path))).toEqual([]);
    expect(read.page.chart).toBeNull();
    expect(read.page.held).toEqual(sample(1).held);
  });
  it.each([
    ['its one pin sent as words', (v) => { v.pins[0] = 'A shake'; }, 'pins[0]'],
    ['its one pin of a kind not of the three', (v) => { v.pins[0].kind = 'news'; }, 'pins[0].kind'],
  ])('sample 1 sent with %s loses its chart, not its second mark (IB-17)', (_why, plant, path) => {
    const read = readIdeaView(planted(1, plant));
    expect(read.problems).toContainEqual({ path, rule: 'C-9' });
    expect(read.problems.filter((p) => !/^(chart|pins)/.test(p.path))).toEqual([]);
    expect(read.page.chart).toBeNull();
    expect(read.page.held).toEqual(sample(1).held);
  });
  it('sample 1 sent with a chart that is not an object loses its chart, not its foot (IB-18)', () => {
    const read = readIdeaView(planted(1, (v) => { v.chart = 'none'; }));
    expect(read.problems).toContainEqual({ path: 'chart', rule: 'C-8' });
    expect(read.problems.filter((p) => !/^(chart|pins)/.test(p.path))).toEqual([]);
    expect(read.page.chart).toBeNull();
    expect(read.page.foot).toEqual(sample(1).foot);
  });
  // IB-18 holds the foot to a chart "when a chart is sent": with none to agree with, the foot is read as sent, so a
  // progress apart from day over length is the view's own, and the reader copies it rather than working it out.
  it('sample 1 sent with a chart that is not an object reads its foot as sent, progress and all (IB-18)', () => {
    const read = readIdeaView(planted(1, (v) => { v.chart = 'none'; v.foot.progress = 0.4; }));
    expect(read.problems.filter((p) => !/^(chart|pins)/.test(p.path))).toEqual([]);
    expect(read.page.foot).toEqual({ ...sample(1).foot, progress: 0.4 });
  });
  it('sample 1 sent with its pin\'s night as null loses its nights, not its chart (IB-20)', () => {
    const read = readIdeaView(planted(1, (v) => { v.nights[6] = null; }));
    expect(read.problems).toEqual([{ path: 'nights[6]', rule: 'C-12' }]);
    expect(read.page.nights).toBeNull();
    expect(read.page.chart).toEqual(readIdeaView(sample(1)).page.chart);
    expect(read.page.pins).toEqual(readIdeaView(sample(1)).page.pins);
  });
  it('sample 1 sent with the night of its pin not rising loses its nights, not its chart (IB-20)', () => {
    const read = readIdeaView(planted(1, (v) => { v.nights[6].i = 3; }));
    expect(read.problems).toEqual([{ path: 'nights[6].i', rule: 'C-12' }]);
    expect(read.page.nights).toBeNull();
    expect(read.page.chart).toEqual(readIdeaView(sample(1)).page.chart);
    expect(read.page.pins).toEqual(readIdeaView(sample(1)).page.pins);
  });
  it.each([31, 10, 5])('sample 1 sent with a last index of %i loses its chart, not its foot (IB-18)', (i) => {
    const read = readIdeaView(planted(1, (v) => { v.chart.points[11].i = i; }));
    expect(read.problems).toEqual([{ path: 'chart.points[11].i', rule: 'C-8' }]);
    expect(read.page.chart).toBeNull();
    expect(read.page.foot).toEqual(readIdeaView(sample(1)).page.foot);
  });
  it.each([
    [2, 'a count of more as null', (v) => { v.morePins = null; }],
    [2, 'a count of more as empty words', (v) => { v.morePins = ''; }],
    [2, 'a count of more as a number', (v) => { v.morePins = 5; }],
    [9, 'a count of more beside 1 pin', (v) => { v.morePins = '3 more shakes'; }],
    [10, 'five sales and a count as a number', (v) => { fiveSales(v); v.morePins = 5; }],
  ])('sample %i sent with %s loses its chart, not its second mark (IB-17)', (n, _why, plant) => {
    const read = readIdeaView(planted(n, plant));
    expect(read.problems).toEqual([{ path: 'morePins', rule: 'C-17' }]);
    expect(read.page.chart).toBeNull();
    expect(read.page.held).toEqual(readIdeaView(sample(n)).page.held);
  });

  // What the page reads from each part, field by field: the view's own values, an absent tag, night, level or exit
  // note as null, and a held name's sentence as null (IA-1). Each sample as it is, and marked: every word its own.
  const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  it.each(ALL)('sample %i, marked, still passes the checker as the sample does', (n) => {
    expect(checkIdeaView(marked(n))).toEqual(checkIdeaView(sample(n)));
  });
  it.each([
    ...ALL.map((n) => [`sample ${n}`, n, sample(n)]),
    ...ALL.map((n) => [`sample ${n} marked`, n, marked(n)]),
  ])('%s reads into the page field by field', (_name, n, v) => {
    const { page } = readIdeaView(v);
    const orNull = (x) => (x === undefined ? null : x);
    expect(page.state).toBe(v.state);
    expect(page.head).toEqual({
      slot: v.slot, place: v.place, slotLabel: v.slotLabel, desk: v.desk, deskName: v.deskName,
      kind: v.kind, subject: v.subject, namesText: v.namesText, source: v.source,
    });
    expect(page.selling).toEqual(orNull(v.selling));
    expect(page.soFar).toEqual(n === 12 ? null : orNull(v.soFar));
    expect(page.held).toEqual(v.held);
    // The key's date (Amendment D, IE-1) reads null where the view leaves it out, as the level does.
    expect(page.chart).toEqual(v.chart === null ? null : { ...v.chart, key: { ...v.chart.key, asOf: orNull(v.chart.key.asOf) }, line: orNull(v.chart.line) });
    expect(page.pins).toEqual(v.pins.map((p) => ({ ...p, tag: orNull(p.tag), night: orNull(p.night) })));
    expect(page.pinsLegend).toEqual(v.pinsLegend);
    expect(page.morePins).toEqual(orNull(v.morePins));
    expect(page.noPins).toEqual(orNull(v.noPins));
    expect(page.names).toEqual(v.names.map((m) => ({
      symbol: m.symbol,
      state: m.state,
      text: m.state === 'held' ? null : m.text,
      distance: m.state === 'held' || m.state === 'line_hit' ? m.distance : null,
      entry: m.state === 'bought_today' ? m.entry : null,
    })));
    expect(page.nights).toEqual(v.nights.map((night) => ({
      i: night.i, label: night.label, kind: night.kind,
      call: night.call === undefined ? null : { ...night.call, notCarriedOut: orNull(night.call.notCarriedOut) },
      text: orNull(night.text),
    })));
    expect(page.nightLabels).toEqual(v.nightLabels);
    expect(page.thesis).toEqual({ label: v.thesis.label, text: v.thesis.text, byline: v.thesis.byline, date: v.thesis.date });
    expect(page.thesisParts).toEqual(Object.fromEntries(THESIS_KEYS.map((key) => [key, orNull(v.thesis[key])])));
    expect(page.foot).toEqual(orNull(v.foot));
  });
});

// ── ROW 4 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Sample 4, wrongly sending every shake claim while shakes are not live. */
const wrong4 = () => planted(4, (v) => {
  v.held = { text: 'Held through 1 shake', form: 'shaken' };
  v.pins.unshift({ kind: 'shake', from: 3, to: 4, fact: 'A shake', tag: 'Fell alone' });
  v.pinsLegend.unshift({ kind: 'shake', text: 'Shook it' });
  v.morePins = '3 more shakes';
});

describe('row 4: while shakesLive is false, nothing about shakes is read', () => {
  it('sample 4 reads with no second mark, its sale\'s pin, and no empty line', () => {
    const { page, problems } = readIdeaView(sample(4));
    expect(problems).toEqual([]);
    expect(page.held).toBeNull();
    expect(page.pins.map((p) => p.kind)).toEqual(['sold_at_line']);
    expect(page.pinsLegend.map((e) => e.kind)).toEqual(['sold_at_line']);
    expect(page.noPins).toBeNull();
    expect(page.morePins).toBeNull();
  });
  it('a view that wrongly sends a second mark, a shake pin, its legend entry and a count reads as if it had not', () => {
    const wrong = wrong4();
    expect(checkIdeaView(wrong).problems).toEqual(expect.arrayContaining([
      { path: 'held', rule: 'C-7' }, { path: 'pins[0].kind', rule: 'C-9' }, { path: 'morePins', rule: 'C-17' },
    ]));
    const read = readIdeaView(wrong);
    expect(read.problems).toEqual([]);
    expect(read.page).toEqual(readIdeaView(sample(4)).page);
  });
  it('a view that wrongly sends the empty line reads with none', () => {
    const wrong = planted(4, (v) => { v.pins = []; v.pinsLegend = []; v.noPins = 'Nothing has shaken it yet.'; });
    expect(checkIdeaView(wrong).problems).toEqual([{ path: 'noPins', rule: 'C-11' }]);
    const read = readIdeaView(wrong);
    expect(read.problems).toEqual([]);
    expect(read.page.noPins).toBeNull();
    expect(read.page.chart).not.toBeNull();
  });
  it('sample 8, selling with shakes not live, reads with no empty line even when one is sent', () => {
    const read = readIdeaView(planted(8, (v) => { v.noPins = 'Nothing has shaken it yet.'; }));
    expect(read.page.noPins).toBeNull();
    expect(read.page.held).toBeNull();
  });
  it('a view with no shakesLive at all claims nothing about shakes either', () => {
    const read = readIdeaView(planted(1, (v) => del(v, 'shakesLive')));
    expect(read.page.held).toBeNull();
    expect(read.page.pins).toEqual([]);
    expect(read.page.pinsLegend).toEqual([]);
    // Its shake claims are taken out before the parts are checked, so its one problem is the missing field, and the
    // chart stays (it is not dropped for the shake pin it sent).
    expect(read.problems).toEqual([{ path: 'shakesLive', rule: 'C-7' }]);
    expect(read.page.chart).toEqual(readIdeaView(sample(1)).page.chart);
  });
  it('the control: with shakes live, sample 1 keeps its second mark and its shake pin', () => {
    const { page } = readIdeaView(sample(1));
    expect(page.held).toEqual(sample(1).held);
    expect(page.pins.map((p) => p.kind)).toEqual(['shake']);
  });
  it('the reader leaves the view it was given as it was', () => {
    for (const view of [wrong4(), planted(8, (v) => { v.noPins = 'Nothing has shaken it yet.'; v.morePins = '3 more shakes'; })]) {
      const before = JSON.stringify(view);
      readIdeaView(view);
      expect(JSON.stringify(view)).toBe(before);
    }
  });
});

// ── ROW 5 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const PLOT = {
  left: CHART_BOX.padLeft,
  right: CHART_BOX.width - CHART_BOX.padRight,
  top: CHART_BOX.padTop,
  bottom: CHART_BOX.height - CHART_BOX.padBottom,
};
const CHART_SAMPLES = [1, 2, 3, 4, 5, 8, 9, 10, 11, 12];
const geometryOf = (n) => { const v = sample(n); return { v, g: chartGeometry(v.chart) }; };
/** Every number a result holds is finite. */
const allFinite = (value) => leaves(value).numbers.every(Number.isFinite);
/** A small chart for the edge rows. */
const chartFrom = (points, extra = {}) => ({
  points: points.map((p, i) => (p === null
    ? { i, idea: null, context: null, final: false }
    : { i, idea: p[0], context: p[1], final: true })),
  sessions: 30,
  key: { idea: { label: 'This idea', text: '0.00%', dir: 0 }, context: { label: 'XLI', text: '0.00%', dir: 0 } },
  labels: { entry: '2 Nov', today: '3 Nov', review: 'Review date · 15 Dec' },
  ...extra,
});

describe('row 5: the geometry', () => {
  it('the box is 360 by 150 with its paddings, as numbers: the design\'s phone proportion (Amendment C, ID-3)', () => {
    expect(CHART_BOX).toEqual({ width: 360, height: 150, padTop: 16, padRight: 12, padBottom: 16, padLeft: 12 });
  });

  it.each([5, 8])('sample %i: no run reaches, leaves or crosses a point that is not final', (n) => {
    const { v, g } = geometryOf(n);
    const place = new Map(v.chart.points.map((p, k) => [p.i, k]));
    for (const runs of [g.idea, g.context]) {
      for (const run of runs) {
        for (const p of run) expect(v.chart.points[place.get(p.i)].final).toBe(true);
        for (let k = 1; k < run.length; k += 1) expect(place.get(run[k].i)).toBe(place.get(run[k - 1].i) + 1);
      }
    }
    const notFinal = v.chart.points.filter((p) => !p.final).map((p) => p.i);
    expect(notFinal.length).toBeGreaterThan(0);
    expect(g.hollow.map((p) => p.i)).toEqual(notFinal);
  });
  it('sample 8 is cut in 2 runs of 6 around its first point that is not final', () => {
    const { g } = geometryOf(8);
    expect(g.idea.map((run) => run.map((p) => p.i))).toEqual([[0, 1, 2, 3, 4, 5], [7, 8, 9, 10, 11, 12]]);
    expect(g.context.map((run) => run.map((p) => p.i))).toEqual(g.idea.map((run) => run.map((p) => p.i)));
  });
  it.each(CHART_SAMPLES)('sample %i: every final point is in a run, at the height of its value', (n) => {
    const { v, g } = geometryOf(n);
    const finals = v.chart.points.filter((p) => p.final);
    expect(g.idea.flat().map((p) => p.i)).toEqual(finals.map((p) => p.i));
    expect(g.context.flat().map((p) => p.i)).toEqual(finals.map((p) => p.i));
    // One range for both lines: a higher value sits higher, across the two lines alike.
    const marks = [
      ...g.idea.flat().map((p, k) => ({ value: finals[k].idea, y: p.y })),
      ...g.context.flat().map((p, k) => ({ value: finals[k].context, y: p.y })),
      { value: 0, y: g.zeroY },
    ];
    for (const a of marks) for (const b of marks) if (a.value > b.value) expect(a.y).toBeLessThan(b.y);
  });
  it.each([5, 8])('sample %i: each point that is not final sits on the zero level', (n) => {
    const { g } = geometryOf(n);
    for (const p of g.hollow) expect(p.y).toBe(g.zeroY);
  });
  it.each(CHART_SAMPLES)('sample %i: the range holds every value, zero and the level, inside the paddings', (n) => {
    const { g } = geometryOf(n);
    const ys = [...g.idea.flat(), ...g.context.flat(), ...g.hollow].map((p) => p.y);
    ys.push(g.zeroY);
    if (g.line) ys.push(g.line.y);
    for (const y of ys) {
      expect(y).toBeGreaterThan(PLOT.top);
      expect(y).toBeLessThan(PLOT.bottom);
    }
  });
  it('sample 12: its level sits below every value and still inside the range', () => {
    const { v, g } = geometryOf(12);
    expect(Math.min(...v.chart.points.map((p) => p.idea), ...v.chart.points.map((p) => p.context))).toBeGreaterThan(v.chart.line.at);
    expect(g.line.y).toBeGreaterThan(g.zeroY);
    expect(g.line.y).toBeLessThan(PLOT.bottom);
  });
  it('a chart whose values all sit well above zero still holds the zero level, below every point', () => {
    // No sample is far enough from zero for its headroom to miss it, so this chart is.
    const g = chartGeometry(chartFrom([[5, 4], [6, 5], [7, 6]]));
    expect(g.zeroY).toBeGreaterThan(PLOT.top);
    expect(g.zeroY).toBeLessThan(PLOT.bottom);
    for (const p of [...g.idea.flat(), ...g.context.flat()]) expect(p.y).toBeLessThan(g.zeroY);
  });
  it('the level is null for an idea of several names', () => {
    expect(geometryOf(3).g.line).toBeNull();
  });
  it.each(CHART_SAMPLES)('sample %i: index 0 and the last session sit on the two paddings, and today before the end', (n) => {
    const { v, g } = geometryOf(n);
    expect(g.startX).toBe(PLOT.left);
    expect(g.endX).toBe(PLOT.right);
    const last = v.chart.points[v.chart.points.length - 1].i;
    expect(g.todayX).toBeCloseTo(PLOT.left + (last / v.chart.sessions) * (PLOT.right - PLOT.left), 9);
    expect(g.todayX).toBeLessThan(g.endX);
    for (const p of g.idea.flat()) expect(p.x).toBeCloseTo(PLOT.left + (p.i / v.chart.sessions) * (PLOT.right - PLOT.left), 9);
  });
  it.each(CHART_SAMPLES)('sample %i: every number returned is finite', (n) => {
    const { v, g } = geometryOf(n);
    expect(allFinite(g)).toBe(true);
    expect(allFinite(pinGeometry(v.pins, v.chart))).toBe(true);
  });
  it('a chart with every value 0 gives finite numbers, with zero in the middle', () => {
    const g = chartGeometry(chartFrom([[0, 0], [0, 0], [0, 0]]));
    expect(allFinite(g)).toBe(true);
    expect(g.zeroY).toBeCloseTo(PLOT.top + (PLOT.bottom - PLOT.top) / 2, 9);
  });
  it('a chart of 1 point that is not final gives finite numbers, and no run', () => {
    const g = chartGeometry(chartFrom([null]));
    expect(allFinite(g)).toBe(true);
    expect(g.idea).toEqual([]);
    expect(g.hollow).toHaveLength(1);
  });
  it.each([
    ['the largest values a number holds', [[1e308, -1e308], [-1e308, 1e308]]],
    ['values far below 1%', [[1e-12, -1e-12], [2e-12, 0]]],
    ['1 value far from 0', [[5000, 4999.99]]],
  ])('a chart with %s gives finite numbers inside the paddings', (_why, points) => {
    const g = chartGeometry(chartFrom(points, { line: { label: 'Its line', at: -1e300 } }));
    expect(allFinite(g)).toBe(true);
    for (const p of [...g.idea.flat(), ...g.context.flat()]) {
      expect(p.y).toBeGreaterThanOrEqual(PLOT.top);
      expect(p.y).toBeLessThanOrEqual(PLOT.bottom);
    }
  });
  it('no chart gives no positions', () => {
    expect(chartGeometry(null)).toBeNull();
    expect(pinGeometry([], null)).toEqual([]);
    expect(pinGeometry(null, sample(1).chart)).toEqual([]);
  });

  it('sample 1: its pin sits at the middle of its 2 sessions, on the drawn line halfway between them', () => {
    const { v, g } = geometryOf(1);
    const [pin] = pinGeometry(v.pins, v.chart);
    const start = g.idea.flat().find((p) => p.i === 5);
    const end = g.idea.flat().find((p) => p.i === 6);
    expect(pin.x).toBeCloseTo((start.x + end.x) / 2, 9);
    expect(pin.fromX).toBe(start.x);
    expect(pin.toX).toBe(end.x);
    expect(pin.y).toBeCloseTo((start.y + end.y) / 2, 9);
  });
  // The drawn line's height at x, read off the runs chartGeometry returns (by x, not by index), or null.
  const drawnYAt = (g, x) => {
    for (const run of g.idea) {
      for (let k = 0; k < run.length; k += 1) {
        if (Math.abs(run[k].x - x) < 1e-9) return run[k].y;
        const next = run[k + 1];
        if (next && run[k].x < x && x < next.x) return run[k].y + (next.y - run[k].y) * ((x - run[k].x) / (next.x - run[k].x));
      }
    }
    return null;
  };
  it.each(CHART_SAMPLES)('sample %i: every pin sits on the drawn line wherever the line passes its x (spec §4)', (n) => {
    const { page } = readIdeaView(sample(n));
    const g = chartGeometry(page.chart);
    const pins = pinGeometry(page.pins, page.chart);
    let onLine = 0;
    for (const pin of pins) {
      const y = drawnYAt(g, pin.x);
      if (y !== null) { expect(pin.y).toBeCloseTo(y, 9); onLine += 1; }
    }
    // Every sample's pins but sample 9's delisting (on a close that is not final) have a line under them.
    expect(onLine).toBe(n === 9 ? pins.length - 1 : pins.length);
  });
  it('a pin over 4 sessions sits on the point in its middle', () => {
    const chart = chartFrom([[0.2, 0], [0.4, 0], [1.1, 0], [0.9, 0], [-1.3, 0], [-0.8, 0], [-2.2, 0]]);
    const [pin] = pinGeometry([{ kind: 'shake', from: 2, to: 6, fact: 'A shake' }], chart);
    expect(pin.y).toBe(chartGeometry(chart).idea.flat().find((p) => p.i === 4).y);
  });
  it('a pin where no drawn line passes sits on the last final point at or before its end', () => {
    const v = sample(8);
    const [pin] = pinGeometry([{ kind: 'sold_at_line', from: 6, to: 6, fact: 'A sale' }], v.chart);
    const before = chartGeometry(v.chart).idea.flat().find((p) => p.i === 5);
    expect(pin.y).toBe(before.y);
    const v9 = sample(9);
    const [delisting] = pinGeometry(v9.pins, v9.chart);
    expect(delisting.y).toBe(chartGeometry(v9.chart).idea.flat().find((p) => p.i === 9).y);
  });
  it('a pin across a close that is not final sits on its end, the last final point at or before it', () => {
    const chart = chartFrom([[0.5, 0], null, [2.5, 0], [3, 0]]);
    const [pin] = pinGeometry([{ kind: 'shake', from: 0, to: 2, fact: 'A shake' }], chart);
    expect(pin.y).toBe(chartGeometry(chart).idea.flat().find((p) => p.i === 2).y);
  });
  it('a chart of 100 000 final points still gives its positions', () => {
    const points = Array.from({ length: 100000 }, (_, i) => [i % 7, -(i % 5)]);
    const chart = chartFrom(points, { sessions: 100000 });
    expect(() => chartGeometry(chart)).not.toThrow();
    expect(allFinite(pinGeometry([{ kind: 'shake', from: 10, to: 20, fact: 'A shake' }], chart))).toBe(true);
  });
  it('a pin with no final point at or before it sits on the zero level', () => {
    const chart = chartFrom([null, null, [1.5, 0.4], [2.1, 0.6]]);
    const [pin] = pinGeometry([{ kind: 'shake', from: 0, to: 1, fact: 'A shake' }], chart);
    expect(pin.y).toBe(chartGeometry(chart).zeroY);
    expect(allFinite(pin)).toBe(true);
  });
});

// ── ROW 6 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('row 6: the pin selected on opening, and the nights', () => {
  it.each([
    [1, 0],
    [3, 1],
    [10, 4],
  ])('sample %i opens on pin %i', (n, k) => {
    expect(openingPin(sample(n).pins)).toBe(k);
  });
  it('sample 3\'s 2 pins end on the same session: the later in the list wins', () => {
    const { pins } = sample(3);
    expect(pins[0].to).toBe(pins[1].to);
    expect(openingPin(pins)).toBe(1);
  });
  it('the greatest end wins wherever it sits in the list', () => {
    expect(openingPin([{ to: 9 }, { to: 4 }, { to: 6 }])).toBe(0);
    expect(openingPin([{ to: 3 }, { to: 5 }, { to: 5 }])).toBe(2);
  });
  it('no pin opens on an empty list, or on no list', () => {
    expect(openingPin([])).toBe(-1);
    expect(openingPin(null)).toBe(-1);
  });
  it('a pin\'s night is the place in the list it names (IA-5)', () => {
    const v = sample(10);
    expect(v.pins.map((p) => nightOf(p, v.nights).i)).toEqual([9, 12, 13, 16, 18]);
    expect(nightOf({ kind: 'shake' }, v.nights)).toBeNull();
    expect(nightOf({ night: 6 }, v.nights)).toBeNull();
  });
  it('the newest night is the last in the list, or null', () => {
    expect(lastNight(sample(11).nights).i).toBe(11);
    expect(lastNight(sample(6).nights)).toBeNull();
    expect(lastNight(null)).toBeNull();
  });
  it('last night is not drawn twice when the pin points to it', () => {
    const v = sample(1);
    expect(repeatsLastNight(v.pins[0], v.nights)).toBe(false);
    expect(repeatsLastNight({ ...v.pins[0], night: 11 }, v.nights)).toBe(true);
    expect(repeatsLastNight({ ...v.pins[0], night: undefined }, v.nights)).toBe(false);
    expect(repeatsLastNight(v.pins[0], [])).toBe(false);
  });
});

// ── ROW 7 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('row 7: the reader makes no string and no figure', () => {
  // Each sample as it is, and marked (every word its own, progress apart from its day), so a word or a figure the
  // samples share cannot pass for the view's own.
  it.each([
    ...FILES.map((file) => [file, JSON.parse(textOf(file))]),
    ...FILES.map((file, k) => [`${file}, marked`, marked(k + 1)]),
  ])('every string and number the reader returns for %s is one of the sample\'s own', (_file, view) => {
    const own = leaves(view);
    const strings = new Set(own.strings);
    const numbers = new Set(own.numbers);
    const out = leaves(readIdeaView(view).page);
    expect(out.strings.length).toBeGreaterThan(0);
    for (const s of out.strings) expect(strings.has(s), s).toBe(true);
    for (const x of out.numbers) expect(numbers.has(x), String(x)).toBe(true);
  });
});

// ── ROW 10 ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Every module a source names: import and export lines, any `import(` and any `require(`. A line counts wherever it
 * starts: at the start of a line, after a semicolon, or after a closing comment mark.
 */
function importsOf(source) {
  const named = [];
  const start = String.raw`(?:^|;|\*\/)\s*`;
  for (const m of source.matchAll(new RegExp(`${start}(?:import|export)\\s[^;]*?\\bfrom\\s*['"]([^'"]+)['"]`, 'gm'))) named.push(m[1]);
  for (const m of source.matchAll(new RegExp(`${start}import\\s*['"]([^'"]+)['"]`, 'gm'))) named.push(m[1]);
  return { named, calls: [...source.matchAll(/\bimport\s*\(|\brequire\s*\(/g)].length };
}
const SOURCE = readFileSync(path.join(HERE, 'ideaPageModel.js'), 'utf8');

/** What row 10 lists for a module whose name, or a pattern, is chosen at run time: it cannot be read, so it is barred. */
const CHOSEN = '(a module chosen at run time)';
/**
 * The modules a source loads at run time: the name each import() and require() is given, and each pattern it hands to
 * import.meta.glob(), read from its syntax tree, so words in a string that only look like one are not counted. A name
 * or pattern chosen at run time is listed as CHOSEN. Amendment C (ID-28). So is each member of import.meta read by a
 * name in brackets, each naming of createRequire, which makes a require() of another name, each require that is not
 * called by its own name, and each eval: what they load cannot be read. Node's getBuiltinModule() is read as a load of
 * the module it names, and new URL(name, import.meta.url), which the bundler follows, as a load of its name. A call
 * written with ?. is read like any other.
 * What a scan cannot read is a name built from strings, or code run through Function or the module runner's own
 * names: those are deliberate evasions, for review to catch (BUILD_RULES §11).
 */
function runTimeLoadsOf(source) {
  const out = [];
  const written = (n) => {
    if (n && n.type === 'StringLiteral') return n.value;
    if (n && n.type === 'TemplateLiteral' && n.expressions.length === 0) return n.quasis[0].value.cooked;
    return CHOSEN;
  };
  const isMeta = (n) => n && n.type === 'MetaProperty' && n.meta.name === 'import';
  const isMember = (n) => n && (n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression');
  // Each require that a call names by its own name: any other is passed on.
  const called = new Set();
  const stack = [parse(source, { sourceType: 'module', plugins: ['jsx'] }).program];
  while (stack.length) {
    const node = stack.pop();
    if (node.type === 'ImportExpression') out.push(written(node.source));
    if (isMember(node) && node.computed && isMeta(node.object)) out.push(CHOSEN);
    if (node.type === 'Identifier' && (node.name === 'createRequire' || node.name === 'eval')) out.push(CHOSEN);
    if (node.type === 'Identifier' && node.name === 'require' && !called.has(node)) out.push(CHOSEN);
    if (node.type === 'NewExpression' && node.callee.type === 'Identifier' && node.callee.name === 'URL') {
      const base = node.arguments[1];
      if (isMember(base) && !base.computed && isMeta(base.object) && base.property.name === 'url') out.push(written(node.arguments[0]));
    }
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression') {
      const c = node.callee;
      const named = (name) => isMember(c) && !c.computed && c.property.name === name;
      if (c.type === 'Identifier' && c.name === 'require') called.add(c);
      if (c.type === 'Import' || (c.type === 'Identifier' && c.name === 'require')) out.push(written(node.arguments[0]));
      else if (named('glob') && isMeta(c.object)) {
        const first = node.arguments[0];
        for (const p of first && first.type === 'ArrayExpression' ? first.elements : [first]) out.push(written(p));
      } else if (named('getBuiltinModule')) out.push(written(node.arguments[0]));
    }
    for (const [key, v] of Object.entries(node)) {
      if (key === 'loc' || key === 'extra' || key.endsWith('Comments')) continue;
      if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') stack.push(x); } else if (v && typeof v.type === 'string') stack.push(v);
    }
  }
  return out;
}
/**
 * The modules a source's import and export lines name, read from its syntax tree: the line-by-line reading above
 * misses a semicolon in a comment inside a list, a comment before the name, and a line run on after a brace.
 */
function staticLoadsOf(source) {
  return parse(source, { sourceType: 'module', plugins: ['jsx'] }).program.body
    .filter((s) => ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(s.type) && s.source)
    .map((s) => s.source.value);
}
/** The folder's files of the kinds row 10 reads, in its subfolders too, as paths from the folder. Amendment C (ID-28). */
function folderFiles(dir = '') {
  const out = [];
  for (const e of readdirSync(path.join(HERE, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...folderFiles(rel));
    else if (/\.([mc]?js|jsx|[mc]?ts|tsx)$/.test(e.name)) out.push(rel);
  }
  return out;
}

describe('row 10: the boundaries', () => {
  it('the model imports one module, the plain list of slot keys, and loads nothing at run time', () => {
    expect(importsOf(SOURCE)).toEqual({ named: ['../../data/practiceFieldSlots.js'], calls: 0 });
  });
  it('the list of slot keys imports nothing', () => {
    const slots = readFileSync(path.join(HERE, '..', '..', 'data', 'practiceFieldSlots.js'), 'utf8');
    expect(importsOf(slots)).toEqual({ named: [], calls: 0 });
  });
  it('the model names no browser API', () => {
    expect(SOURCE).not.toMatch(/\b(window|document|navigator|localStorage|sessionStorage|fetch|XMLHttpRequest|requestAnimationFrame|ResizeObserver|IntersectionObserver|MutationObserver|addEventListener|setTimeout|setInterval)\b/);
  });
  // Slice I2 changed this row (its build report, F1 and IQ-37): the page's own .jsx files draw with React, and its jsdom
  // test draws them with react-dom's client. So `react` is allowed in a .jsx file and `react-dom/client` in a .test.jsx
  // file; every other React module stays barred from every file, as before. The other bars hold for every file.
  // Amendment C (ID-28) widened it: it walks the folder's subfolders, the fixtures' helper among them, and reads every
  // file's import(), require() and import.meta.glob() as well as its import and export lines. A module chosen at run time
  // cannot be read, so it is barred, and so is Node's own module of that name, whose createRequire makes a require() of
  // another name. The row's last lines are its control; the next row is the run-time scan's.
  it('no file of the folder imports from api/, scripts/, the hub\'s folder or the Film Room\'s, and React only where the page draws or its test does', () => {
    const reactAllowed = (f, spec) => (f.endsWith('.jsx') && spec === 'react') || (f.endsWith('.test.jsx') && spec === 'react-dom/client');
    const barred = (f, spec) => spec === CHOSEN || /(^|\/)(api|scripts)\/|CommandCenter|filmRoomV2/.test(spec)
      || /^(node:)?module$/.test(spec) || (/^react(-dom)?(\/|$)/.test(spec) && !reactAllowed(f, spec));
    const files = folderFiles();
    expect(files).toEqual(expect.arrayContaining(['ideaPageModel.js', 'ideaPageModel.test.js', '__fixtures__/markedView.js']));
    for (const f of files) {
      const source = readFileSync(path.join(HERE, f), 'utf8');
      for (const spec of [...importsOf(source).named, ...staticLoadsOf(source), ...runTimeLoadsOf(source)]) {
        expect(barred(f, spec), `${f} loads ${spec}`).toBe(false);
      }
    }
    const cases = [['a.js', 'react'], ['a.mjs', 'react-dom/client'], ['a.jsx', '../../../api/b.js'], ['a.jsx', '../../../scripts/b.mjs'],
      ['a.jsx', '../CommandCenter/c.js'], ['a.jsx', '../filmRoomV2/d.js'], ['a.jsx', 'react-dom'], ['a.jsx', 'react-dom/client'],
      ['a.jsx', 'react-dom/server'], ['a.jsx', 'react/jsx-runtime'], ['a.test.js', 'react-dom/client'], ['a.test.jsx', 'react-dom'],
      ['__fixtures__/a.js', '../../../../api/b.js'], ['a.js', CHOSEN], ['a.js', '../CommandCenter/**/*.js'], ['a.js', 'node:module'], ['a.js', 'module'],
      ['a.jsx', 'react'], ['a.test.jsx', 'react'], ['a.test.jsx', 'react-dom/client'], ['a.js', './ideaPageModel'], ['__fixtures__/a.js', '../ideaPageModel.js'],
      ['a.js', './module.js']];
    expect(cases.map(([f, spec]) => barred(f, spec))).toEqual([
      true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, false, false, false, false, false, false,
    ]);
  });
  it('the run-time scan finds each import(), require() and import.meta.glob(), by name or chosen at run time, and passes words in a string (its control)', () => {
    const planted = [
      "const a = await import('../../../api/b.js');",
      'const c = import(`../CommandCenter/d.js`);',
      'const e = import(where);',
      "const f = require('react-dom');",
      "const g = import.meta.glob('../../screens/filmRoomV2/**/*.js', { eager: true });",
      "const h = import.meta.glob(['./a.js', '../../../scripts/*.mjs']);",
      'const i = import.meta.glob(patterns);',
      "const j = import.meta['glob']('../../../api/*.js');",
      "const load = createRequire(import.meta.url); const k = load('../../../api/x.js');",
      "const l = process.getBuiltinModule('node:module');",
      "const r = require; const s = r('../../../api/y.js');",
      "const t = require?.('../../../api/z.js');",
      "const u = eval('1');",
      "const w = new URL('../../../api/w.js', import.meta.url);",
      "const v = import.meta?.glob('./b.js');",
      "const words = \"import('../../../api/c.js')\";",
      'const url = import.meta.url;',
    ].join('\n');
    expect(runTimeLoadsOf(planted).sort()).toEqual([
      '../../../api/b.js', '../CommandCenter/d.js', CHOSEN, 'react-dom', '../../screens/filmRoomV2/**/*.js', './a.js',
      '../../../scripts/*.mjs', CHOSEN, CHOSEN, CHOSEN, 'node:module', CHOSEN, '../../../api/z.js', CHOSEN,
      '../../../api/w.js', './b.js',
    ].sort());
    // The import and export lines, read from the syntax tree, in their order; words in a string are not a line.
    const lines = [
      "import {\n  a, // one; two\n  b,\n} from '../../../api/a.js';",
      "import c from /* its name */ '../../../api/c.js';",
      "function f() {}export * from '../../../api/e.js';",
      "export { g } from '../CommandCenter/g.js';",
      "import './bare.js';",
      "const words = \"import x from '../../../api/q.js'\";",
    ].join('\n');
    expect(staticLoadsOf(lines)).toEqual(['../../../api/a.js', '../../../api/c.js', '../../../api/e.js', '../CommandCenter/g.js', './bare.js']);
    // The run-time scan reads the files too: each of the folder's files parses, and none loads a module at run time.
    for (const f of folderFiles()) expect(runTimeLoadsOf(readFileSync(path.join(HERE, f), 'utf8')), f).toEqual([]);
    // The walk reaches the subfolders: the fixtures' helper is a file of its own there, read like the rest.
    expect(folderFiles().filter((f) => f.includes('/'))).toEqual(expect.arrayContaining(['__fixtures__/markedView.js']));
  });
  it('the scan finds each way of naming a module (its control)', () => {
    const planted = [
      "import React from 'react';",
      "import {\n  a,\n  b,\n} from '../../../api/_utils/practiceField/bookView.js';",
      "export { x } from '../CommandCenter/hub/x.js';",
      "export * from '../../screens/filmRoomV2/y.js';",
      "import '../../../scripts/idea-page/build-sample-views.mjs';",
      // Joined from pieces, so this file's own text holds no such line for the folder scan below to find.
      ["import { a } from './a.js';", "import b from '../../../api/b.js';"].join(' '),
      ['/* a note */', "import 'react-dom';"].join(' '),
    ].join('\n');
    expect(importsOf(planted).named).toEqual([
      'react', '../../../api/_utils/practiceField/bookView.js', '../CommandCenter/hub/x.js', '../../screens/filmRoomV2/y.js',
      './a.js', '../../../api/b.js',
      '../../../scripts/idea-page/build-sample-views.mjs', 'react-dom',
    ]);
    expect(importsOf("const m = await import('react');\nconst n = require(name);").calls).toBe(2);
  });
});
