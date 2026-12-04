// scripts/experiments/observation-first-paper-test/runtime.mjs
//
// The observation-first paper test: THE RUN'S CONSTANTS, ITS WINDOW (rule 10) AND THE DRY RUN'S FAKES. Pure. Kept apart
// from run.mjs because run.mjs imports the Exa trial's run.mjs (for its leak scan), which opens with a hashbang that
// vitest cannot import; the tests import this file instead.

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { SPY, SECTOR_FUNDS } from './sheet.mjs';

export const CAP_EXA_REQUESTS = 80;
export const CAP_EXA_USD = 1;
export const CAP_CALLS = 100;
export const CAP_MODEL_USD = 5;
export const OFFSETS = Object.freeze({ D1: 20, D2: 15, D3: 10, D4: 0 });
export const HISTORY = 62; // sessions before D1 (60 for the down days, and slack)

/** Rule 10: a trading day from 5:05 pm Central, or any time on a day the market is closed. */
export function runWindowOpen(at = new Date()) {
  const part = (tz, opts) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, ...opts }).format(at);
  const etDate = part('America/New_York', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const [h, m] = part('America/Chicago', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
  const day = getSessionForDate(etDate);
  if (!day) return false;
  return day.isTradingDay !== true || h * 60 + m >= 17 * 60 + 5;
}

// ── The dry run's fakes ──────────────────────────────────────────────────────────────────────────────────────────────

const hashOf = (text) => {
  let x = 2166136261;
  for (let i = 0; i < text.length; i += 1) x = Math.imul(x ^ text.charCodeAt(i), 16777619) >>> 0;
  return () => { x = Math.imul(x ^ 0x9e3779b9, 16777619) >>> 0; return x / 4294967296; };
};

/**
 * The dry run's bars: one series per symbol over the calendar's sessions, newest first, as EODHD answers. SPY falls
 * 0.8% on seven sessions 58 to 46 before D1 and on D1 + 2, + 5 and + 8, and rises a little on every other; so D1 and
 * D2 read six or more down days and D4 reads too few. Stocks follow SPY with their own noise; one candidate misses a bar.
 */
export function fakePayloads(symbols, sessions, d1Index, gapSymbol) {
  const down = new Set([58, 56, 54, 52, 50, 48, 46].map((k) => d1Index - k).concat([2, 5, 8].map((k) => d1Index + k)));
  const spyMoves = sessions.map((_, i) => (down.has(i) ? -0.008 : 0.001));
  const out = {};
  for (const sym of symbols) {
    const rnd = hashOf(sym);
    const beta = sym === SPY ? 1 : 0.6 + rnd();
    const noise = sym === SPY ? 0 : SECTOR_FUNDS.some((f) => f.fund === sym) ? 0.004 : 0.02;
    let c = 50 + 100 * rnd();
    const rows = sessions.map((date, i) => {
      if (i > 0) c *= 1 + beta * spyMoves[i] + noise * (rnd() - 0.5);
      return { date, open: c, high: c * 1.01, low: c * 0.99, close: c, adjusted_close: c, volume: 1000 };
    }).filter((r) => !(sym === gapSymbol && r.date === sessions[d1Index + 5]));
    out[sym] = rows.reverse();
  }
  return out;
}

/** The dry run's Exa: ten results per body, seven inside the window, one before it, one with no date; known and unknown sites. */
export function fakeExa() {
  return async (_url, init) => {
    const body = JSON.parse(init.body);
    const rnd = hashOf(init.body);
    const lo = Date.parse(body.startPublishedDate);
    const hi = Date.parse(body.endPublishedDate);
    const name = String(body.query).split(':')[0];
    const sites = ['www.reuters.com', 'someblog.example', 'www.businesswire.com', `investors.${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`, 'example.com'];
    const results = Array.from({ length: 10 }, (_, k) => ({
      title: `Fake result ${k + 1} for ${name}`, url: `https://${sites[k % sites.length]}/${encodeURIComponent(name)}/${k + 1}`,
      ...(k === 8 ? {} : { publishedDate: new Date(k === 7 ? lo - 86_400_000 : lo + Math.floor((hi - lo) * rnd())).toISOString() }),
      highlights: [`A fake extract ${k + 1} about ${name}.`],
    }));
    return new Response(JSON.stringify({ requestId: 'fake', results, costDollars: { total: 0.007 }, searchType: 'auto' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

/** The dry run's model: a canned tool answer per request, deterministic. */
export function fakeModel() {
  return async (content) => {
    const tool = content.tools[0];
    const text = String(content.messages[0].content);
    const rnd = hashOf(text);
    let input;
    if (tool.name === 'company_event') {
      const rows = text.split('\n').map((l) => l.match(/^(\d+)\. Title: .*? \| Site: (.*?) \| Known: (yes|no) \| Date: (\S+)/)).filter(Boolean);
      const u = rnd();
      const known = rows.filter((r) => r[3] === 'yes');
      if (u < 0.25 || rows.length === 0) input = { event_found: false };
      else {
        const pick = u < 0.35 ? rows.find((r) => r[3] === 'no') ?? rows[0] : known[0] ?? rows[0];
        input = { event_found: true, event: { kind: 'results', date: u > 0.9 ? '2020-01-01' : pick[4], direction: 'good', line: 'Fake: the company reported its quarter.', source: Number(pick[1]) } };
      }
    } else {
      const ids = text.split('\n').map((l) => l.match(/^([GPE]\d+) · .*? · .*? · (.*)$/)).filter(Boolean);
      const first = (p) => ids.find((m) => m[1].startsWith(p) && m[1] !== 'P1');
      const ideas = [];
      const g = first('G');
      if (g) {
        const lead = (g[2].match(/strongest candidates over 20 sessions: ([^.]+)\./)?.[1] ?? '').split(', ').map((s) => s.split(' ')[0]).filter(Boolean);
        if (lead.length) ideas.push({ observation: g[1], kind: 'leadership', question: 'Fake: does this group keep its lead?', names: lead.slice(0, 2), comparison: 'sector_fund', needs: 'yes', if_yes: 'Fake: keep it.', if_no: 'Fake: drop it.', why_now: 'Fake: it leads.' });
      }
      const p = first('P');
      if (p) ideas.push({ observation: p[1], kind: 'protection', question: 'Fake: does it hold up on down days?', names: [p[2].split(' ')[0]], comparison: 'spy', needs: 'yes', if_yes: 'Fake: keep it.', if_no: 'Fake: drop it.', why_now: 'Fake: it held up.' });
      const e = first('E');
      if (e) ideas.push({ observation: e[1], kind: 'follow_through', question: 'Fake: does the move last?', names: [e[2].split(' ')[0]], comparison: 'spy', needs: rnd() < 0.5 ? 'yes' : 'no', if_yes: 'Fake: keep it.', if_no: 'Fake: drop it.', why_now: 'Fake: news.' });
      input = ideas.length ? { nothing: false, ideas } : { nothing: true, why_nothing: 'Fake: nothing on the sheet.', ideas: [] };
      if (tool.input_schema.properties.fits) Object.assign(input, { fits: 'closest', reply: 'Fake: the nearest thing on the sheet.' });
    }
    return { stop_reason: 'tool_use', usage: { input_tokens: 4000, output_tokens: 400 }, content: [{ type: 'tool_use', name: tool.name, input }] };
  };
}
