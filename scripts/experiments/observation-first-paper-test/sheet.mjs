// scripts/experiments/observation-first-paper-test/sheet.mjs
//
// The observation-first paper test (experiment prompt of 3 Dec 2026): THE OBSERVATION SHEET (§3). Pure: no store, no
// network, no model. Fixed before the first EODHD, Exa or model request.
//
// The prices. Every series is the store's own mapper over one long EODHD series (marketDataCache.js mapDailyRows:
// the adjusted close, else the close), keyed by date. The sessions are the calendar of record's (marketSchedule.js
// getSessionForDate, walked back by previousEtDate), never a series' own rows, so a missing bar never shifts a
// stock. A move is close to close. A return over n sessions ending at session i is close(i) / close(i - n) - 1.
//
// NO LOOK-AHEAD (rule 12). sheetInputsOf slices every series to dates on or before the sheet's date (sliceTo) before
// any reading is computed, and every reading takes the sliced prices. The news window ends at the date's close, and a
// result with no date, or dated outside the window, is dropped before the top five are taken (shownOf).
//
// Reused, never copied: round 1's site and tool-input reader (weekly-check-replay/replay.mjs); the trial's clip and
// company names (exa-decisions-trial/trial.mjs); round 2's company core name and company query
// (weekly-check-replay-round2/round2.mjs); the desk's fixed shadow brief and its banned words.

import { mapDailyRows, toEtParts } from '../../../api/_utils/marketDataCache.js';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { PRACTICE_FIELD_FUNDS, PRACTICE_FIELD_BROAD_MARKET, PRACTICE_FIELD_BENCHMARK_SYMBOL } from '../../../src/data/practiceFieldFunds.js';
import { siteOf, toolInputOf, TOOL_CHOICE } from '../weekly-check-replay/replay.mjs';
import { clip, companyOf, DAY_MS } from '../exa-decisions-trial/trial.mjs';
import { queryNameOf, companyQuery } from '../weekly-check-replay-round2/round2.mjs';

export { toolInputOf, TOOL_CHOICE, siteOf };
export const SPY = PRACTICE_FIELD_BENCHMARK_SYMBOL;
export const GROUP_SESSIONS = 20;
export const PART_BACK = 10;
export const PART_MOVE_POINTS = 20;
export const DOWN_SPAN = 60;
export const DOWN_RECENT = 10;
export const DOWN_DAY = -0.005;
/** Float slack on the two edges read from prices: a move of exactly −0.5% is a down day, a move of exactly 20 points counts. */
export const EPS = 1e-9;
/** A down day: SPY's move is −0.5% or lower, within float slack. */
export const isDownMove = (m) => m !== null && m <= DOWN_DAY + EPS;
export const MIN_DOWN_DAYS = 6;
export const DOWN_NAMES = 8;
export const EVENT_SESSIONS = 5;
export const EVENT_COMPANIES = 16;
export const LEADERS = 3;
export const NEWS_DAYS = 7;
export const TOP = 5;
export const EXTRACT_CHARS = 400;
export const LINE_CHARS = 140;
export const MIN_CORE_CHARS = 3;
export const EVENT_KINDS = Object.freeze(['results', 'guidance', 'regulator_or_court', 'deal', 'product', 'management', 'incident']);
export const DIRECTIONS = Object.freeze(['good', 'bad', 'unclear']);
export const READING_CHECKS = Object.freeze(['source_shown', 'site_known', 'date_inside']);

/** The eleven sector funds of the fund list, each with the sector it represents (the mandate's own vocabulary). */
export const SECTOR_FUNDS = Object.freeze(Object.entries(PRACTICE_FIELD_FUNDS)
  .filter(([, f]) => f.represents !== PRACTICE_FIELD_BROAD_MARKET)
  .map(([fund, f]) => Object.freeze({ fund, sector: f.represents })));
export const FUND_OF_SECTOR = Object.freeze(Object.fromEntries(SECTOR_FUNDS.map((s) => [s.sector, s.fund])));

/** A symbol's company name as the weekly check gave it: GAME_COMPANY_NAMES, then the product's core name. */
export const companyNameOf = (symbol) => queryNameOf(companyOf(symbol));

const round2 = (x) => Math.round(x * 100) / 100;
const pts = (r) => (Number.isFinite(r) ? r * 100 : null);

// ── The calendar and the prices ──────────────────────────────────────────────────────────────────────────────────────

/** The calendar's last `count` sessions ending at `last` (a session), oldest first. Null when the calendar runs out. */
export function calendarSessions(last, count) {
  const out = [last];
  let cursor = last;
  while (out.length < count) {
    const day = getSessionForDate(cursor);
    if (!day?.previousEtDate) return null;
    cursor = day.previousEtDate;
    out.unshift(cursor);
  }
  return getSessionForDate(last)?.isTradingDay === true ? out : null;
}

/** The session `n` sessions before `session` in a session list (n = 0 is the session itself), or null. */
export const sessionBefore = (sessions, session, n) => {
  const i = sessions.indexOf(session);
  return i >= n && i >= 0 ? sessions[i - n] : null;
};

/** One symbol's series from an EODHD payload, through the store's mapper. Duplicate dates are counted, not kept. */
export function seriesOf(payload) {
  const { rows, dropped } = mapDailyRows(Array.isArray(payload) ? payload : []);
  const close = {};
  let duplicates = 0;
  for (const r of rows) {
    if (typeof r.date !== 'string') continue;
    if (Object.hasOwn(close, r.date)) { duplicates += 1; continue; }
    if (Number.isFinite(r.close) && r.close > 0) close[r.date] = r.close;
  }
  const dates = Object.keys(close).sort();
  return { close, dropped, duplicates, first: dates[0] ?? null, last: dates.at(-1) ?? null };
}

/** The prices as of a date: the sessions and every series cut to dates on or before it (rule 12). */
export function sliceTo(prices, date) {
  const close = {};
  for (const [sym, c] of Object.entries(prices.close)) {
    close[sym] = Object.fromEntries(Object.entries(c).filter(([d]) => d <= date));
  }
  return { sessions: prices.sessions.filter((s) => s <= date), close };
}

const closeAt = (px, sym, i) => {
  if (i < 0 || i >= px.sessions.length) return null;
  const c = px.close[sym]?.[px.sessions[i]];
  return Number.isFinite(c) && c > 0 ? c : null;
};

/** The return over `n` sessions ending at session index `i`, or null when a close is missing. */
export function retOver(px, sym, i, n) {
  const a = closeAt(px, sym, i - n);
  const b = closeAt(px, sym, i);
  return a !== null && b !== null ? b / a - 1 : null;
}

/** The move into session index `i` (close to close), or null. */
export const moveAt = (px, sym, i) => retOver(px, sym, i, 1);

// ── §3.1 Group readings ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Participation at session index `i`: of the sector's candidates with a 20-session return there, the share whose
 * return beats SPY's, in points (0 to 100). Null with no member or no SPY return.
 */
export function participationAt(px, i, members) {
  const spy = retOver(px, SPY, i, GROUP_SESSIONS);
  const rs = members.map((s) => retOver(px, s, i, GROUP_SESSIONS)).filter((r) => r !== null);
  if (spy === null || rs.length === 0) return { share: null, above: 0, of: rs.length };
  const above = rs.filter((r) => r > spy).length;
  return { share: (above * 100) / rs.length, above, of: rs.length };
}

/**
 * Participation at two sessions over THE SAME MEMBERS (review R-1): the sector's candidates with a 20-session return at
 * both, so a missing bar or a recent listing never makes a move that did not happen. `[a, b]` are session indices.
 */
export function participationPair(px, a, b, members) {
  const both = members.filter((s) => retOver(px, s, a, GROUP_SESSIONS) !== null && retOver(px, s, b, GROUP_SESSIONS) !== null);
  return { first: participationAt(px, a, both), second: participationAt(px, b, both), left: members.length - both.length };
}

/**
 * All eleven sectors' readings at the last session of `px` (already sliced to the date). Rank 1 is the highest fund
 * return against SPY's; a sector with no figure is unranked. Ties break by the fund's symbol.
 */
export function groupReadingsOf(px, candidates) {
  const i = px.sessions.length - 1;
  const spy = retOver(px, SPY, i, GROUP_SESSIONS);
  const all = SECTOR_FUNDS.map(({ fund, sector }) => {
    const f = retOver(px, fund, i, GROUP_SESSIONS);
    const members = candidates.filter((c) => c.sector === sector).map((c) => c.symbol);
    const { first: then, second: now, left: partLeft } = participationPair(px, i - PART_BACK, i, members);
    const leaders = members.map((s) => ({ symbol: s, r: retOver(px, s, i, GROUP_SESSIONS) })).filter((x) => x.r !== null)
      .sort((a, b) => b.r - a.r || (a.symbol < b.symbol ? -1 : 1)).slice(0, LEADERS).map((x) => ({ symbol: x.symbol, ret20Pts: pts(x.r) }));
    return {
      sector, fund, fundRelPts: f !== null && spy !== null ? pts(f - spy) : null, rank: null, of: null,
      partNow: now.share, partNowOf: now.of, partNowAbove: now.above, partThen: then.share, partThenOf: then.of, partThenAbove: then.above,
      partMovePts: now.share !== null && then.share !== null ? now.share - then.share : null, members: members.length, partLeft, leaders,
    };
  });
  const ranked = all.filter((g) => g.fundRelPts !== null).sort((a, b) => b.fundRelPts - a.fundRelPts || (a.fund < b.fund ? -1 : 1));
  ranked.forEach((g, k) => { g.rank = k + 1; g.of = ranked.length; });
  return all.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || (a.fund < b.fund ? -1 : 1));
}

/** Which sectors go on the sheet: the two ranked highest, the two ranked lowest, and any other whose participation moved 20 points or more. */
export function groupsOnSheet(groups) {
  const ranked = groups.filter((g) => g.rank !== null);
  const k = ranked.length;
  return ranked.filter((g) => g.rank <= 2 || g.rank > k - 2 || (g.partMovePts !== null && Math.abs(g.partMovePts) >= PART_MOVE_POINTS - EPS));
}

// ── §3.2 Down-day readings ───────────────────────────────────────────────────────────────────────────────────────────

/** The down days (SPY fell 0.5% or more) among sessions (i - span, i]; null when the history is too short. */
export function downDaysIn(px, i, span) {
  if (i - span < 0) return null;
  const out = [];
  for (let j = i - span + 1; j <= i; j += 1) {
    const m = moveAt(px, SPY, j);
    if (m === null) return null;
    if (isDownMove(m)) out.push(j);
  }
  return out;
}

/**
 * The down-day reading at the last session of `px`: the two counts, and each candidate's average move minus SPY's
 * over those down days (a candidate missing a move on any of them has no figure). The best eight, unless there are
 * fewer than six down days.
 */
export function downDayReadingOf(px, candidates) {
  const i = px.sessions.length - 1;
  const days = downDaysIn(px, i, DOWN_SPAN);
  if (days === null) return { down60: null, down10: null, tooFew: true, noHistory: true, names: [], figured: 0 };
  const down10 = days.filter((j) => j > i - DOWN_RECENT).length;
  const tooFew = days.length < MIN_DOWN_DAYS;
  const figures = candidates.map((c) => {
    const diffs = days.map((j) => { const m = moveAt(px, c.symbol, j); return m === null ? null : m - moveAt(px, SPY, j); });
    return { symbol: c.symbol, sector: c.sector, avgPts: diffs.length > 0 && diffs.every((d) => d !== null) ? pts(diffs.reduce((a, b) => a + b, 0) / diffs.length) : null };
  }).filter((f) => f.avgPts !== null);
  const names = tooFew ? [] : figures.sort((a, b) => b.avgPts - a.avgPts || (a.symbol < b.symbol ? -1 : 1)).slice(0, DOWN_NAMES);
  return { down60: days.length, down10, tooFew, noHistory: false, names, figured: figures.length };
}

// ── §3.3 Which companies are searched ────────────────────────────────────────────────────────────────────────────────

/**
 * The 16 candidates with the largest 5-session move against their own sector fund, either way (ties by symbol). A
 * candidate with no sector, no fund or no move is left out and counted.
 */
export function eventPicksOf(px, candidates) {
  const i = px.sessions.length - 1;
  const figured = [];
  let unfigured = 0;
  for (const c of candidates) {
    const fund = FUND_OF_SECTOR[c.sector];
    const s = retOver(px, c.symbol, i, EVENT_SESSIONS);
    const f = fund ? retOver(px, fund, i, EVENT_SESSIONS) : null;
    if (s === null || f === null) { unfigured += 1; continue; }
    figured.push({ symbol: c.symbol, sector: c.sector, fund, rel5Pts: pts(s - f) });
  }
  figured.sort((a, b) => Math.abs(b.rel5Pts) - Math.abs(a.rel5Pts) || (a.symbol < b.symbol ? -1 : 1));
  return { picks: figured.slice(0, EVENT_COMPANIES), unfigured };
}

/** All of a date's price readings, computed on the prices cut to the date (rule 12). */
export function sheetInputsOf(prices, date, candidates) {
  const px = sliceTo(prices, date);
  if (px.sessions.at(-1) !== date) throw new Error(`the date ${date} is not a session of the price list`);
  return { date, groups: groupReadingsOf(px, candidates), down: downDayReadingOf(px, candidates), events: eventPicksOf(px, candidates) };
}

// ── The news window and what the reading is shown ────────────────────────────────────────────────────────────────────

const dayShift = (iso, days) => new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * The 7 days ending at the date's close: the search's published-date window (the close instant from the calendar,
 * and 7 × 24 hours before it), and the calendar days an event may be dated (the date and the six days before it).
 */
export function newsWindowOf(date) {
  const day = getSessionForDate(date);
  if (!day?.isTradingDay || !Number.isFinite(day.closeMs)) throw new Error(`${date} is not a session`);
  return {
    date, startPublishedDate: new Date(day.closeMs - NEWS_DAYS * DAY_MS).toISOString(), endPublishedDate: new Date(day.closeMs).toISOString(),
    firstDay: dayShift(date, -(NEWS_DAYS - 1)), lastDay: date,
  };
}

/** One company's search body: round 2's company query, `auto`, ten results with highlights, inside the window. No `decisions`. */
export const searchBodyOf = (name, w) => ({
  query: companyQuery(name), type: 'auto', numResults: 10, startPublishedDate: w.startPublishedDate, endPublishedDate: w.endPublishedDate, contents: { highlights: true },
});

/**
 * THE KNOWN SITES (§3.3): a screen, and provisional. A site is known when its host is one of these or ends in "." and
 * one of these, or when its host, cut to letters and digits, contains the company's core name cut the same way (at
 * least MIN_CORE_CHARS letters and digits).
 */
export const KNOWN_SITES = Object.freeze([
  // regulators and courts (US federal, the EU, the UK)
  'sec.gov', 'fda.gov', 'ftc.gov', 'justice.gov', 'federalreserve.gov', 'fdic.gov', 'occ.gov', 'occ.treas.gov', 'treasury.gov', 'cftc.gov',
  'fcc.gov', 'ferc.gov', 'epa.gov', 'faa.gov', 'nhtsa.gov', 'cms.gov', 'uscourts.gov', 'supremecourt.gov', 'europa.eu', 'gov.uk',
  // exchanges and their regulator
  'nasdaq.com', 'nyse.com', 'finra.org',
  // news agencies
  'reuters.com', 'apnews.com', 'bloomberg.com', 'afp.com',
  // business news
  'wsj.com', 'ft.com', 'cnbc.com', 'marketwatch.com', 'barrons.com', 'nytimes.com', 'washingtonpost.com', 'economist.com',
  'fortune.com', 'businessinsider.com', 'axios.com', 'theinformation.com', 'bbc.com', 'bbc.co.uk', 'theguardian.com',
  // press-release wires
  'businesswire.com', 'prnewswire.com', 'globenewswire.com', 'accesswire.com', 'newswire.ca',
]);

const alnum = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Is the site known for this company? `site` is a host as siteOf gives it. */
export function knownSite(site, coreName) {
  const host = String(site ?? '').toLowerCase();
  if (!host) return false;
  if (KNOWN_SITES.some((k) => host === k || host.endsWith(`.${k}`))) return true;
  const core = alnum(coreName);
  return core.length >= MIN_CORE_CHARS && alnum(host).includes(core);
}

const extractOf = (r) => clip((Array.isArray(r?.highlights) ? r.highlights.join(' … ') : String(r?.text ?? '')).replace(/\s+/g, ' ').trim(), EXTRACT_CHARS);

/**
 * What the reading is shown: in Exa's order, the results dated inside the window (an instant at or after its start
 * and at or before its end), the first five, numbered 1 to 5. Results with no date and results outside are counted.
 * The day shown is the New York day of the instant, the calendar the event's date is checked on (review R-2). A date
 * with no time (YYYY-MM-DD), or a stamp at exactly midnight UTC (how such a date is often written), may be from after
 * the close, so it is read as that day only and is inside only from the window's first New York day to the day before
 * the date (review R-3); such results are counted.
 */
const MIDNIGHT_UTC_RE = /^\d{4}-\d{2}-\d{2}T00:00(?::00(?:\.0+)?)?(?:Z|\+00:00)$/;

export function shownOf(results, w, coreName) {
  const lo = Date.parse(w.startPublishedDate);
  const hi = Date.parse(w.endPublishedDate);
  const loDay = toEtParts(new Date(lo)).dateStr;
  const shown = [];
  let noDate = 0;
  let outside = 0;
  let dateOnly = 0;
  for (const r of Array.isArray(results) ? results : []) {
    const raw = typeof r?.publishedDate === 'string' ? r.publishedDate.trim() : '';
    const t = Date.parse(raw);
    if (!Number.isFinite(t)) { noDate += 1; continue; }
    // A day with no time, or a stamp at exactly midnight UTC (how a day with no time is often written), is read as
    // that day only: its hour is unknown, so it is inside only for a day before the date's own (review R-3, refuter).
    const bare = isIsoDay(raw) || MIDNIGHT_UTC_RE.test(raw);
    if (bare) dateOnly += 1;
    const dayOnly = bare ? raw.slice(0, 10) : null;
    const inside = bare ? dayOnly >= loDay && dayOnly < w.lastDay : t >= lo && t <= hi;
    if (!inside) { outside += 1; continue; }
    if (shown.length >= TOP) continue;
    const url = String(r?.url ?? '');
    const site = siteOf(url);
    shown.push({ n: shown.length + 1, title: String(r?.title ?? '').replace(/\s+/g, ' ').trim(), site, url, publishedDate: r.publishedDate, day: bare ? dayOnly : toEtParts(new Date(t)).dateStr, known: knownSite(site, coreName), extract: extractOf(r) });
  }
  return { shown, noDate, outside, dateOnly, returned: Array.isArray(results) ? results.length : 0 };
}

// ── The reading (one call per company searched) ──────────────────────────────────────────────────────────────────────

export const READING_INSTRUCTION = [
  '## This task: did something happen to this company in these seven days?',
  'You are given one company, the seven days ending at one session\'s close, and the top results of a news search for those days: numbered, each with its title, site, whether its site is known, its date and an extract.',
  'Say whether an event happened to this company in these seven days. If more than one did, give the one that matters most to the company.',
  '- An event is something that happened in these seven days: results, guidance, a regulator\'s or a court\'s decision, a deal, a product, a change of management, or an incident.',
  '- A recap of earlier news is not an event. A forecast, an opinion, a price target or a rumour is not an event.',
  '- The event must rest on one result marked known. Give that result\'s number.',
  `- Give the day it happened as YYYY-MM-DD, whether it is good, bad or unclear for the company, and what happened in one sentence of at most ${LINE_CHARS} characters.`,
  '- If no result marked known reports such an event, say there is no event.',
  'Call the tool once.',
].join('\n');

/** The reading's tool. `source` runs 1 to the number shown. No enum is built from anything read. */
export function readingTool(n) {
  return {
    name: 'company_event',
    description: 'Submit whether an event happened to this company in these seven days, and if so the one that matters most. Call it exactly once.',
    input_schema: {
      type: 'object', additionalProperties: false, required: ['event_found'],
      properties: {
        event_found: { type: 'boolean', description: 'True when a result marked known reports an event in these seven days.' },
        event: {
          type: 'object', additionalProperties: false, required: ['kind', 'date', 'direction', 'line', 'source'],
          description: 'The one event, when event_found is true. Leave it out otherwise.',
          properties: {
            kind: { type: 'string', enum: [...EVENT_KINDS], description: 'results · guidance · regulator_or_court · deal · product · management · incident' },
            date: { type: 'string', description: 'The day it happened, as YYYY-MM-DD.' },
            direction: { type: 'string', enum: [...DIRECTIONS], description: 'good · bad · unclear, for the company' },
            line: { type: 'string', description: `What happened, in one sentence of at most ${LINE_CHARS} characters.` },
            source: { type: 'integer', minimum: 1, maximum: Math.max(1, n), description: 'The number of the result it rests on.' },
          },
        },
      },
    },
  };
}

/** The reading's message. `pick` from eventPicksOf; `w` from newsWindowOf; `shown` from shownOf. */
export function readingUserText(pick, w, shown) {
  const out = [`The company: ${companyNameOf(pick.symbol)} (${pick.symbol}), ${pick.sector}`, `The seven days: ${w.firstDay} to ${w.lastDay}, ending at that session's close`, '', 'What the news search found, numbered:'];
  for (const t of shown) out.push(`${t.n}. Title: ${t.title || '(none)'} | Site: ${t.site || '(none)'} | Known: ${t.known ? 'yes' : 'no'} | Date: ${t.day} | Extract: ${t.extract || '(none)'}`);
  return out.join('\n');
}

export function readingRequest(pick, w, shown) {
  return {
    system: [{ type: 'text', text: `${shadowIdentity().text}\n\n${READING_INSTRUCTION}` }],
    messages: [{ role: 'user', content: readingUserText(pick, w, shown) }], tools: [readingTool(shown.length)], tool_choice: { ...TOOL_CHOICE },
  };
}

const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDay = (s) => typeof s === 'string' && ISO_DAY_RE.test(s) && new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s;
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Code's checks on a reading (§3.3). `found` is the event given (event_found true), else none. The three checks:
 *   source_shown  its source is the number of a result shown
 *   site_known    that result's site is known (knownSite, re-run here, not read from the message)
 *   date_inside   its date is a calendar day from the window's first day to the date itself
 * Apart from them, `shape`: kind and direction from their lists, a line of 1 to 140 characters, a whole-number
 * source. An event goes on the sheet only when all four hold.
 */
export function checkReading(input, shown, w, coreName) {
  const found = input?.event_found === true;
  const ev = found ? input?.event ?? null : null;
  if (!found) return { found: false, event: null, checks: null, pass: false, shapeOk: null, givenWhenNone: input?.event != null };
  const cited = Number.isInteger(ev?.source) ? shown.find((t) => t.n === ev.source) ?? null : null;
  const checks = {
    source_shown: cited !== null,
    site_known: cited !== null && knownSite(cited.site, coreName),
    date_inside: isIsoDay(ev?.date) && ev.date >= w.firstDay && ev.date <= w.lastDay,
  };
  const line = str(ev?.line);
  const shapeOk = ev !== null && EVENT_KINDS.includes(ev.kind) && DIRECTIONS.includes(ev.direction) && line.length > 0 && [...line].length <= LINE_CHARS && Number.isInteger(ev.source);
  const three = Object.values(checks).every(Boolean);
  return { found: true, event: ev, cited, checks, three, shapeOk, pass: three && shapeOk };
}

// ── The sheet ────────────────────────────────────────────────────────────────────────────────────────────────────────

const sign = (x, d = 1) => (x >= 0 ? `+${x.toFixed(d)}` : `−${Math.abs(x).toFixed(d)}`);
const pctText = (x) => `${Math.round(x)}%`;

/** What was seen, in plain words (the desk's message and the readable file share it). */
export function itemText(item) {
  const f = item.facts;
  if (item.kind === 'group') {
    const part = f.partNow === null ? 'no candidates to count' : `${pctText(f.partNow)} of its candidates (${f.partNowAbove} of ${f.partNowOf}) beat SPY over 20 sessions, against ${f.partThen === null ? 'no figure' : `${pctText(f.partThen)} (${f.partThenAbove} of ${f.partThenOf})`} ten sessions earlier`;
    const lead = f.leaders.length ? `Its strongest candidates over 20 sessions: ${f.leaders.map((l) => `${l.symbol} ${sign(l.ret20Pts)}%`).join(', ')}.` : 'It has no candidate with a 20-session figure.';
    return `${f.sector} (fund ${f.fund}): the fund's 20-session return was ${sign(f.fundRelPts)} points against SPY's, rank ${f.rank} of ${f.of}. ${part}. ${lead}`;
  }
  if (item.kind === 'down_day' && item.sub === 'count') {
    if (f.noHistory) return 'Down days: too little history to count.';
    const base = `Down days (SPY fell 0.5% or more): ${f.down60} in the last 60 sessions, ${f.down10} of them in the last 10.`;
    return f.tooFew ? `${base} Too few down days to read.` : base;
  }
  if (item.kind === 'down_day') {
    return `${f.symbol} (${companyNameOf(f.symbol)}, ${f.sector}): on those ${f.days} down days it moved ${sign(f.avgPts, 2)} points a day against SPY, on average.`;
  }
  return `${f.symbol} (${companyNameOf(f.symbol)}, ${f.sector}): ${f.eventKind.replace(/_/g, ' ')}, ${f.direction} for the company. ${f.line} Source: ${f.source.site}, ${f.source.day}. Searched because its move over the last 5 sessions against ${f.fund} was ${sign(f.rel5Pts)} points.`;
}

const withText = (item) => ({ ...item, text: itemText(item) });

/**
 * One dated sheet. `inputs` from sheetInputsOf; `events` the checked readings that passed, in pick order, each
 * { pick, check }. Ids: G1… in rank order, P1 (the counts) then P2… in figure order, E1… in pick order.
 */
export function sheetOf(inputs, events) {
  const items = [];
  groupsOnSheet(inputs.groups).forEach((g, k) => items.push(withText({ id: `G${k + 1}`, kind: 'group', date: inputs.date, facts: g })));
  const d = inputs.down;
  items.push(withText({ id: 'P1', kind: 'down_day', sub: 'count', date: inputs.date, facts: { down60: d.down60, down10: d.down10, tooFew: d.tooFew, noHistory: d.noHistory } }));
  d.names.forEach((nm, k) => items.push(withText({ id: `P${k + 2}`, kind: 'down_day', sub: 'name', date: inputs.date, facts: { ...nm, days: d.down60 } })));
  events.forEach((e, k) => {
    const c = e.check.cited;
    items.push(withText({
      id: `E${k + 1}`, kind: 'event', date: e.check.event.date,
      facts: { symbol: e.pick.symbol, sector: e.pick.sector, fund: e.pick.fund, rel5Pts: e.pick.rel5Pts, eventKind: e.check.event.kind, direction: e.check.event.direction, line: str(e.check.event.line), source: { n: c.n, title: c.title, site: c.site, day: c.day, url: c.url } },
    }));
  });
  return { name: inputs.date, date: inputs.date, items };
}

/** The empty sheet (§3.4): no items. */
export const emptySheetOf = (date) => ({ name: 'empty', date, items: [] });

/** The quiet sheet (§3.4): a date's group readings for the sectors ranked 5, 6 and 7 only, as G1 to G3. */
export function quietSheetOf(inputs) {
  const items = inputs.groups.filter((g) => g.rank !== null && g.rank >= 5 && g.rank <= 7).map((g, k) => withText({ id: `G${k + 1}`, kind: 'group', date: inputs.date, facts: g }));
  return { name: 'quiet', date: inputs.date, items };
}

export const round = round2;
