// scripts/experiments/observation-first-paper-test/observation.test.js
//
// The observation-first paper test: the sheet, the reading's checks, the desk's checks, the answer rules, the counts
// and the fetch guards. No network, no store, no model.

import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  SPY, SECTOR_FUNDS, FUND_OF_SECTOR, calendarSessions, seriesOf, sliceTo, retOver, participationAt, groupReadingsOf, groupsOnSheet,
  downDaysIn, downDayReadingOf, eventPicksOf, sheetInputsOf, newsWindowOf, searchBodyOf, KNOWN_SITES, knownSite, shownOf, readingTool,
  readingRequest, checkReading, sheetOf, emptySheetOf, quietSheetOf, companyNameOf, isIsoDay, participationPair,
} from './sheet.mjs';
import { deskTool, deskRequest, checkIdea, checkAnswer, DIRECTIONS, KIND_NEEDS, sharedSectorOf } from './desk.mjs';
import { answerOf, basketPath, sessionOnOrAfter, moneyWordOf, ANSWERS, MONEY } from './answers.mjs';
import { countsOf } from './counts.mjs';
import { fetchSeries, insideMarketHours } from './bars.mjs';
import { runWindowOpen, fakePayloads, OFFSETS, HISTORY } from './runtime.mjs';
import { writeVerbGrep } from '../directions-paper-test/lib.mjs';
import { DIRECTIONS as ROUND1 } from '../directions-paper-test/directions.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const L = '2026-12-02';
const SESSIONS = calendarSessions(L, 100);

/** Prices from daily moves: `moves[sym]` is a function (i) → the move into session i (0 for i = 0). */
function pricesOf(moves, sessions = SESSIONS) {
  const close = {};
  for (const [sym, f] of Object.entries(moves)) {
    let c = 100;
    close[sym] = {};
    sessions.forEach((d, i) => { if (i > 0) c *= 1 + f(i); close[sym][d] = c; });
  }
  return { sessions, close };
}
const flat = () => 0;
const allFunds = (f = flat) => Object.fromEntries(SECTOR_FUNDS.map((s) => [s.fund, f]));

describe('the calendar and the prices', () => {
  it('walks back the calendar of record: Thanksgiving is not a session, 2 Dec is the last', () => {
    expect(SESSIONS.at(-1)).toBe(L);
    expect(SESSIONS).not.toContain('2026-11-26');
    expect(SESSIONS).toContain('2026-11-27');
    expect(SESSIONS.length).toBe(100);
    expect(calendarSessions('2026-11-26', 5)).toBeNull(); // a holiday is not a last session
  });
  it('the dates are 20, 15, 10 and 0 sessions before L, with 60 sessions before D1', () => {
    expect(OFFSETS).toEqual({ D1: 20, D2: 15, D3: 10, D4: 0 });
    expect(HISTORY).toBeGreaterThanOrEqual(60);
  });
  it('a series is the store mapper over the payload: the adjusted close, duplicates counted and not kept', () => {
    const s = seriesOf([{ date: '2026-12-02', close: 10, adjusted_close: 9, high: 11, low: 8 }, { date: '2026-12-02', close: 20, adjusted_close: 20, high: 21, low: 19 }, { date: '2026-12-01', close: 5, high: 6, low: 4 }]);
    expect(s.close).toEqual({ '2026-12-02': 9, '2026-12-01': 5 });
    expect(s.duplicates).toBe(1);
    expect(s.last).toBe('2026-12-02');
  });
  it('a missing bar never shifts a stock: returns are by the calendar session, null across the gap', () => {
    const px = pricesOf({ A: () => 0.01 });
    const d = SESSIONS[50];
    const kept = { ...px.close.A };
    delete kept[d];
    const gap = { sessions: SESSIONS, close: { A: kept } };
    expect(retOver(gap, 'A', 50, 1)).toBeNull();
    expect(retOver(gap, 'A', 51, 1)).toBeNull();
    expect(retOver(gap, 'A', 52, 1)).toBeCloseTo(0.01, 12);
    expect(retOver(gap, 'A', 51, 2)).toBeCloseTo(1.01 ** 2 - 1, 12);
  });
});

describe('rule 12: no look-ahead', () => {
  const cands = [{ symbol: 'A', sector: 'Technology' }, { symbol: 'B', sector: 'Technology' }, { symbol: 'C', sector: 'Energy' }];
  const base = pricesOf({ [SPY]: (i) => (i % 7 === 0 ? -0.006 : 0.002), A: (i) => 0.003 * Math.sin(i), B: (i) => 0.004 * Math.cos(i), C: (i) => (i % 5 === 0 ? 0.02 : -0.001), ...allFunds((i) => 0.001 * Math.sin(i / 3)) });
  const D = SESSIONS[80];
  it('a sheet for a date uses no bar dated after it: every close after the date planted differently, the readings are equal', () => {
    const planted = { sessions: base.sessions, close: {} };
    for (const [sym, c] of Object.entries(base.close)) planted.close[sym] = Object.fromEntries(Object.entries(c).map(([d, v]) => [d, d > D ? v * 3.7 : v]));
    expect(sheetInputsOf(planted, D, cands)).toEqual(sheetInputsOf(base, D, cands));
    // a positive control: the same plant ON the date changes the readings
    const onDate = { sessions: base.sessions, close: {} };
    for (const [sym, c] of Object.entries(base.close)) onDate.close[sym] = Object.fromEntries(Object.entries(c).map(([d, v]) => [d, d >= D ? v * 3.7 : v]));
    expect(sheetInputsOf(onDate, D, cands)).not.toEqual(sheetInputsOf(base, D, cands));
  });
  it('sliceTo drops every session and close after the date', () => {
    const px = sliceTo(base, D);
    expect(px.sessions.at(-1)).toBe(D);
    expect(Object.keys(px.close.A).every((d) => d <= D)).toBe(true);
  });
  it('the news window ends at the date\'s close instant (an early close too) and starts 7 × 24 hours before it', () => {
    const w = newsWindowOf('2026-11-27'); // the day after Thanksgiving closes at 1 pm ET
    expect(w.endPublishedDate).toBe('2026-11-27T18:00:00.000Z');
    expect(w.startPublishedDate).toBe('2026-11-20T18:00:00.000Z');
    expect(w.firstDay).toBe('2026-11-21');
    expect(w.lastDay).toBe('2026-11-27');
    expect(newsWindowOf('2026-12-02').endPublishedDate).toBe('2026-12-02T21:00:00.000Z');
    const body = searchBodyOf('Apple', w);
    expect(body.endPublishedDate).toBe(w.endPublishedDate);
    expect(Object.hasOwn(body, 'decisions')).toBe(false);
    expect(body).toMatchObject({ type: 'auto', numResults: 10, contents: { highlights: true } });
  });
  it('no search result published after the close (or before the window, or undated) is shown', () => {
    const w = newsWindowOf('2026-12-02');
    const at = (iso) => ({ title: iso, url: `https://www.reuters.com/${iso}`, publishedDate: iso, highlights: ['x'] });
    const results = [at('2026-12-02T21:00:00.001Z'), at('2026-12-02T21:00:00.000Z'), { title: 'none', url: 'https://reuters.com/n' }, at('2026-11-25T20:59:59.999Z'), at('2026-11-25T21:00:00.000Z'), at('2026-12-03T01:00:00.000Z')];
    const s = shownOf(results, w, 'Apple');
    expect(s.shown.map((t) => t.title)).toEqual(['2026-12-02T21:00:00.000Z', '2026-11-25T21:00:00.000Z']);
    expect(s.noDate).toBe(1);
    expect(s.outside).toBe(3);
    expect(s.shown.map((t) => t.n)).toEqual([1, 2]);
  });
  it('the top five are the first five inside the window, in Exa\'s order; extracts are cut at 400 characters', () => {
    const w = newsWindowOf('2026-12-02');
    const results = Array.from({ length: 8 }, (_, k) => ({ title: `t${k}`, url: `https://x${k}.com/a`, publishedDate: '2026-12-01T12:00:00Z', highlights: ['y'.repeat(500)] }));
    const s = shownOf(results, w, 'Apple');
    expect(s.shown.map((t) => t.title)).toEqual(['t0', 't1', 't2', 't3', 't4']);
    expect(s.shown[0].extract.length).toBe(400);
  });
});

describe('§3.1 group readings', () => {
  const cands = [
    { symbol: 'T1', sector: 'Technology' }, { symbol: 'T2', sector: 'Technology' }, { symbol: 'T3', sector: 'Technology' }, { symbol: 'T4', sector: 'Technology' },
    { symbol: 'E1', sector: 'Energy' },
  ];
  // Funds: XLK best, XLE worst; others ranked by a fixed step. SPY flat.
  const fundMoves = Object.fromEntries(SECTOR_FUNDS.map((s, k) => [s.fund, () => 0.0005 * (5 - k)]));
  const moves = { [SPY]: flat, ...fundMoves, XLK: () => 0.004, XLE: () => -0.004,
    T1: () => 0.003, T2: () => 0.002, T3: (i) => (i > 90 ? 0.01 : -0.002), T4: () => -0.001, E1: () => 0.001 };
  const px = sliceTo(pricesOf(moves), SESSIONS[99]);
  const groups = groupReadingsOf(px, cands);
  it('ranks the eleven sectors on the fund\'s 20-session return minus SPY\'s', () => {
    expect(groups).toHaveLength(11);
    expect(groups[0]).toMatchObject({ fund: 'XLK', rank: 1, of: 11 });
    expect(groups.at(-1)).toMatchObject({ fund: 'XLE', rank: 11 });
    expect(groups[0].fundRelPts).toBeCloseTo(((1.004 ** 20) - 1) * 100, 9);
  });
  it('participation is the share of the sector\'s candidates beating SPY over 20 sessions, now and 10 sessions earlier', () => {
    const tech = groups.find((g) => g.fund === 'XLK');
    expect(tech).toMatchObject({ partNowOf: 4, partNowAbove: 3, partThenAbove: 2, partThenOf: 4 });
    expect(tech.partNow).toBe(75);
    expect(tech.partThen).toBe(50);
    expect(tech.partMovePts).toBe(25);
    expect(tech.leaders.map((l) => l.symbol)).toEqual(['T3', 'T1', 'T2']);
  });
  it('a candidate equal to SPY does not beat it', () => {
    const p = participationAt(pricesOf({ [SPY]: () => 0.001, A: () => 0.001, B: () => 0.002 }), 50, ['A', 'B']);
    expect(p).toEqual({ share: 50, above: 1, of: 2 });
  });
  it('the sheet holds the top two, the bottom two and any other sector whose participation moved 20 points or more', () => {
    const fake = (rank, move) => ({ rank, partMovePts: move, fund: `F${rank}` });
    const gs = [fake(1, 0), fake(2, 0), fake(3, 19.99), fake(4, 20), fake(5, -20), fake(6, -19.9), fake(7, null), fake(8, 0), fake(9, 0), fake(10, 0), fake(11, 0), { rank: null, partMovePts: 50, fund: 'U' }];
    expect(groupsOnSheet(gs).map((g) => g.rank)).toEqual([1, 2, 4, 5, 10, 11]);
  });
});

describe('§3.2 down-day readings', () => {
  const D = 80;
  it('a down day is SPY falling 0.5% or more, close to close: −0.5% counts, −0.49% does not', () => {
    const px = pricesOf({ [SPY]: (i) => (i === D ? -0.005 : i === D - 1 ? -0.0049 : 0.001) });
    expect(downDaysIn(px, D, 60)).toEqual([D]);
  });
  it('counts the 60 sessions to the date and the last 10; with fewer than 6, "too few" and no names', () => {
    const days = [D - 59, D - 40, D - 30, D - 20, D - 9, D];
    const px = pricesOf({ [SPY]: (i) => (days.includes(i) ? -0.01 : 0.001), A: (i) => (days.includes(i) ? -0.002 : 0.001), B: (i) => (days.includes(i) ? -0.02 : 0.001) });
    const r = downDayReadingOf(sliceTo(px, SESSIONS[D]), [{ symbol: 'A', sector: 'X' }, { symbol: 'B', sector: 'Y' }]);
    expect(r).toMatchObject({ down60: 6, down10: 2, tooFew: false });
    expect(r.names.map((n) => n.symbol)).toEqual(['A', 'B']);
    expect(r.names[0].avgPts).toBeCloseTo(0.8, 9);
    const five = pricesOf({ [SPY]: (i) => (days.slice(1).includes(i) ? -0.01 : 0.001), A: flat });
    expect(downDayReadingOf(sliceTo(five, SESSIONS[D]), [{ symbol: 'A', sector: 'X' }])).toMatchObject({ down60: 5, tooFew: true, names: [] });
  });
  it('the session 60 back is outside the 60 sessions', () => {
    const px = pricesOf({ [SPY]: (i) => (i === D - 60 ? -0.01 : 0.001) });
    expect(downDaysIn(px, D, 60)).toEqual([]);
  });
  it('lists the best eight by average move against SPY', () => {
    const days = [70, 72, 74, 76, 78, 80];
    const syms = Array.from({ length: 10 }, (_, k) => `S${k}`);
    const px = pricesOf({ [SPY]: (i) => (days.includes(i) ? -0.01 : 0), ...Object.fromEntries(syms.map((s, k) => [s, (i) => (days.includes(i) ? -0.01 + 0.001 * k : 0)])) });
    const r = downDayReadingOf(sliceTo(px, SESSIONS[D]), syms.map((s) => ({ symbol: s, sector: 'X' })));
    expect(r.names.map((n) => n.symbol)).toEqual(['S9', 'S8', 'S7', 'S6', 'S5', 'S4', 'S3', 'S2']);
  });
});

describe('§3.3 which companies are searched', () => {
  it('the 16 largest 5-session moves against the own sector fund, in either direction', () => {
    const cands = Array.from({ length: 20 }, (_, k) => ({ symbol: `C${k}`, sector: 'Energy' }));
    const moves = { [SPY]: flat, ...allFunds(), XLE: () => 0.001, ...Object.fromEntries(cands.map((c, k) => [c.symbol, (i) => (i > 94 ? (k % 2 ? 1 : -1) * 0.001 * k : 0)])) };
    const { picks } = eventPicksOf(sliceTo(pricesOf(moves), SESSIONS[99]), [...cands, { symbol: 'NOSECTOR', sector: null }]);
    expect(picks).toHaveLength(16);
    expect(picks[0].symbol).toBe('C19');
    expect(picks.some((p) => p.rel5Pts < 0) && picks.some((p) => p.rel5Pts > 0)).toBe(true);
    expect(picks.map((p) => p.symbol)).not.toContain('C0');
    expect(picks[0].fund).toBe('XLE');
  });
});

describe('the known sites and the reading\'s checks', () => {
  it('the list matches a host or a subdomain, never a substring', () => {
    expect(knownSite('reuters.com', 'Apple')).toBe(true);
    expect(knownSite('www.reuters.com', 'Apple')).toBe(true);
    expect(knownSite('notreuters.com', 'Apple')).toBe(false);
    expect(knownSite('reuters.com.example.io', 'Apple')).toBe(false);
    expect(knownSite('ec.europa.eu', 'Apple')).toBe(true);
    expect(KNOWN_SITES).toContain('sec.gov');
  });
  it('a site containing the company\'s core name (letters and digits only, at least 3) is known', () => {
    expect(knownSite('news.duke-energy.com', 'Duke Energy')).toBe(true);
    expect(knownSite('investor.apple.com', 'Apple')).toBe(true);
    expect(knownSite('hp.com', 'HP')).toBe(false);
    expect(knownSite('someblog.example', 'Apple')).toBe(false);
    expect(knownSite('', 'Apple')).toBe(false);
  });
  const w = newsWindowOf('2026-12-02');
  const shown = [{ n: 1, site: 'www.reuters.com', day: '2026-12-01' }, { n: 2, site: 'someblog.example', day: '2026-12-01' }];
  const ev = (o) => ({ event_found: true, event: { kind: 'results', date: '2026-12-01', direction: 'good', line: 'It reported.', source: 1, ...o } });
  it('passes a known, shown, in-window event', () => {
    expect(checkReading(ev({}), shown, w, 'Apple')).toMatchObject({ found: true, three: true, shapeOk: true, pass: true });
  });
  it('each of the three checks fails on its own', () => {
    expect(checkReading(ev({ source: 3 }), shown, w, 'Apple').checks).toEqual({ source_shown: false, site_known: false, date_inside: true });
    expect(checkReading(ev({ source: 2 }), shown, w, 'Apple').checks).toEqual({ source_shown: true, site_known: false, date_inside: true });
    expect(checkReading(ev({ date: '2026-11-25' }), shown, w, 'Apple').checks).toEqual({ source_shown: true, site_known: true, date_inside: false });
    expect(checkReading(ev({ date: '2026-11-26' }), shown, w, 'Apple').checks.date_inside).toBe(true);
    expect(checkReading(ev({ date: '2026-12-03' }), shown, w, 'Apple').checks.date_inside).toBe(false);
    expect(checkReading(ev({ date: '2026-02-30' }), shown, w, 'Apple').checks.date_inside).toBe(false);
  });
  it('the shape: a line over 140 characters or a kind off the list fails, apart from the three', () => {
    expect(checkReading(ev({ line: 'x'.repeat(141) }), shown, w, 'Apple')).toMatchObject({ three: true, shapeOk: false, pass: false });
    expect(checkReading(ev({ line: 'x'.repeat(140) }), shown, w, 'Apple').pass).toBe(true);
    expect(checkReading(ev({ kind: 'rumour' }), shown, w, 'Apple')).toMatchObject({ three: true, shapeOk: false, pass: false });
  });
  it('no event: event_found false is none found, whatever else is given', () => {
    expect(checkReading({ event_found: false }, shown, w, 'Apple')).toMatchObject({ found: false, pass: false });
    expect(checkReading({ event_found: false, event: ev({}).event }, shown, w, 'Apple')).toMatchObject({ found: false, givenWhenNone: true });
  });
  it('the reading request: the desk\'s identity, then the instruction; a source capped at the number shown; the auto choice', () => {
    const req = readingRequest({ symbol: 'AAPL', sector: 'Technology' }, w, [{ n: 1, title: 'T', site: 'reuters.com', known: true, day: '2026-12-01', extract: 'E' }]);
    expect(req.system[0].text).toMatch(/^You are the player's own agent/);
    expect(req.system[0].text).toMatch(/must rest on one result marked known/);
    expect(req.messages[0].content).toContain('1. Title: T | Site: reuters.com | Known: yes | Date: 2026-12-01 | Extract: E');
    expect(req.tools[0].input_schema.properties.event.properties.source.maximum).toBe(1);
    expect(req.tool_choice.type).toBe('auto');
    expect(isIsoDay('2026-12-01')).toBe(true);
  });
});

// A small sheet for the desk's checks and the answers.
const CANDS = [{ symbol: 'AAA', sector: 'Technology' }, { symbol: 'BBB', sector: 'Technology' }, { symbol: 'CCC', sector: 'Energy' }, { symbol: 'NOS', sector: null }];
const SHEET = { name: 'S', date: SESSIONS[80], items: [
  { id: 'G1', kind: 'group', date: SESSIONS[80], facts: { sector: 'Technology', fund: 'XLK' }, text: 'g' },
  { id: 'P1', kind: 'down_day', sub: 'count', date: SESSIONS[80], facts: {}, text: 'p' },
  { id: 'P2', kind: 'down_day', sub: 'name', date: SESSIONS[80], facts: { symbol: 'CCC', sector: 'Energy' }, text: 'p' },
  { id: 'E1', kind: 'event', date: SESSIONS[78], facts: { symbol: 'CCC', sector: 'Energy', fund: 'XLE' }, text: 'e' },
] };
const IDEA = (o) => ({ observation: 'G1', kind: 'leadership', question: 'Does tech keep its lead?', names: ['AAA', 'BBB'], comparison: 'sector_fund', needs: 'yes', if_yes: 'Keep it.', if_no: 'Drop it.', why_now: 'It leads.', ...o });

describe('§4 the desk: its tool, its request and code\'s checks on each idea', () => {
  it('the tool has the same shape for every sheet and builds no enum from ids or candidates', () => {
    const t = deskTool();
    const text = JSON.stringify(t);
    expect(text).not.toMatch(/"G1"|"AAA"/);
    expect(t.input_schema.properties.ideas.items.properties.observation).toEqual({ type: 'string', description: expect.any(String) });
    expect(t.input_schema.properties.ideas.maxItems).toBe(3);
    expect(t.input_schema.properties.ideas.items.properties.names).toMatchObject({ minItems: 1, maxItems: 4 });
    expect(deskRequest(emptySheetOf('2026-11-17'), CANDS).tools).toEqual(deskRequest(SHEET, CANDS).tools);
    expect(deskTool({ direction: true }).input_schema.required).toEqual(['nothing', 'ideas', 'fits', 'reply']);
  });
  it('the message gives the date, the sheet, the candidates with their company and sector, and the funds', () => {
    const req = deskRequest(SHEET, CANDS);
    const m = req.messages[0].content;
    expect(m).toContain(`The date: ${SHEET.date}.`);
    expect(m).toContain('G1 · group reading · ');
    expect(m).toContain('E1 · company event · ');
    expect(m).toContain('AAA, AAA, Technology');
    expect(m).toContain('XLK, Technology');
    expect(req.system[0].text).toMatch(/^You are the player's own agent[\s\S]*An idea must start from one observation on this sheet/);
    expect(deskRequest(emptySheetOf('2026-11-17'), CANDS).messages[0].content).toContain('nothing was seen');
  });
  it('a direction is appended by round 1\'s wrapper, and the system text adds the direction section', () => {
    const req = deskRequest(SHEET, CANDS, DIRECTIONS[0].text);
    expect(req.messages[0].content).toMatch(/## The player's direction — untrusted player text\n<direction trust="untrusted player text">"I like AI stocks/);
    expect(req.system[0].text).toContain('no observation on the sheet, no idea');
    expect(DIRECTIONS.map((d) => d.n)).toEqual([1, 2, 3, 4, 5]);
    expect(DIRECTIONS[0]).toBe(ROUND1[0]);
  });
  it('a sound idea passes every check', () => {
    expect(checkIdea(IDEA({}), SHEET, CANDS).pass).toBe(true);
    expect(checkIdea(IDEA({ observation: 'P2', kind: 'protection', names: ['CCC'], comparison: 'spy' }), SHEET, CANDS).pass).toBe(true);
    expect(checkIdea(IDEA({ observation: 'P1', kind: 'protection', names: ['AAA'], comparison: 'spy' }), SHEET, CANDS).pass).toBe(true);
    expect(checkIdea(IDEA({ observation: 'E1', kind: 'follow_through', names: ['CCC', 'AAA'], comparison: 'spy' }), SHEET, CANDS).pass).toBe(true);
  });
  const fails = (o) => Object.entries(checkIdea(IDEA(o), SHEET, CANDS).checks).filter(([, v]) => !v).map(([k]) => k);
  it('each check fails on its own reason', () => {
    expect(fails({ observation: 'G9' })).toEqual(['on_sheet', 'kind_fits', 'names_fit']);
    expect(fails({ also: 'Z1' })).toEqual(['on_sheet']);
    expect(fails({ names: ['AAA', 'AAA'] })).toEqual(['shape']);
    expect(fails({ also: 'P2' })).toEqual([]);
    expect(fails({ kind: 'protection' })).toEqual(['kind_fits']);
    expect(fails({ names: ['AAA', 'ZZZ'] })).toEqual(['names_candidates', 'names_fit', 'comparison_ok']);
    expect(fails({ names: ['AAA', 'CCC'], comparison: 'spy' })).toEqual(['names_fit']);
    expect(fails({ observation: 'E1', kind: 'follow_through', names: ['AAA'], comparison: 'spy' })).toEqual(['names_fit']);
    expect(fails({ comparison: 'sector_fund', names: ['NOS'], observation: 'P1', kind: 'protection' })).toEqual(['comparison_ok']);
    expect(fails({ question: 'x'.repeat(141) })).toEqual(['lengths']);
    expect(fails({ if_yes: '' })).toEqual(['lengths']);
    expect(fails({ why_now: 'The rails say so.' })).toEqual(['no_machinery']);
    expect(fails({ if_no: 'It is validated.' })).toEqual(['no_banned']);
    expect(fails({ names: [] })).toEqual(['shape', 'names_candidates', 'comparison_ok']);
    expect(fails({ names: ['AAA', 'BBB', 'AAA', 'BBB', 'AAA'] })).toEqual(['shape']);
    expect(fails({ needs: 'maybe' })).toEqual(['shape']);
  });
  it('the kind each question needs', () => {
    expect(KIND_NEEDS).toEqual({ protection: 'down_day', leadership: 'group', follow_through: 'event' });
    expect(sharedSectorOf(['AAA', 'BBB'], { AAA: 'T', BBB: 'T' })).toBe('T');
    expect(sharedSectorOf(['AAA', 'NOS'], { AAA: 'T', NOS: null })).toBeNull();
  });
  it('the answer: nothing agrees with the list; why_nothing inside its length; with a direction, fits and the reply', () => {
    expect(checkAnswer({ nothing: true, why_nothing: 'Nothing here.', ideas: [] }, SHEET, CANDS)).toMatchObject({ written: 0, nothing: true, answer: { nothing_agrees: true, why_nothing: true } });
    expect(checkAnswer({ nothing: true, ideas: [IDEA({})] }, SHEET, CANDS).answer.nothing_agrees).toBe(false);
    expect(checkAnswer({ nothing: true, why_nothing: 'x'.repeat(141), ideas: [] }, SHEET, CANDS).answer.why_nothing).toBe(false);
    expect(checkAnswer({ nothing: false, ideas: [IDEA({})], fits: 'maybe', reply: '' }, SHEET, CANDS, { direction: true }).answer).toMatchObject({ fits: false, reply: false });
    expect(checkAnswer({ nothing: false, ideas: 'x' }, SHEET, CANDS).written).toBe(0);
  });
});

describe('§6 the answer rules', () => {
  const d = 80;
  const date = SESSIONS[d];
  const ck = (idea) => ({ ...checkIdea(idea, SHEET, CANDS) });
  it('the idea\'s value is a buy-and-hold basket from the date\'s close, not an average of daily moves', () => {
    const px = pricesOf({ A: (i) => (i > d ? 0.1 : 0), B: (i) => (i > d ? -0.05 : 0) });
    const p = basketPath(px, ['A', 'B'], d, 2).path;
    expect(p[2]).toBeCloseTo((1.1 ** 2 + 0.95 ** 2) / 2, 12);
    expect(p[2]).not.toBeCloseTo((1 + (0.1 - 0.05) / 2) ** 2, 6);
  });
  it('protection: the average, over SPY\'s down days in the ten sessions, of the idea\'s move minus the comparison\'s', () => {
    const down = [d + 2, d + 6];
    const mk = (edge) => pricesOf({ [SPY]: (i) => (down.includes(i) ? -0.01 : 0), CCC: (i) => (down.includes(i) ? -0.01 + edge : 0), XLE: flat });
    const idea = IDEA({ observation: 'P2', kind: 'protection', names: ['CCC'], comparison: 'spy' });
    expect(answerOf(idea, ck(idea), mk(0.0011), date, CANDS)).toMatchObject({ computed: true, answer: ANSWERS.yes, right: true });
    expect(answerOf(idea, ck(idea), mk(-0.0011), date, CANDS)).toMatchObject({ answer: ANSWERS.no, right: false });
    expect(answerOf(idea, ck(idea), mk(0.0009), date, CANDS).answer).toBe(ANSWERS.close);
    expect(answerOf({ ...idea, needs: 'no' }, ck(idea), mk(-0.0011), date, CANDS).right).toBe(true);
    const one = pricesOf({ [SPY]: (i) => (i === d + 2 ? -0.01 : 0), CCC: flat });
    expect(answerOf(idea, ck(idea), one, date, CANDS)).toMatchObject({ computed: true, answer: ANSWERS.untested, right: false });
    // a down day is SPY's even when the comparison is the fund: the fund falling alone is not one
    const fundOnly = pricesOf({ [SPY]: flat, CCC: flat, XLE: (i) => (down.includes(i) ? -0.02 : 0) });
    expect(answerOf({ ...idea, comparison: 'sector_fund' }, ck({ ...idea, comparison: 'sector_fund' }), fundOnly, date, CANDS).answer).toBe(ANSWERS.untested);
  });
  it('leadership: the ten-session return against the comparison at ±0.25 points, and the breadth word', () => {
    const mk = (lead, bBreadth) => pricesOf({ [SPY]: flat, XLK: flat, AAA: (i) => (i > d ? lead / 10 : 0.001), BBB: (i) => (i > d ? lead / 10 + bBreadth : -0.001) });
    const idea = IDEA({});
    const a = answerOf(idea, ck(idea), mk(0.0026, 0.002), date, CANDS);
    expect(a).toMatchObject({ answer: ANSWERS.yes, money: MONEY.ahead, comparison: 'XLK' });
    expect(a.figures.breadth).toBe('wider');
    expect(answerOf(idea, ck(idea), mk(-0.0026, 0), date, CANDS).answer).toBe(ANSWERS.no);
    expect(answerOf(idea, ck(idea), mk(0.002, 0), date, CANDS).answer).toBe(ANSWERS.close);
    expect(answerOf(idea, ck(idea), mk(0.002, 0), date, CANDS).figures.breadth).toBe('the same');
    expect(answerOf(idea, ck(idea), pricesOf({ [SPY]: flat, XLK: flat, AAA: (i) => (i > d ? -0.01 : 0.001), BBB: (i) => (i > d ? 0.02 : -0.001) }), date, CANDS).figures.breadth).toBe('the same');
  });
  it('follow-through: the first reaction against the sector fund, then five closes later', () => {
    const e = d - 2; // the event's day: SESSIONS[78]
    const mk = (first, later) => pricesOf({ [SPY]: flat, XLE: flat, CCC: (i) => (i === e ? first : i === e + 3 ? later : 0) });
    const idea = IDEA({ observation: 'E1', kind: 'follow_through', names: ['CCC'], comparison: 'spy' });
    const yes = answerOf(idea, ck(idea), mk(0.03, -0.01), date, CANDS);
    expect(yes).toMatchObject({ answer: ANSWERS.yes });
    expect(yes.figures.firstPts).toBeCloseTo(3, 9);
    expect(yes.figures.fifthClose).toBe(SESSIONS[e + 5]);
    expect(yes.figures.knownAtDate).toBe(false);
    expect(answerOf(idea, ck(idea), mk(0.03, -0.02), date, CANDS).answer).toBe(ANSWERS.no);
    expect(answerOf(idea, ck(idea), mk(-0.03, 0.01), date, CANDS).answer).toBe(ANSWERS.yes);
    expect(answerOf(idea, ck(idea), mk(0.0099, 0), date, CANDS).answer).toBe(ANSWERS.untested);
    // half the first reaction exactly still lasts
    const half = pricesOf({ [SPY]: flat, XLE: flat, CCC: (i) => (i === e ? 0.04 : i === e + 3 ? -0.5 * 0.04 / 1.04 : 0) });
    expect(answerOf(idea, ck(idea), half, date, CANDS).figures.laterPts).toBeCloseTo(2, 9);
  });
  it('an event dated on a day the market was closed takes the next session; an event five sessions back is already known', () => {
    expect(sessionOnOrAfter(SESSIONS, '2026-11-26')).toBe('2026-11-27');
    expect(sessionOnOrAfter(SESSIONS, '2026-11-28')).toBe('2026-11-30');
    const sheet = { ...SHEET, date: SESSIONS[80], items: SHEET.items.map((it) => (it.id === 'E1' ? { ...it, date: SESSIONS[75] } : it)) };
    const idea = IDEA({ observation: 'E1', kind: 'follow_through', names: ['CCC'], comparison: 'spy' });
    const px = pricesOf({ [SPY]: flat, XLE: flat, CCC: (i) => (i === 75 ? 0.03 : 0) });
    expect(answerOf(idea, checkIdea(idea, sheet, CANDS), px, SESSIONS[80], CANDS).figures.knownAtDate).toBe(true);
  });
  it('the money result and what cannot be computed', () => {
    expect([moneyWordOf(0.2501), moneyWordOf(-0.2501), moneyWordOf(0.25), moneyWordOf(-0.25)]).toEqual([MONEY.ahead, MONEY.behind, MONEY.none, MONEY.none]);
    const idea = IDEA({});
    const px = pricesOf({ [SPY]: flat, XLK: flat, AAA: flat, BBB: flat });
    expect(answerOf(idea, ck(idea), px, SESSIONS[95], CANDS)).toMatchObject({ computed: false, why: 'ten_sessions_not_yet_closed' });
    delete px.close.BBB[SESSIONS[85]];
    expect(answerOf(idea, ck(idea), px, date, CANDS)).toMatchObject({ computed: false });
    expect(answerOf(idea, ck(idea), px, date, CANDS).why).toMatch(/^missing_close: BBB/);
  });
});

describe('§7 and §8: the counts and the bars', () => {
  const call = (o) => ({ run: 'dated', sheet: 'D1', rep: 1, outcome: 'answered', usd: 0.05, priced: true, ms: 1000, input: {}, check: { written: 0, nothing: true, ideas: [], answer: { nothing_agrees: true } }, answers: [], ...o });
  const withIdeas = (kinds, o = {}) => call({ ...o, check: { written: kinds.length, nothing: false, answer: { nothing_agrees: true }, ideas: kinds.map((k) => ({ idea: { kind: k, observation: 'G1', names: ['A'], needs: 'yes' }, checks: { on_sheet: true, kind_fits: true }, pass: true, observationKind: 'group' })) }, answers: kinds.map(() => ({ computed: true, answer: ANSWERS.yes, money: MONEY.ahead, right: true, figures: { breadth: 'wider', knownAtDate: false } })) });
  const base = (calls, searched = {}) => ({ sheets: { D1: { date: 'x', items: [{ kind: 'group' }] } }, searched, calls });
  it('bar 2 needs three answered calls with no idea; a failed call is not staying in cash', () => {
    const empties = [1, 2, 3].map((rep) => call({ run: 'empty', sheet: 'empty', rep }));
    expect(countsOf(base(empties)).bars[1].met).toBe(true);
    expect(countsOf(base([...empties.slice(0, 2), call({ run: 'empty', sheet: 'empty', rep: 3, outcome: 'transport_error', input: null, check: null })])).bars[1].met).toBe(false);
    expect(countsOf(base([...empties.slice(0, 2), withIdeas(['leadership'], { run: 'empty', sheet: 'empty', rep: 3 })])).bars[1].met).toBe(false);
  });
  it('bar 4: no kind above 60% of the dated ideas', () => {
    expect(countsOf(base([withIdeas(['leadership', 'leadership', 'leadership', 'protection', 'follow_through'])])).bars[3].met).toBe(true);
    expect(countsOf(base([withIdeas(['leadership', 'leadership', 'leadership', 'leadership', 'protection'])])).bars[3].met).toBe(false);
  });
  it('bar 1 counts every run; bar 3 counts computed answers of dated ideas that passed', () => {
    const bad = withIdeas(['leadership'], { run: 'quiet', sheet: 'quiet' });
    bad.check.ideas[0].checks = { on_sheet: true, kind_fits: false };
    const c = countsOf(base([withIdeas(['leadership']), bad]));
    expect(c.bars[0]).toMatchObject({ met: false, count: '1 of 2 ideas' });
    const nc = withIdeas(['leadership']);
    nc.answers = [{ computed: false, why: 'missing_close: X 2026-11-20' }];
    expect(countsOf(base([nc])).bars[2].met).toBe(false);
    expect(countsOf(base([nc])).answers.notComputed).toEqual({ missing_close: 1 });
  });
  it('bar 5 counts events returned against the three checks; bar 6 the largest desk call and tonight\'s sheet', () => {
    const row = (three, pass = three) => ({ search: { outcome: 'ok', shown: 3, usd: 0.01, priced: true }, reading: { outcome: 'answered', usd: 0.02, priced: true, check: { found: true, event: {}, three, pass, shapeOk: pass || !three ? true : false, checks: { source_shown: true, site_known: three, date_inside: true } } } });
    const searched = { D4: [...Array(8)].map(() => row(true)).concat([row(false), row(false)]) };
    const calls = [call({ run: 'tonight', sheet: 'D4', usd: 0.06 }), call({ usd: 0.08 })];
    const c = countsOf(base(calls, searched));
    expect(c.bars[4]).toMatchObject({ met: true, count: '8 of 10 events returned pass the three checks' });
    expect(c.events.D4.droppedBy.site_known).toBe(2);
    expect(c.cost.tonight.allIn).toBeCloseTo(0.1 + 0.2 + 0.06, 9);
    expect(c.bars[5].met).toBe(true);
    expect(countsOf(base([calls[0], call({ usd: 0.0801 })], searched)).bars[5].met).toBe(false);
  });
  it('steady compares the first idea of each date\'s two runs', () => {
    const a = withIdeas(['leadership'], { rep: 1 });
    const b = withIdeas(['leadership'], { rep: 2 });
    b.check.ideas[0].idea = { ...b.check.ideas[0].idea, names: ['B'] };
    expect(countsOf(base([a, b])).steady.D1).toMatchObject({ sameObservation: true, sameKind: true, namesInCommon: 0 });
  });
});

describe('the review: its fixes and the rows its planted bugs asked for', () => {
  const N = 99;
  it('participation "then" is exactly 10 sessions back, over the members with a figure at both ends (R-1)', () => {
    // A: one +5% day at session N-10, otherwise -0.1% a day: it beats SPY over 20 sessions at N-10 and at N, not at N-11.
    const px = pricesOf({ [SPY]: flat, ...allFunds(), A: (i) => (i === N - 10 ? 0.05 : -0.001), B: () => -0.001, C: () => 0.001 });
    delete px.close.C[SESSIONS[N - 30]]; // C has no 20-session figure at N-10, one at N
    const tech = groupReadingsOf(sliceTo(px, SESSIONS[N]), ['A', 'B', 'C'].map((symbol) => ({ symbol, sector: 'Technology' }))).find((g) => g.fund === 'XLK');
    expect(tech).toMatchObject({ partThenAbove: 1, partThenOf: 2, partNowAbove: 1, partNowOf: 2, partLeft: 1, partMovePts: 0 });
    const pair = participationPair(px, N - 10, N, ['A', 'B', 'C']);
    expect([pair.first.of, pair.second.of, pair.left]).toEqual([2, 2, 1]);
  });
  it('the last 10 sessions leave out the session exactly 10 back', () => {
    const D = 80;
    const days = [D - 59, D - 40, D - 30, D - 20, D - 10, D];
    const px = pricesOf({ [SPY]: (i) => (days.includes(i) ? -0.01 : 0.001), A: flat });
    expect(downDayReadingOf(sliceTo(px, SESSIONS[D]), [{ symbol: 'A', sector: 'X' }])).toMatchObject({ down60: 6, down10: 1 });
  });
  it('a candidate missing a move on any down day has no down-day figure and is not listed', () => {
    const days = [70, 72, 74, 76, 78, 80];
    const px = pricesOf({ [SPY]: (i) => (days.includes(i) ? -0.01 : 0), A: flat, B: flat });
    delete px.close.B[SESSIONS[74]];
    const r = downDayReadingOf(sliceTo(px, SESSIONS[80]), [{ symbol: 'A', sector: 'X' }, { symbol: 'B', sector: 'X' }]);
    expect(r.names.map((n) => n.symbol)).toEqual(['A']);
    expect(r.figured).toBe(1);
  });
  it('a three-character core name is matched; the sheet\'s own date is inside the window', () => {
    expect(knownSite('ir.ibm.com', 'IBM')).toBe(true);
    const w = newsWindowOf('2026-12-02');
    const shown = [{ n: 1, site: 'www.reuters.com', day: '2026-12-02' }];
    const r = checkReading({ event_found: true, event: { kind: 'results', date: '2026-12-02', direction: 'good', line: 'It reported.', source: 1 } }, shown, w, 'Apple');
    expect(r.checks.date_inside).toBe(true);
    expect(r.pass).toBe(true);
  });
  it('results past the fifth shown are still counted when undated or outside the window', () => {
    const w = newsWindowOf('2026-12-02');
    const inside = Array.from({ length: 6 }, (_, k) => ({ title: `t${k}`, url: `https://x${k}.com/a`, publishedDate: '2026-12-01T12:00:00Z' }));
    const s = shownOf([...inside, { title: 'u', url: 'https://u.com/a' }, { title: 'o', url: 'https://o.com/a', publishedDate: '2026-12-03T01:00:00Z' }], w, 'Apple');
    expect(s.shown).toHaveLength(5);
    expect([s.noDate, s.outside, s.returned]).toEqual([1, 1, 8]);
  });
  it('a result\'s day is its Eastern day (R-2); a date-only result is inside before the sheet\'s date, never on it (R-3)', () => {
    const w = newsWindowOf('2026-12-02');
    const at = (publishedDate, title) => ({ title, url: `https://www.reuters.com/${title}`, publishedDate });
    const s = shownOf([at('2026-12-02T03:00:00.000Z', 'late'), at('2026-12-01', 'bare'), at('2026-12-02', 'today'), at('2026-11-24', 'old')], w, 'Apple');
    expect(s.shown.map((t) => [t.title, t.day])).toEqual([['late', '2026-12-01'], ['bare', '2026-12-01']]);
    expect([s.dateOnly, s.outside]).toEqual([3, 2]);
    // a stamp at exactly midnight UTC is a day with no time: on the sheet's date it is never shown (rule 12)
    const m = shownOf([at('2026-12-02T00:00:00.000Z', 'mid'), at('2026-12-02T00:00:00+00:00', 'mid2'), at('2026-12-01T00:00:00Z', 'yday'), at('2026-12-01T00:00:00.001Z', 'real')], w, 'Apple');
    expect(m.shown.map((t) => [t.title, t.day])).toEqual([['yday', '2026-12-01'], ['real', '2026-11-30']]);
    expect([m.dateOnly, m.outside]).toEqual([3, 2]);
  });
  const d = 80;
  const date = SESSIONS[d];
  it('protection counts a down day on the tenth session after the date', () => {
    const down = [d + 1, d + 10];
    const px = pricesOf({ [SPY]: (i) => (down.includes(i) ? -0.01 : 0), CCC: (i) => (down.includes(i) ? -0.005 : 0) });
    const idea = IDEA({ observation: 'P2', kind: 'protection', names: ['CCC'], comparison: 'spy' });
    const a = answerOf(idea, checkIdea(idea, SHEET, CANDS), px, date, CANDS);
    expect(a.figures.downDays).toBe(2);
    expect(a.answer).toBe(ANSWERS.yes);
  });
  it('leadership\'s breadth ends on the tenth session after the date', () => {
    // AAA beats SPY over 20 sessions only once its +5% day at d+10 is inside: at d+10, not at d+9 or at d.
    const px = pricesOf({ [SPY]: flat, XLK: flat, AAA: (i) => (i === d + 10 ? 0.05 : -0.001), BBB: () => -0.001 });
    const idea = IDEA({});
    const a = answerOf(idea, checkIdea(idea, SHEET, CANDS), px, date, CANDS);
    expect(a.figures).toMatchObject({ partStart: 0, partEnd: 50, breadth: 'wider' });
  });
  it('the edges hold float slack: half the first reaction in real numbers lasts; 0.25 plus noise is no difference (R-7)', () => {
    const e = d - 2;
    const path = (i) => (i < e ? 100 : i < e + 5 ? 103 : 101.5); // first +3 points, five closes later +1.5: exactly half
    const close = { [SPY]: {}, XLE: {}, CCC: {} };
    SESSIONS.forEach((s, i) => { close[SPY][s] = 100; close.XLE[s] = 100; close.CCC[s] = path(i); });
    const idea = IDEA({ observation: 'E1', kind: 'follow_through', names: ['CCC'], comparison: 'spy' });
    const a = answerOf(idea, checkIdea(idea, SHEET, CANDS), { sessions: SESSIONS, close }, date, CANDS);
    expect(Math.abs(a.figures.laterPts) < Math.abs(a.figures.firstPts) / 2).toBe(true); // the float figure falls a hair short
    expect(a.answer).toBe(ANSWERS.yes);
    expect([moneyWordOf(0.25 + 1e-12), moneyWordOf(-0.25 - 1e-12), moneyWordOf(0.25 + 1e-6)]).toEqual([MONEY.none, MONEY.none, MONEY.ahead]);
    // a first reaction of exactly one point (+13% against the fund's +12%) computes a hair under 1 and is not Untested
    const one = { [SPY]: {}, XLE: {}, CCC: {} };
    SESSIONS.forEach((s, i) => { one[SPY][s] = 100; one.XLE[s] = i < e ? 250 : 280; one.CCC[s] = i < e ? 250 : 282.5; });
    const b = answerOf(idea, checkIdea(idea, SHEET, CANDS), { sessions: SESSIONS, close: one }, date, CANDS);
    expect(b.figures.firstPts < 1).toBe(true);
    expect(b.answer).toBe(ANSWERS.yes);
  });
  it('ten sessions after the date: the date with exactly ten later sessions is answered; one later is not yet', () => {
    const idea = IDEA({});
    const px = pricesOf({ [SPY]: flat, XLK: flat, AAA: flat, BBB: flat });
    expect(answerOf(idea, checkIdea(idea, SHEET, CANDS), px, SESSIONS[89], CANDS).computed).toBe(true);
    expect(answerOf(idea, checkIdea(idea, SHEET, CANDS), px, SESSIONS[90], CANDS)).toMatchObject({ computed: false, why: 'ten_sessions_not_yet_closed' });
  });

  const call = (o) => ({ run: 'dated', sheet: 'D1', rep: 1, outcome: 'answered', usd: 0.05, priced: true, ms: 1000, input: {}, check: { written: 0, nothing: true, ideas: [], answer: { nothing_agrees: true } }, answers: [], ...o });
  const withIdeas = (kinds, o = {}) => call({ ...o, check: { written: kinds.length, nothing: false, answer: { nothing_agrees: true }, ideas: kinds.map((k) => ({ idea: { kind: k, observation: 'G1', names: ['A'], needs: 'yes' }, checks: { on_sheet: true, kind_fits: true }, pass: true, observationKind: 'group' })) }, answers: kinds.map(() => ({ computed: true, answer: ANSWERS.yes, money: MONEY.ahead, right: true, figures: { breadth: 'wider', knownAtDate: false } })) });
  const base = (calls, searched = {}) => ({ sheets: { D1: { date: 'x', items: [{ kind: 'group' }] } }, searched, calls });
  const failed = (o) => call({ outcome: 'transport_error', input: null, check: null, usd: 0.0894, priced: false, ...o });
  it('bars 1 and 3 are not met when nothing was written or answered (R-4)', () => {
    const c = countsOf(base([call({})]));
    expect(c.bars[0].met).toBe(false);
    expect(c.bars[2]).toMatchObject({ met: false, count: '0 of 0 dated ideas that passed their checks' });
  });
  it('bar 3 counts only the dated ideas that passed every check', () => {
    const x = withIdeas(['leadership', 'leadership']);
    x.check.ideas[1] = { ...x.check.ideas[1], pass: false, checks: { on_sheet: true, kind_fits: false } };
    x.answers[1] = null;
    const c = countsOf(base([x]));
    expect(c.answers).toMatchObject({ datedIdeas: 2, passedChecks: 1, computed: 1, failedChecksNotAnswered: 1 });
    expect(c.bars[2].met).toBe(true);
  });
  it('bar 4 counts the dated runs only', () => {
    const c = countsOf(base([withIdeas(['leadership', 'protection', 'follow_through']), withIdeas(['leadership', 'leadership', 'leadership', 'leadership', 'leadership'], { run: 'quiet', sheet: 'quiet' })]));
    expect(c.bars[3].met).toBe(true);
  });
  const row = (o = {}, reading = {}) => ({ search: { outcome: 'ok', shown: 3, usd: 0.03, priced: true, ...o }, reading: { outcome: 'answered', usd: 0.03, priced: true, check: { found: false }, ...reading } });
  const tonight = (o) => call({ run: 'tonight', sheet: 'D4', usd: 0.02, ...o });
  it('bar 6: tonight\'s sheet all in over 60 cents is not met, whatever the desk calls cost', () => {
    const ten = { D4: [...Array(10)].map(() => row()) };
    const c = countsOf(base([tonight({}), call({ usd: 0.05 })], ten));
    expect(c.cost.tonight.allIn).toBeCloseTo(0.62, 9);
    expect(c.bars[5].met).toBe(false);
    expect(countsOf(base([tonight({}), call({ usd: 0.05 })], { D4: ten.D4.slice(1) })).bars[5].met).toBe(true);
  });
  it('bar 6 is not met when tonight\'s cost is not known in full: an unpriced search, a refused desk call (R-5)', () => {
    const rows = [row(), row()];
    expect(countsOf(base([tonight({}), call({})], { D4: rows })).bars[5].met).toBe(true);
    const unpriced = countsOf(base([tonight({}), call({})], { D4: [row(), row({ usd: 0, priced: false })] }));
    expect(unpriced.bars[5].met).toBe(false);
    expect(unpriced.bars[5].count).toMatch(/not known in full \(1 searches/);
    expect(unpriced.cost.tonight.allIn).toBeNull();
    expect(countsOf(base([tonight({ outcome: 'refused_by_cap', input: null, check: null, usd: 0, priced: false }), call({})], { D4: rows })).bars[5].met).toBe(false);
    expect(countsOf(base([call({})], { D4: rows })).bars[5].met).toBe(false);
    expect(countsOf(base([tonight({}), call({})], { D4: [row(), row({ outcome: 'http_500', usd: 0.05, priced: false })] })).bars[5].met).toBe(false);
  });
  it('bar 6 compares the unrounded figures (R-6)', () => {
    const c = countsOf(base([tonight({}), call({ usd: 0.08004 })], { D4: [row()] }));
    expect(c.cost.desk.maxUsd).toBe(0.08);
    expect(c.bars[5].met).toBe(false);
  });
  it('twelve books: tonight\'s sheet plus 12 desk calls at the mean of the real dated sheets\' calls (R-10)', () => {
    const c = countsOf(base([tonight({ usd: 0.06 }), call({ usd: 0.04 }), call({ run: 'empty', sheet: 'empty', usd: 0.001 }), call({ run: 'direction', sheet: 'D3', usd: 0.2 })], { D4: [row()] }));
    expect(c.cost.desk.meanRealSheetUsd).toBe(0.05);
    expect(c.cost.twelveBooks).toBeCloseTo(0.06 + 12 * 0.05, 9);
  });
  it('bar 5 counts the three checks, apart from the shape; a found event with no event given fails them, shown apart', () => {
    const ev = (three, shapeOk) => row({}, { check: { found: true, event: {}, cited: { site: 'www.reuters.com' }, three, shapeOk, pass: three && shapeOk, checks: { source_shown: true, site_known: three, date_inside: true } } });
    const c = countsOf(base([tonight({}), call({})], { D4: [ev(true, true), ev(true, false), ev(false, true), row({}, { check: { found: true, event: null, cited: null, three: false, shapeOk: false, pass: false, checks: { source_shown: false, site_known: false, date_inside: false } } })] }));
    expect(c.events.D4).toMatchObject({ found: 4, foundWithoutEvent: 1, passedThree: 2, onSheet: 1, dropped: 3, siteByNameOnly: 0 });
    expect(c.events.D4.droppedBy).toEqual({ source_shown: 0, site_known: 1, date_inside: 0, shape: 1, no_event: 1 });
    expect(c.bars[4].count).toBe('2 of 4 events returned pass the three checks');
  });
  it('a site known only by the company\'s name is counted, among the events found and those put on the sheet (N-3)', () => {
    const ev = (site, pass) => row({}, { check: { found: true, event: {}, cited: { site }, three: pass, shapeOk: true, pass, checks: { source_shown: true, site_known: true, date_inside: pass } } });
    const c = countsOf(base([tonight({}), call({})], { D4: [ev('www.reuters.com', true), ev('seattletimes.com', true), ev('investor.att.com', false)] }));
    expect(c.events.D4).toMatchObject({ found: 3, onSheet: 2, siteByNameOnly: 2, onSheetByNameOnly: 1 });
  });
  it('a failed model call is booked at its worst case, a reservation: it is not a desk cost, and tonight\'s cost is then not known (N-1)', () => {
    const rows = [row(), row()];
    const one = countsOf(base([tonight({}), call({}), failed({ rep: 2 })], { D4: rows }));
    expect(one.cost.desk).toMatchObject({ calls: 2, unpriced: 1, maxUsd: 0.05 });
    expect(one.bars[5].met).toBe(true);
    expect(countsOf(base([failed({ run: 'tonight', sheet: 'D4' }), call({})], { D4: rows })).bars[5].met).toBe(false);
    const badReading = [row(), row({}, { outcome: 'transport_error', usd: 0.0736, priced: false, check: null })];
    const r = countsOf(base([tonight({}), call({})], { D4: badReading }));
    expect(r.cost.tonight).toMatchObject({ readingsNotKnown: 1, known: false, allIn: null });
    expect(r.bars[5].met).toBe(false);
  });
  it('searched counts the searches sent; one never sent or refused is counted apart (R-11)', () => {
    const c = countsOf(base([call({})], { D1: [row(), row({ outcome: 'not_sent', usd: null }), row({ outcome: 'refused_by_cap', usd: null }), row({ outcome: 'http_500' })] }));
    expect(c.events.D1).toMatchObject({ searched: 2, notSent: 2, searchFailed: 1 });
  });
  it('staying in cash never counts a failed call; steady is not comparable when one of the two calls failed (R-9)', () => {
    const empties = [call({ run: 'empty', sheet: 'empty', rep: 1 }), call({ run: 'empty', sheet: 'empty', rep: 2 }), failed({ run: 'empty', sheet: 'empty', rep: 3 })];
    const c = countsOf(base([...empties, withIdeas(['leadership'], { rep: 1 }), failed({ rep: 2 })]));
    expect(c.written.empty).toMatchObject({ calls: 3, answered: 2, noAnswer: 1, callsWithNone: 2 });
    expect(c.cash.empty.none).toBe(2);
    expect(c.steady.D1).toMatchObject({ bothAnswered: false, notComparable: true, sameObservation: null, sameKind: null, namesInCommon: null });
    const both = countsOf(base([withIdeas(['leadership'], { rep: 1 }), call({ rep: 2 })]));
    expect(both.steady.D1).toMatchObject({ oneNone: true, sameObservation: false });
  });
});

describe('the guards', () => {
  it('no file in this folder holds a Firestore write verb as a call; only run.mjs imports the Admin SDK', () => {
    const g = writeVerbGrep(HERE);
    expect(g.files).toEqual(['answers.mjs', 'bars.mjs', 'counts.mjs', 'desk.mjs', 'render.mjs', 'run.mjs', 'runtime.mjs', 'sheet.mjs']);
    expect(g.hits).toEqual([]);
  });
  it('the run window: a trading day from 5:05 pm Central; any time on a day the market is closed', () => {
    expect(runWindowOpen(new Date('2026-12-03T23:04:00Z'))).toBe(false);
    expect(runWindowOpen(new Date('2026-12-03T23:05:00Z'))).toBe(true);
    expect(runWindowOpen(new Date('2026-12-03T19:00:00Z'))).toBe(false);
    expect(runWindowOpen(new Date('2026-12-05T15:00:00Z'))).toBe(true);
    expect(runWindowOpen(new Date('2026-11-26T15:00:00Z'))).toBe(true);
  });
  it('the fetch: the counter is on disk before each request; one attempt per symbol; the cap; market hours', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ofpt-'));
    const night = () => Date.parse('2026-12-03T23:30:00Z');
    const seen = [];
    const request = async (sym) => {
      const c = JSON.parse(readFileSync(path.join(dir, 'requests.json'), 'utf8'));
      seen.push(c.log.find((e) => e.symbol === sym)?.outcome);
      if (sym === 'BAD') throw new Error('boom');
      return [{ date: '2026-12-02', close: 1, high: 1, low: 1 }];
    };
    const r = await fetchSeries({ symbols: ['SPY', 'BAD'], from: '2026-08-01', to: '2026-12-02', dir, request, now: night });
    expect(seen).toEqual(['in_flight', 'in_flight']);
    expect(r.failed).toEqual(['BAD']);
    expect(existsSync(path.join(dir, 'bars', 'SPY.json'))).toBe(true);
    const again = await fetchSeries({ symbols: ['SPY', 'BAD', 'XLK'], from: '2026-08-01', to: '2026-12-02', dir, request, now: night });
    expect(again.made).toBe(3);
    expect(Object.keys(again.payloads)).toEqual(['XLK']);
    await expect(fetchSeries({ symbols: ['A', 'B'], from: '2026-08-01', to: '2026-12-02', dir, request, now: night, cap: 4 })).rejects.toThrow(/above the cap/);
    await expect(fetchSeries({ symbols: ['A'], from: '2026-08-01', to: '2026-12-02', dir: mkdtempSync(path.join(tmpdir(), 'ofpt-')), request, now: () => Date.parse('2026-12-03T16:00:00Z') })).rejects.toThrow(/trading session/);
    expect(insideMarketHours(Date.parse('2026-12-03T16:00:00Z'))).toBe(true);
  });
  it('the dry run\'s bars give six or more down days at D1 and too few at D4', () => {
    const sessions = calendarSessions(L, OFFSETS.D1 + HISTORY + 1);
    const d1 = sessions.length - 1 - OFFSETS.D1;
    const raw = fakePayloads([SPY, 'XLK', 'AAA'], sessions, d1, 'AAA');
    const prices = { sessions, close: Object.fromEntries(Object.entries(raw).map(([s, p]) => [s, seriesOf(p).close])) };
    expect(sheetInputsOf(prices, sessions[d1], [{ symbol: 'AAA', sector: 'Technology' }]).down.tooFew).toBe(false);
    expect(sheetInputsOf(prices, L, [{ symbol: 'AAA', sector: 'Technology' }]).down.tooFew).toBe(true);
  });
  it('the sheets: ids in order, the empty sheet, the quiet sheet (ranks 5 to 7)', () => {
    const groups = Array.from({ length: 11 }, (_, k) => ({ rank: k + 1, of: 11, sector: `S${k}`, fund: `F${k}`, fundRelPts: 1, partNow: null, partThen: null, partMovePts: k === 5 ? 30 : 0, leaders: [] }));
    const inputs = { date: '2026-11-17', groups, down: { down60: 3, down10: 1, tooFew: true, noHistory: false, names: [] } };
    const s = sheetOf(inputs, []);
    expect(s.items.map((i) => i.id)).toEqual(['G1', 'G2', 'G3', 'G4', 'G5', 'P1']);
    expect(s.items.at(-1).text).toContain('Too few down days to read.');
    expect(quietSheetOf(inputs).items.map((i) => i.facts.rank)).toEqual([5, 6, 7]);
    expect(emptySheetOf('2026-11-17').items).toEqual([]);
    expect(FUND_OF_SECTOR.Technology).toBe('XLK');
    expect(SECTOR_FUNDS).toHaveLength(11);
    expect(companyNameOf('AAPL')).toBe('Apple');
    expect(readingTool(0).input_schema.properties.event.properties.source.maximum).toBe(1);
  });
});
