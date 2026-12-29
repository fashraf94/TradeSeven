// api/_utils/planUpdates/monitoringAnswers.test.js
//
// Monitoring in tabs, the screens (the written go of 27 Dec 2026, ruling 8) — THE SCREENS' EXAMPLES ARE THE SERVER'S OWN
// ANSWERS. The followed rows, the opened row and the pattern's replay are tested and shown on their local page from one file,
// src/components/CommandCenter/__fixtures__/monitoringAnswers.json. This row makes every answer in it again and compares:
// an example is never written by hand, and a change of an answer's shape is red here before a screen is wrong. It is made in
// the way api/_utils/planPicture/planPageAnswers.test.js makes the plan page's.
//
// EACH WORLD IS ONE STORED PLAN, asked as the routes ask: its row on the Plans tab (directionPlans/row.js), its panel
// (answer.js panelAnswerOf) and, where the panel offers it, the replay of its pattern (planPicture/answer.js). All three are of
// the same documents at the same moment, and each is kept as an INVITED player is sent it (playerView.js): a screen's test
// cannot lean on a field no player receives.
//
//   worlds    by name: `{ now, row, panel }`, and `replay`, `{ patternReplay, code }`, for the worlds that are there for it (REPLAYED)
//   answers   by name: what one press answers, `{ now, panel, done }`
//   refusals  by its code: the whole answer of a replay that cannot be shown
//   Write the file again after a change that is meant:  WRITE_MONITORING_ANSWERS=1 npx vitest run api/_utils/planUpdates/monitoringAnswers.test.js
//
// A VARIANT IS MADE BY CHANGING WHAT IS STORED, never the answer. The prices, the nights and the scan's rows are the nightly
// jobs' own builders' (planPicture/__fixtures__/worlds.js). The research is the form fixture's session with its fields filled,
// its row and the plan by their own functions. An update is written here, and held below to the fields of one the real job stored.
//
// THE COMPANY IS THE APPROVED DRAWING'S, Quanta, so the founder can lay the page beside it. Every price, headline and day of a
// report here is made up. The sites end in ".example", which is nobody's.

import { describe, expect, it, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// the three switches, each read when it is asked
const flags = vi.hoisted(() => ({ checks: false, wakes: false, picture: false }));
vi.mock('../../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return flags.checks; } }));
vi.mock('../../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return flags.wakes; } }));
vi.mock('../planPicture/mode.js', async (original) => ({ ...(await original()), planPictureIsOn: () => flags.picture }));

import { followedRowOf, planRowOf } from '../directionPlans/row.js';
import { formDocs } from '../ideaPlans/__fixtures__/planForms.js';
import { planOf } from '../ideaPlans/model.js';
import { readPlan } from '../ideaPlans/store.js';
import { playerAnswerOf } from '../invitedPlayers/playerView.js';
import { checkDbOf, runAt } from '../planChecks/__fixtures__/checkNight.js';
import { LINES } from '../planChecks/lines.js';
import { awayOf } from '../../../src/components/CommandCenter/hub/replayModel.js';
import { pictureAnswerOf } from '../planPicture/answer.js';
import { sizeText } from '../planPicture/format.js';
import {
  EVENING_OF_S, PLAYER, S, SPLITS, dateWrongIf, docsOf, indicatedFor, keptBars, laterWorld, nightsTo, priceWrongIf, reportDates, sessionsAfter,
} from '../planPicture/__fixtures__/worlds.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { DIRECTION_MAX } from '../sharedResearch/session.js';
import { readOwnedSession } from '../sharedResearch/store.js';
import { panelActionOf, panelAnswerOf, rowCheckOf, startDayOf } from './answer.js';
import { LINES_STATUS } from './lines.js';
import { CHECK_STATES, PANEL_OPS, REQUEST_STATES } from './model.js';
import { etDateOf } from './source.js';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'src', 'components', 'CommandCenter', '__fixtures__', 'monitoringAnswers.json');

const ID = 'plan-1';
const PLAN = `ideaPlans/${ID}`;
const SESSION = `sharedResearchSessions/${ID}`;
const RECORD = `researchWork/sr_${ID}`;
const OFF = Object.freeze({ checks: false, wakes: false, picture: false });
const ON = Object.freeze({ checks: true, wakes: true, picture: true });

// ── the made-up prices ──────────────────────────────────────────────────────

/** The night the plan came in: followed on Tuesday 22 Dec 2026, an hour after the close. */
const DAY0 = '2026-12-22';
const FOLLOWED = '2026-12-22T22:00:00.000Z';

const cents = (v) => Number(v.toFixed(2));
/** A fixed run of numbers from −0.5 to 0.5: the same ones every time. This and the next are planPageAnswers.test.js's own. */
function wobble(seed) {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return x / 2147483647 - 0.5; };
}
/** Daily bars along `path` (`[day, close]`, straight between two of them), each day off it by up to half of `swing`, newest first, ending at `night`. */
function naturalBars(night, { seed, path, swing, wick, volume }) {
  const next = wobble(seed);
  const n = path[path.length - 1][0] + 1;
  const along = (i) => {
    const k = path.findIndex(([day]) => day >= i);
    if (k === 0) return path[0][1];
    const [[from, a], [to, b]] = [path[k - 1], path[k]];
    return a + ((b - a) * (i - from)) / (to - from);
  };
  const days = [];
  let before = path[0][1];
  for (let i = 0; i < n; i += 1) {
    const close = cents(along(i) + (path.some(([day]) => day === i) ? 0 : next() * swing));
    const open = cents(before + next() * swing * 0.35);
    const high = cents(Math.max(open, close) + (0.15 + Math.abs(next()) * 2) * wick);
    const low = cents(Math.min(open, close) - (0.15 + Math.abs(next()) * 2) * wick);
    const busy = 1 + (Math.abs(close - before) / swing) * 0.5;
    days.push({ open, high, low, close, adjustedClose: close, volume: Math.round(volume * (0.97 + next() * 0.5) * busy) });
    before = close;
  }
  return keptBars(night, { n, patch: (bars) => bars.forEach((bar, i) => Object.assign(bar, days[n - 1 - i])) });
}

// it rose, came back to its 20-day average the session before, and closed back above it: the Trend Follower's whole pattern
const TO_THE_DIP = [[0, 290], [28, 315], [45, 305], [70, 352.5], [82, 340], [100, 385], [112, 417], [117, 432], [119, 448], [122, 438], [126, 424], [127, 421], [128, 428], [129, 434]];
// it rose and never came back to that average: the first step after the trend does not hold
const NO_DIP = [[0, 290], [28, 308], [45, 316], [70, 344], [82, 352], [100, 383], [112, 404], [120, 419], [126, 430], [129, 437]];
const STOCK = { seed: 11, swing: 7.5, wick: 3.1, volume: 2_100_000 };
const FUND = { seed: 7, swing: 0.5, wick: 0.25, volume: 9_000_000, path: [[0, 148], [60, 155], [100, 160], [129, 164]] };

/** The bars from `splitOn` on, as a two for one split leaves them. */
const halvedFrom = (bars, splitOn) => bars.map((b) => (b.date < splitOn ? b : { ...b, ...Object.fromEntries(['open', 'high', 'low', 'close', 'adjustedClose'].map((k) => [k, cents(b[k] / 2)])), volume: b.volume * 2 }));

/**
 * What the nightly jobs had stored by the last of `after`: the closes since DAY0, one a session. The night the plan came in is
 * kept as it was stored that night. `splitOn`: a two for one split that day. `answers`: a night's split answer in place of "none".
 * `dayBefore`: the evening the plan was followed, when the latest finished night is still the one before.
 */
function pricesOf({ path = TO_THE_DIP, after = [], splitOn = null, answers = {}, dayBefore = false } = {}) {
  const night = after.length === 0 ? DAY0 : sessionsAfter(DAY0, after.length).at(-1);
  const first = path.at(-1)[0] + 1;
  const stock = naturalBars(night, { ...STOCK, path: [...path, ...after.map((close, i) => [first + i, close])] });
  const fund = naturalBars(night, { ...FUND, path: after.length === 0 ? FUND.path : [...FUND.path, [first - 1 + after.length, cents(164 + 0.35 * after.length)]] });
  const to = (day, bars) => bars.filter((b) => b.date <= day);
  const made = { family: 'tf1', symbol: 'PWR' };
  const nightsOf = (nights) => Object.fromEntries([...nights].filter(([, doc]) => doc !== null).map(([n, doc]) => [`dailyBarNights/${n}`, doc]));
  if (dayBefore) return { ...docsOf({ ...made, bars: to(S, stock), fund: to(S, fund), night: S }), ...nightsOf(nightsTo(S)) };
  const nights = nightsTo(night, answers);
  return {
    ...docsOf({ ...made, bars: to(DAY0, stock), fund: to(DAY0, fund), night: DAY0 }),
    ...(night === DAY0 ? {} : docsOf({ ...made, bars: splitOn === null ? stock : halvedFrom(stock, splitOn), splits: splitOn === null ? [] : [SPLITS.twoForOne(splitOn)], fund, night, nights })),
    ...nightsOf(nights),
  };
}

// ── the research and the plan ───────────────────────────────────────────────

const fid = (n) => `f_00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Four made-up pages: the site, the day it was published, and what it states. */
const PAGES = [
  ['gridwork.example', '2026-12-14', 'The company reported a larger backlog of signed work.'],
  ['utilitybrief.example', '2026-12-09', 'The company builds power lines for utilities.'],
  ['powerwatch.example', '2026-11-30', 'Utilities hired the company to connect new data centers.'],
  ['orderbook.example', '2026-12-18', 'Its last report gave the size of its backlog.'],
];
const OWN_WORDS = 'Data centers are running short of power.';
const SELLS = 'Data centers need new power lines, and Quanta is hired to build them.';
const IF_RIGHT = 'More data centers mean more lines to build, and more of that work goes to Quanta.';
const TEST = 'Quanta\'s backlog of signed work shrinks in its next report.';
const PEERS = [
  { symbol: 'DUK', name: 'Duke Energy Corporation', relation: 'customer', from: 'map', linkId: 'pwr-duk', otherLinkIds: [], link: 'Duke Energy hires Quanta to build power lines.', quote: null, url: 'https://utilitybrief.example/links', publishedDate: '2026-11-04' },
  { symbol: 'ETN', name: 'Eaton Corporation PLC', relation: 'supplier', findingId: fid(3), why: 'Eaton sells the switches that go into new lines.' },
  { symbol: 'MTZ', name: 'MasTec Inc', relation: 'competitor', findingId: fid(2), why: 'MasTec builds power lines too.' },
];

const candidate = (over = {}) => ({ symbol: 'PWR', name: 'Quanta Services Inc', role: 'supplier', sells: SELLS, ifRight: IF_RIGHT, findingId: fid(2), linkFindingId: fid(3), ...over });
const typed = (text) => ({ read: 'sentence', text });
/** How the read step took a typed sentence (sharedResearch/form.js): as an idea, or as an area of companies. */
const [AS_IDEA, AS_AREA] = ['idea', 'direction'].map((kind) => ({ state: 'read', kind }));
const BY_AGENT = { by: 'agent', fromContext: false };
const FROM_CONTEXT = { by: 'player', fromContext: true };
const premiseOf = (state, line, findingId = null) => ({ claim: 'condition', state, line, findingId });
const NOT_SHOWN = premiseOf('not_shown', 'No source shows it.');
/** What the plan's idea is made of: its form's own fields, and the offered direction's id where one began it. A form keeps a first part, a second, both or neither. */
const thought = (over = {}) => ({ input: typed(OWN_WORDS), route: AS_IDEA, premise: NOT_SHOWN, candidates: [candidate()], choice: BY_AGENT, ...over });
const IDEAS = {
  // typed as a sentence that states something: two parts, and nobody found a source for the first
  two: thought(),
  twoShown: thought({ premise: premiseOf('shown', 'A source states that data centers wait for power.', fid(1)) }),
  twoStale: thought({ premise: premiseOf('stale', 'A source from March states it.', fid(1)) }),
  twoUnconfirmed: thought({ premise: premiseOf('unconfirmed', null) }),
  // a company the player took from the list beside the ones found: no source was looked for from the idea to it
  secondOpen: thought({ premise: premiseOf('shown', 'A source states that data centers wait for power.', fid(1)), candidates: [candidate({ symbol: 'ETN', name: 'Eaton Corporation PLC' })], choice: FROM_CONTEXT }),
  bothOpen: thought({ candidates: [candidate({ symbol: 'ETN', name: 'Eaton Corporation PLC' })], choice: FROM_CONTEXT }),
  // from a direction, one the app offered or one the player typed: no first part is stored, and the second has its source
  offered: { offerId: 'electric-grid-equipment', input: typed('Equipment for the electric grid'), route: AS_AREA, premise: null, candidates: [candidate()], choice: BY_AGENT },
  area: { input: typed('Companies that build power lines'), route: AS_AREA, premise: null, candidates: [candidate()], choice: BY_AGENT },
  // a ticker: neither part
  ticker: { input: { read: 'ticker', text: 'PWR' }, premise: null, candidates: [], choice: { by: null, fromContext: false } },
};

/** The research as its last step stored it: the session with its row, and its record, for `symbol`. `isOlder`: a row stored before the opening sentence was built. */
function researchOf({ idea: { offerId = null, ...idea } = IDEAS.two, wrongIf = null, symbol = 'PWR', name = 'Quanta Services Inc', done = '2026-12-22T20:10:00.000Z', isOlder = false, pages = PAGES, peers = PEERS } = {}) {
  const docs = formDocs({ sessionId: ID, userId: PLAYER });
  const [session, record] = [docs[SESSION], docs[RECORD]];
  const [one] = record.findings;
  record.findings = pages.map(([site, day, fact], i) => {
    const url = `https://${site}/story-${i + 1}`;
    // a page that states no day of its own has none: the day it was found is not the day it was published
    return { ...structuredClone(one), findingId: fid(i + 1), symbol, fact, source: { ...one.source, recordId: url, url, label: `${site} · Story ${i + 1}` }, asOf: day && `${day}T00:00:00.000Z`, at: day ? `${day}T00:00:00.000Z` : done };
  });
  const { form } = session;
  const own = (c) => (c.symbol === 'PWR' ? { ...c, symbol, name } : c);
  Object.assign(form, { ...idea, candidates: idea.candidates.map(own), choice: { ...form.choice, symbol, name, ...idea.choice }, updatedAt: done });
  Object.assign(form.fields, {
    question: { ...form.fields.question, text: 'Will the backlog keep growing?', findingIds: [fid(4)] },
    fact: { ...form.fields.fact, text: 'The company reported a larger backlog.', findingId: fid(1), url: record.findings[0]?.source.url ?? null, publishedDate: pages[0]?.[1] ?? null },
    wrongIf: { ...form.fields.wrongIf, text: TEST, check: 'figure', value: { figure: '35' }, findingIds: [fid(4)], ...(wrongIf ?? {}) },
    peers: { ...form.fields.peers, state: 'filled', reason: null, items: structuredClone(peers).filter((p) => p.symbol !== symbol) },
    nextCheck: { ...form.fields.nextCheck, date: '2026-12-30', rule: 'default', what: 'Whether the backlog is still growing.', firstCheckSessions: 5, earningsRead: 'ok', earningsWithin15: [], earningsSymbol: null },
  });
  session.planRow = planRowOf({ form, findings: record.findings, urls: new Map(), nowIso: done, offerId });
  // It keeps neither where the plan came from nor what the company sells; its form still holds that line.
  if (isOlder) for (const fact of ['cameFrom', 'sells']) delete session.planRow[fact];
  return docs;
}
/** A company listed abroad, which no report calendar has. */
const ABROAD = { symbol: 'PRY.MI', name: 'Prysmian SpA', relation: 'supplier', findingId: fid(3), why: 'Prysmian makes the cables that go into new lines.' };
/** A company's stored dates, each with its time of day in the vendor's own word. */
const timedDates = (symbol, reports) => {
  const docs = reportDates(symbol, [], '2026-12-30');
  docs[`companyReportDates/${symbol}`].reports = reports.map(([date, timing]) => ({ date, timing, period: null }));
  return docs;
};
const REPORTS = (night) => ({ ...reportDates('PWR', ['2027-02-19'], night), ...reportDates('DUK', ['2027-02-09'], night), ...reportDates('ETN', ['2027-01-29'], night), ...reportDates('MTZ', [], night) });

// ── what the checks left behind ─────────────────────────────────────────────

const quiet = (last = null) => ({ text: last === null ? LINES.quiet_first({ symbol: 'PWR' }) : LINES.quiet({ symbol: 'PWR', lastCheckDay: last.night, night: last.at }), by: 'code', code: last === null ? 'quiet_first' : 'quiet' });
const headline = (title, over = {}) => ({ kind: 'headline', id: 'n-1', title, url: 'https://powerwatch.example/n-1', publication: 'powerwatch.example', publishedDate: '2026-12-29', quote: title, ...over });
const READ = Object.freeze({ headlines: 6, headlinesCut: false, priceNights: 5, reportCalendar: true });
/** The morning after a night's close, when the job runs. */
const morningOf = (night) => `${new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10)}T13:36:00.000Z`;

/** One stored update (planChecks/check.js writes it; "the fields of one the real job stored" below holds this to it). */
function updateOf({ night = '2026-12-30', result = 'quiet', before = 'holding', after = 'holding', line = quiet(), wokenBy = ['check_date'], items = [], read = READ, priceTest = null, figures = null, planEnded = false, nextCheckDate = '2027-01-07', wokenMoves = null } = {}) {
  return {
    schema: 'fantasytrades.update/1', updateId: `upd-${night}`, checkId: `chk-${night}`, planId: ID, userId: PLAYER, symbol: 'PWR', night, at: morningOf(night), result,
    health: { before, after }, wokenBy, line, items, moves: null, figures, priceTest, knownAdded: 0, planEnded, nextCheckDate, wordsVersion: 4,
    // an update stored before the check wrote what it read has no such block
    ...(read === null ? {} : { read }),
    ...(wokenMoves === null ? {} : { wokenMoves }),
  };
}
const FIRST = { before: 'not_checked' };
/** The plan as its last check left it: `updates` the newest first. */
const checkedBy = (updates, over = {}) => (plan) => {
  const [last] = updates;
  return {
    ...plan, rev: plan.rev + updates.length, lastCheck: { night: last.night, checkId: last.checkId, at: last.at, result: last.result },
    health: { state: last.health.after, at: last.at, reason: null, strainedChecks: 0, calmChecks: 0 }, nextCheck: { ...plan.nextCheck, date: last.nextCheckDate }, ...over,
  };
};
const endedByTest = (updates, day) => checkedBy(updates, { status: 'ended', ended: { at: updates[0].at, by: 'code', reason: 'wrong_if', day } });
const MOVE = (day, move) => ({ kind: 'move', symbol: 'PWR', day, move, fundSymbol: 'XLI', fundMove: -0.004, marketSymbol: 'SPY', marketMove: 0.002 });

// ── a world, and what is asked of it ────────────────────────────────────────

/** The same store with one kind of document that cannot be read: `isDown` says which, by its path or its collection. */
const failing = (db, isDown) => ({
  ...db,
  collection: (name) => { if (isDown(`${name}/`)) throw new Error('planted: the store is down'); return db.collection(name); },
  getAll: async (...refs) => { if (refs.some((r) => r?.path && isDown(r.path))) throw new Error('planted: the store is down'); return db.getAll(...refs); },
});
/** One plan and everything stored round it. `docs` adds or replaces documents (undefined takes one away). */
function worldOf({ prices = {}, research = {}, now, on = ON, reports = true, plan: as = (p) => p, followedAt = FOLLOWED, updates = [], docs = {}, archetype = 'momentum_chaser' }) {
  const held = researchOf(research);
  const { ok, plan, code } = planOf({ session: held[SESSION], record: held[RECORD], userId: PLAYER, nowIso: followedAt });
  if (!ok) throw new Error(`monitoringAnswers: no plan, ${code}`);
  const all = {
    ...pricesOf(prices), ...held, ...(reports ? REPORTS(DAY0) : {}), 'agents/agent-1': { ownerId: PLAYER, archetype, name: 'Shadow' },
    ...Object.fromEntries(updates.map((u) => [`ideaUpdates/${u.updateId}`, u])), [PLAN]: as({ ...plan, archetype }), ...docs,
  };
  return { db: makeWakeDb(Object.fromEntries(Object.entries(all).filter(([, doc]) => doc !== undefined)), { nested: true }), nowMs: Date.parse(now), on };
}
/** A Diversifier's plan on Cisco, or a Contrarian's, followed on the evening of 21 Dec: the picture folder's own world some sessions later. */
function diversifierOf({ later, now, docs = {}, plan = {}, world = 'D1', archetype = 'diversifier' }) {
  const w = laterWorld(world, { later });
  const held = researchOf({ idea: { ...IDEAS.area, candidates: [candidate({ sells: 'Data centers buy its switches.' })], input: typed('The network gear inside data centers') }, symbol: 'CSCO', name: 'Cisco Systems Inc', done: '2026-12-21T20:10:00.000Z', wrongIf: { text: 'Its orders fall in the next report.' } });
  const made = planOf({ session: held[SESSION], record: held[RECORD], userId: PLAYER, nowIso: EVENING_OF_S }).plan;
  const all = { ...w.docs, ...held, ...reportDates('CSCO', ['2027-02-10'], S), [PLAN]: { ...made, archetype, ...plan }, ...docs };
  return { db: makeWakeDb(Object.fromEntries(Object.entries(all).filter(([, doc]) => doc !== undefined)), { nested: true }), nowMs: Date.parse(now), on: ON };
}

const todayOf = (nowMs) => etDateOf(new Date(nowMs).toISOString());
const sent = (answer) => JSON.parse(JSON.stringify(playerAnswerOf(answer)));
const replayOf = ({ db, nowMs, on }) => {
  Object.assign(flags, on);
  return pictureAnswerOf(() => db, {
    uid: PLAYER, id: ID, admitted: true, replay: { startDayOf, todayEt: todayOf(nowMs) },
    readPlan: (planId) => readPlan(db, { uid: PLAYER, planId }), readForm: (sessionId) => readOwnedSession(db, { uid: PLAYER, sessionId }),
  });
};
/** The row and the panel of one world, and with `replayed` its replay, each as an invited player is sent it. */
async function shown(w, { replayed = false } = {}) {
  const { db, nowMs, on } = w;
  Object.assign(flags, on);
  const plan = await readPlan(db, { uid: PLAYER, planId: ID });
  const row = followedRowOf({ plan, row: db.peek(SESSION).planRow, nowMs, todayEt: todayOf(nowMs), checkOf: rowCheckOf });
  const { panel } = await panelAnswerOf(db, { uid: PLAYER, planId: ID, nowMs });
  if (replayed && panel.pattern?.replay !== true) throw new Error('monitoringAnswers: no way into the replay is offered here');
  return { now: new Date(nowMs).toISOString(), row: sent({ rows: [row] }).rows[0], panel: sent({ panel }).panel, ...(replayed ? { replay: sent(await replayOf(w)) } : {}) };
}
/** One press, after any others: the answer to the last of `bodies`. */
async function pressed(w, ...bodies) {
  const { db, nowMs, on } = w;
  let answer = null;
  for (const { on: at = on, ...body } of bodies) {
    Object.assign(flags, at);
    answer = await panelActionOf(db, { uid: PLAYER, body: { action: 'panel', planId: ID, ...body }, nowMs });
  }
  return { now: new Date(nowMs).toISOString(), ...sent(answer) };
}

// ── every world ─────────────────────────────────────────────────────────────

const AFTER_FIVE = [437.2, 441.6, 439.1, 443.9, 441.3]; // to Wednesday 30 Dec
const MORNING_AFTER = '2026-12-31T15:00:00.000Z'; // Thursday 31 Dec, 10 AM in New York
const at30 = (over = {}) => worldOf({ prices: { after: AFTER_FIVE }, now: MORNING_AFTER, ...over });
/** The world after its first check, whose one update `over` changes. */
const afterFirst = (over = {}, more = {}) => { const updates = [updateOf({ ...FIRST, ...over })]; return at30({ updates, plan: checkedBy(updates), ...more }); };
const with30 = (after, over = {}) => afterFirst({}, { prices: { after }, ...over });

const TOUCHES = headline('Data centers ask utilities for new lines');
const AGAINST = headline('A utility puts two power line projects on hold');
const said = (code, a) => ({ text: LINES[code]({ night: '2026-12-31', symbol: 'PWR', ...a }), by: 'code', code });
// an item as the check hands it to its line: the source is the publication's host (planChecks/readings.js)
const item = ({ title, publication, publishedDate }) => ({ title, source: publication, publishedDate });

// five weeks in: ten checks, a strain that calmed, and the price a long way on
const FIVE_WEEKS = [437.2, 441.6, 439.1, 443.9, 441.3, 446.8, 450.2, 447.5, 452.9, 455.4, 451.1, 444.7, 436.9, 429.8, 424.6, 418.3, 421.7, 415.2, 419.9, 424.1, 428.8, 426.5, 431.7, 433.2];
const WEEKS = [
  updateOf({ night: '2027-01-25', nextCheckDate: '2027-02-02', line: quiet({ night: '2027-01-19', at: '2027-01-26' }), read: { ...READ, headlines: 9, priceNights: 4 } }),
  updateOf({ night: '2027-01-19', nextCheckDate: '2027-01-26', before: 'strained', line: said('back_to_holding', {}) }),
  updateOf({ night: '2027-01-13', before: 'strained', after: 'strained', result: 'quiet', line: quiet({ night: '2027-01-08', at: '2027-01-14' }) }),
  updateOf({ night: '2027-01-08', after: 'strained', result: 'strained', line: said('strained_item', { item: item(AGAINST), night: '2027-01-09' }), items: [AGAINST], wokenBy: ['unusual_move'], wokenMoves: [MOVE('2027-01-08', -0.0168)] }),
  updateOf({ night: '2027-01-07', result: 'read_through', line: said('read_through_item', { item: item(TOUCHES), night: '2027-01-08' }), items: [TOUCHES], nextCheckDate: '2027-01-14' }),
  updateOf({ ...FIRST }),
];
/** Fourteen checks in a row, each on the next market day, the newest first. */
const DAILY = ['2026-12-30', ...sessionsAfter('2026-12-30', 13)].map((night, i, all) => updateOf({
  night, nextCheckDate: sessionsAfter(night, 1)[0],
  ...(i === 0 ? { ...FIRST, after: 'strained', result: 'strained', line: said('strained_item', { item: item(AGAINST) }), items: [AGAINST] } : { before: 'strained', after: 'strained', line: quiet({ night: all[i - 1], at: night }) }),
})).reverse();
// a typed thought, what the company sells, a line a model wrote and a test, as long as the server keeps them (sharedResearch/session.js DIRECTION_MAX,
// form.js, planChecks/model.js LINE_MAX_CHARS), and one line longer still
const LONG = {
  words500: 'Every new data center needs more power than the old ones, and the lines that feed them were built for towns, not for rows of machines. Utilities say a new hookup now takes four years or more, so the companies that put up towers and string new lines should have more work than crews. I think the firms with the most trained line workers win most of it, because nobody can train a crew in a month, and the states that want the jobs will have to let utilities build first and argue later about who pays.',
  sells200: 'Utilities and the owners of data centers hire Quanta to plan, build and repair the power lines, towers and substations that carry electricity from the plants to the homes and stores that need it.',
  line240: 'A source states that two utilities put power line projects on hold while they ask the state for higher rates, and that a third moved its start to the summer, so some of the work Quanta expected this winter may come later than its plan says.',
  line300: 'A source states that two utilities put power line projects on hold while they ask the state for higher rates, and that a third moved its start to the summer, so some of the work Quanta expected this winter may come later. None of the three named Quanta or took back an order that it had already signed.',
  test200: 'Quanta\'s backlog of signed work shrinks in its next report, or two of its largest customers say they are putting off new power lines until the states they work in have agreed to raise their prices.',
};
const strainedOn = (over) => ({ result: 'strained', after: 'strained', line: said('strained_item', { item: item(AGAINST) }), items: [AGAINST], ...over });
const rowDoc = (night) => `setupScanRows/${night}_PWR_tf1`;
const WHY_ENDED = { text: LINES.wrong_if_price({ symbol: 'PWR', close: 396.4, day: '2026-12-30', side: 'under', level: 399.28, night: '2026-12-31' }), by: 'code', code: 'wrong_if_price' };
const PRICE_TEST = priceWrongIf({ level: 399.28, closeDate: '2026-12-21', close: 434, percent: 8 });

const WORLDS = {
  // ── before the first check ──
  // as on the day this merges: no job runs but the scan, and the research read 15 market days ahead
  before_off: () => worldOf({ now: '2026-12-23T15:00:00.000Z', on: OFF, reports: false }),
  before_off_later: () => worldOf({ prices: { after: AFTER_FIVE }, now: MORNING_AFTER, on: OFF, reports: false }),
  before_on: () => worldOf({ prices: { after: AFTER_FIVE.slice(0, 2) }, now: '2026-12-28T15:00:00.000Z' }),
  before_due: () => worldOf({ prices: { after: AFTER_FIVE.slice(0, 4) }, now: '2026-12-30T15:00:00.000Z' }),
  // ── after the first check, one for each result ──
  quiet: () => afterFirst(),
  read_through: () => afterFirst({ result: 'read_through', line: said('read_through_item', { item: item(TOUCHES) }), items: [TOUCHES] }),
  strained: () => afterFirst(strainedOn({ nextCheckDate: '2026-12-31' })),
  gap: () => afterFirst({ result: 'data_gap', after: 'not_checked', line: said('gap_news', {}), read: { ...READ, headlines: 0 }, nextCheckDate: '2026-12-31' }),
  ended_test: () => { const updates = [updateOf({ ...FIRST, result: 'wrong_if', after: 'broken', line: WHY_ENDED, planEnded: true, nextCheckDate: null })]; return at30({ prices: { after: [431, 422.5, 414.2, 405.8, 396.4] }, research: { wrongIf: PRICE_TEST }, updates, plan: endedByTest(updates, '2026-12-30') }); },
  ended_player: async () => { const w = afterFirst({ result: 'data_gap', after: 'not_checked', line: said('gap_news', {}), nextCheckDate: '2026-12-31' }); await pressed(w, { op: 'stop', rev: 2, updateId: 'upd-2026-12-30' }); return w; },
  // ── what a check can leave besides ──
  strained_calm: () => { const updates = [updateOf({ night: '2026-12-31', before: 'strained', after: 'strained', line: quiet({ night: '2026-12-30', at: '2027-01-01' }), nextCheckDate: '2027-01-04' }), updateOf({ ...FIRST, ...strainedOn({}) })]; return worldOf({ prices: { after: [...AFTER_FIVE, 440.2] }, now: '2027-01-02T15:00:00.000Z', updates, plan: checkedBy(updates) }); },
  early: () => afterFirst({ night: '2026-12-29', wokenBy: ['unusual_move'], wokenMoves: [MOVE('2026-12-29', -0.052)], line: said('quiet_moved_no_reading', { move: -0.052, fundMove: -0.004, marketMove: 0.002, day: '2026-12-29' }), items: [MOVE('2026-12-29', -0.052)], nextCheckDate: '2027-01-06' }, { prices: { after: [437.2, 441.6, 440.4, 417.5, 421.3] } }),
  silent: () => { const updates = [updateOf({ ...FIRST })]; return worldOf({ prices: { after: [...AFTER_FIVE, 440.2, 442.7] }, now: '2027-01-05T15:00:00.000Z', updates, plan: checkedBy(updates, { lastCheck: { night: '2027-01-04', checkId: 'chk-other', at: '2027-01-05T13:36:00.000Z', result: 'quiet' } }) }); },
  unreadable: () => { const updates = [updateOf({ ...FIRST })]; return at30({ updates, plan: checkedBy(updates, { lastCheck: { night: 'soon', checkId: null, at: null, result: 'made up' } }) }); },
  due: () => { const updates = [updateOf({ ...FIRST })]; return worldOf({ prices: { after: [...AFTER_FIVE, 440.2, 442.7, 441.1, 443.6] }, now: '2027-01-07T15:00:00.000Z', updates, plan: checkedBy(updates) }); },
  overdue: () => { const updates = [updateOf({ ...FIRST })]; return worldOf({ prices: { after: [...AFTER_FIVE, 440.2, 442.7, 441.1, 443.6, 442.9] }, now: '2027-01-08T15:00:00.000Z', updates, plan: checkedBy(updates) }); },
  no_reading: () => afterFirst({ read: null }),
  one_headline: () => afterFirst({ read: { headlines: 1, headlinesCut: false, priceNights: 1, reportCalendar: false } }),
  many_headlines: () => afterFirst({ read: { headlines: 50, headlinesCut: true, priceNights: 5, reportCalendar: true } }),
  line_240: () => afterFirst(strainedOn({ line: { text: LONG.line240, by: 'model', code: null } })),
  line_300: () => afterFirst(strainedOn({ line: { text: LONG.line300, by: 'model', code: null } })),
  price_test_stopped: () => afterFirst({ priceTest: { running: false, since: '2026-12-30', why: 'price_split_no_ratio' } }, { research: { wrongIf: PRICE_TEST } }),
  weeks: () => worldOf({ prices: { after: FIVE_WEEKS }, now: '2027-01-29T15:00:00.000Z', updates: WEEKS, plan: checkedBy(WEEKS) }),
  // ── the idea's parts ──
  parts_shown: () => afterFirst({}, { research: { idea: IDEAS.twoShown } }),
  parts_stale: () => afterFirst({}, { research: { idea: IDEAS.twoStale } }),
  parts_unconfirmed: () => afterFirst({}, { research: { idea: IDEAS.twoUnconfirmed } }),
  parts_second_open: () => afterFirst({}, { research: { idea: IDEAS.secondOpen } }),
  parts_both_open: () => afterFirst({}, { research: { idea: IDEAS.bothOpen } }),
  parts_one: () => afterFirst({}, { research: { idea: IDEAS.offered } }),
  parts_none: () => afterFirst({}, { research: { idea: IDEAS.ticker } }),
  before_one: () => worldOf({ prices: { after: AFTER_FIVE.slice(0, 2) }, now: '2026-12-28T15:00:00.000Z', on: OFF, reports: false, research: { idea: IDEAS.offered } }),
  words_area: () => afterFirst({}, { research: { idea: { ...IDEAS.area, candidates: [candidate({ sells: LONG.sells200 })] } } }),
  words_long: () => afterFirst({}, { research: { idea: thought({ input: typed(LONG.words500) }) } }),
  older: () => afterFirst({}, { research: { isOlder: true } }),
  // ── the plan's own test ──
  test_date: () => afterFirst({}, { research: { wrongIf: { ...dateWrongIf('2027-01-29'), text: 'No new contract for a power line is named by then.' } } }),
  test_date_passed: () => afterFirst({}, { research: { wrongIf: { ...dateWrongIf('2026-12-28'), text: 'No new contract for a power line is named by then.' } } }),
  test_long: () => afterFirst({}, { research: { wrongIf: { text: LONG.test200 } } }),
  no_report_known: () => afterFirst({}, { reports: false, docs: reportDates('PWR', [], '2026-12-30') }),
  no_report_date: () => afterFirst({}, { docs: reportDates('PWR', [], '2026-12-30') }),
  // ── the price ──
  price_split_since: () => with30(AFTER_FIVE, { prices: { after: AFTER_FIVE, splitOn: '2026-12-28' } }),
  price_split_not_known: () => with30(AFTER_FIVE, { prices: { after: AFTER_FIVE, answers: { '2026-12-28': null } } }),
  price_no_price: () => { const w = with30(AFTER_FIVE); const year = structuredClone(w.db.peek('dailyBars/PWR_2026')); delete year.bars[DAY0]; w.db.put('dailyBars/PWR_2026', year); return w; },
  // the newer parts and the prices cannot be read this time; the plan and its updates can
  not_read: () => { const w = afterFirst(); return { ...w, db: failing(w.db, (path) => /^(?:dailyBars|companyReportDates|researchWork|agents)\//.test(path)) }; },
  // ── the pattern ──
  no_family: () => afterFirst({}, { archetype: 'degen' }),
  no_archetype: () => afterFirst({}, { docs: { 'agents/agent-1': undefined }, plan: (p) => ({ ...checkedBy([updateOf({ ...FIRST })])(p), archetype: null }) }),
  scan_not_read: () => afterFirst({}, { docs: { [rowDoc('2026-12-30')]: undefined } }),
  // the Contrarian's own pattern, on Cisco: found on the night the plan came in, and two sessions later. No replay is built for it
  contrarian_found: () => diversifierOf({ world: 'R1', archetype: 'contrarian', later: [], now: '2026-12-22T15:00:00.000Z' }),
  contrarian: () => diversifierOf({ world: 'R1', archetype: 'contrarian', later: [[50.3, 50.6], [50.6, 50.9]], now: '2026-12-24T15:00:00.000Z' }),
  // ── the replay's cases ──
  replay_reached: () => with30([439.4, 446.1, 451.7, 456.2, 458.9]),
  replay_reached_and_back: () => with30([441.4, 449.1, 456.2, 449.3, 443.6]),
  replay_broken: () => with30([429.3, 421.8, 412.6, 405.9, 401.4]),
  replay_broken_and_back: () => with30([429.3, 416.1, 409.2, 419.7, 424.8]),
  replay_under: () => with30([438.4, 443.8, 434.1, 427.6, 422.2]),
  replay_same_close: () => with30([437.2, 441.6, 439.1, 443.9, 434]),
  replay_part: () => with30([439.1, 442.8, 441.2, 445.6, 447.3], { prices: { path: NO_DIP, after: [439.1, 442.8, 441.2, 445.6, 447.3] } }),
  replay_part_lost: () => with30([], { prices: { path: NO_DIP, after: [431.2, 422.4, 414.8, 407.1, 399.6] } }),
  replay_not_kept: () => with30(AFTER_FIVE, { docs: { [rowDoc(DAY0)]: undefined } }),
  replay_split_no_ratio: () => with30(AFTER_FIVE, { prices: { after: AFTER_FIVE, answers: { '2026-12-28': indicatedFor('PWR') } } }),
  replay_other_rules: () => { const w = with30(AFTER_FIVE); const row = structuredClone(w.db.peek(rowDoc(DAY0))); row.scan.version = 'setup-scan/0'; w.db.put(rowDoc(DAY0), row); return w; },
  replay_too_long_ago: () => { const w = with30(AFTER_FIVE); const path = 'dailyRiskFacts/2026-12-30_PWR'; const doc = structuredClone(w.db.peek(path)); doc.facts.unusualMove.window.sessions = 3; w.db.put(path, doc); return w; },
  // followed an hour after the close, and opened that evening: the scan's latest finished night is the day before
  replay_not_finished: () => worldOf({ prices: { dayBefore: true }, now: '2026-12-23T01:00:00.000Z' }),
  // the Diversifier's own pattern, on Cisco
  diversifier: () => diversifierOf({ later: [[97.4, 98.9], [98.7, 99.6], [99.5, 100.8]], now: '2026-12-26T15:00:00.000Z' }),
  diversifier_broken: () => diversifierOf({ later: [[96.8, 94.7], [94.5, 92.6], [92.4, 90.9]], now: '2026-12-26T15:00:00.000Z' }),
  // no row of the momentum scan beside the Diversifier's: two of tonight's numbers are not known
  diversifier_some_unknown: () => diversifierOf({ later: [[97.4, 98.9], [98.7, 99.6], [99.5, 100.8]], now: '2026-12-26T15:00:00.000Z', docs: { 'setupScanRows/2026-12-24_CSCO_tf1': undefined } }),
  // a whole pattern with a stop and no target
  diversifier_no_target: () => diversifierOf({ world: 'D2', later: [[97.4, 98.9], [98.7, 99.6], [99.5, 100.8]], now: '2026-12-26T15:00:00.000Z' }),
  // ── the calendar ──
  // a time of day on two reports, and a competitor that reports on the plan's own day
  reports_timed: () => afterFirst({}, { docs: { ...timedDates('PWR', [['2027-02-19', 'BeforeMarket']]), ...timedDates('ETN', [['2027-01-29', 'AfterMarket']]), ...timedDates('MTZ', [['2027-02-19', null]]) } }),
  // two companies whose next report has no day yet, and one abroad
  reports_missing: () => afterFirst({}, { research: { peers: [...PEERS, ABROAD] }, docs: reportDates('ETN', [], '2026-12-30') }),
  // five weeks in, one company's dates were never kept by the nightly job: the research read them a few weeks ahead, and that is behind now
  reports_unread: () => worldOf({ prices: { after: FIVE_WEEKS }, now: '2027-01-29T15:00:00.000Z', updates: WEEKS, plan: checkedBy(WEEKS), docs: { 'companyReportDates/MTZ': undefined } }),
  // ── the sources ──
  sources_one: () => afterFirst({}, { research: { pages: PAGES.slice(0, 1) } }),
  sources_undated: () => afterFirst({}, { research: { pages: PAGES.map(([site, day, fact], i) => [site, i % 2 === 0 ? null : day, fact]) } }),
  sources_none: () => afterFirst({}, { research: { pages: [] } }),
  // ── the notes ──
  // everything a player can answer to one update, on one day
  notes_answers: async () => { const w = afterFirst(); await pressed(w, { op: 'keep', updateId: 'upd-2026-12-30' }, { op: 'mark', updateId: 'upd-2026-12-30', mark: 'not_useful' }, { op: 'again', updateId: 'upd-2026-12-30', requestId: 'press-1' }); return w; },
  notes_unread: () => { const w = afterFirst(); return { ...w, db: failing(w.db, (path) => /^ideaEvents\//.test(path)) }; },
  // a strained plan is checked every market day: more updates than the ones whose answers are read
  notes_older: () => worldOf({ prices: { after: FIVE_WEEKS.slice(0, 19) }, now: '2027-01-21T15:00:00.000Z', updates: DAILY, plan: checkedBy(DAILY) }),
};

/** The worlds whose replay is kept: each is there for a case of it. */
const REPLAYED = ['before_on', 'quiet', 'weeks', 'price_split_since', 'price_split_not_known', ...Object.keys(WORLDS).filter((n) => /^(?:replay_|diversifier)/.test(n))];

const UPDATE = 'upd-2026-12-30';
const REQUEST = `ideaCheckRequests/${ID}`;
const ANSWERS = {
  kept: () => pressed(afterFirst(), { op: 'keep', updateId: UPDATE }),
  // checks are off now: the panel after the press names no next check
  kept_no_next: () => pressed(afterFirst({}, { on: OFF }), { op: 'keep', updateId: UPDATE }),
  asked: () => pressed(afterFirst(), { op: 'again', updateId: UPDATE, requestId: 'press-1' }),
  asked_before_any_check: () => pressed(worldOf({ prices: { after: AFTER_FIVE.slice(0, 2) }, now: '2026-12-28T15:00:00.000Z' }), { op: 'again', requestId: 'press-1' }),
  asked_already: () => pressed(afterFirst(), { op: 'again', updateId: UPDATE, requestId: 'press-1' }, { op: 'again', updateId: UPDATE, requestId: 'press-2' }),
  asked_too_soon: () => {
    const w = afterFirst();
    w.db.put(REQUEST, {
      schema: 'fantasytrades.checkRequest/1', planId: ID, userId: PLAYER, open: null, updatedAt: '2026-12-29T13:00:00.000Z',
      recent: [{ requestId: 'press-0', at: '2026-12-28T15:00:00.000Z', session: '2026-12-28', outcome: 'woken', wakeId: 'wake-0', night: '2026-12-28', ruleVersion: 'plan-wake/2' }],
    });
    return pressed(w, { op: 'again', updateId: UPDATE, requestId: 'press-1' });
  },
  asked_off: () => pressed(afterFirst(), { op: 'again', updateId: UPDATE, requestId: 'press-1', on: { ...ON, wakes: false } }),
  marked: () => pressed(afterFirst(), { op: 'mark', updateId: UPDATE, mark: 'useful' }),
  marked_not_useful: () => pressed(afterFirst(), { op: 'mark', updateId: UPDATE, mark: 'not_useful' }),
  stopped: () => pressed(afterFirst(), { op: 'stop', rev: 2, updateId: UPDATE }),
};

/** A replay that cannot be shown: the answer for each code a followed plan can meet. */
const REFUSED = {
  off: () => replayOf({ ...afterFirst(), on: { ...ON, picture: false } }),
  not_found: () => replayOf({ ...afterFirst({}, { docs: { [PLAN]: undefined } }) }),
  plan_not_followed: async () => replayOf(await WORLDS.ended_player()),
  archetype_has_no_family: () => replayOf(afterFirst({}, { archetype: 'degen' })),
  no_replay_for_this_family: () => replayOf(WORLDS.contrarian()),
  not_computed_yet: () => replayOf(afterFirst({}, { docs: { [rowDoc('2026-12-30')]: undefined } })),
};

const made = { worlds: {}, answers: {}, refusals: {} };
const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
for (const [name, make] of Object.entries(WORLDS)) made.worlds[name] = await shown(await make(), { replayed: REPLAYED.includes(name) });
const SAID = warned.mock.calls.map(([what]) => what);
warned.mockRestore();
for (const [name, make] of Object.entries(ANSWERS)) made.answers[name] = await make();
for (const [code, make] of Object.entries(REFUSED)) made.refusals[code] = sent(await make());
/** One example a line, so a change shows which ones it moved. */
const lines = (examples) => Object.entries(examples).map(([name, example]) => `${JSON.stringify(name)}: ${JSON.stringify(example)}`).join(',\n');
const written = `{\n${Object.entries(made).map(([part, examples]) => `${JSON.stringify(part)}: {\n${lines(examples)}\n}`).join(',\n')}\n}\n`;
if (process.env.WRITE_MONITORING_ANSWERS === '1') writeFileSync(FILE, written);

describe('the monitoring screens\' examples', () => {
  const kept = JSON.parse(readFileSync(FILE, 'utf8'));
  it('are the ones named here, and no other', () => {
    expect(Object.fromEntries(Object.entries(kept).map(([part, examples]) => [part, Object.keys(examples)]))).toEqual({ worlds: Object.keys(WORLDS), answers: Object.keys(ANSWERS), refusals: Object.keys(REFUSED) });
  });
  it.each(Object.keys(WORLDS))('%s: the file holds what the server\'s own functions answer', (name) => {
    expect(kept.worlds[name]).toEqual(made.worlds[name]);
  });
  it.each(Object.keys(ANSWERS))('the press %s: the same', (name) => {
    expect(kept.answers[name]).toEqual(made.answers[name]);
  });
  it.each(Object.keys(REFUSED))('a replay refused, %s: the same, under its own code', (code) => {
    expect(made.refusals[code]).toEqual({ patternReplay: null, code });
    expect(kept.refusals[code]).toEqual(made.refusals[code]);
  });
});

describe('what the client holds of its own is the server\'s', () => {
  it('its closed lists are these, no more and no less', () => {
    const service = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'src', 'services', 'directionPlansService.js'), 'utf8');
    const listOf = (name) => JSON.parse(service.match(new RegExp(`^const ${name} = (\\[[^\\]]*\\]);`, 'm'))[1].replaceAll('\'', '"'));
    expect([listOf('CHECK_CODES'), listOf('PANEL_OPS'), listOf('REQUEST_STATES')]).toEqual([[...CHECK_STATES], [...PANEL_OPS], [...REQUEST_STATES]]);
  });
  it('the server\'s own five lines are approved, like every line of the screens: the founder\'s yes of December 28, 2026', () => {
    expect(LINES_STATUS).toBe('approved');
  });
  it('how far a level is from a close is by its rule, for every price: one decimal, two when one would read 0.0, none at the close itself', () => {
    let two = 0;
    for (let close = 3.07; close < 900; close = Math.round(close * 1.193 * 100) / 100) {
      for (const shift of [0, 0.01, 0.02, 0.05, 0.11, 0.5, 1.234, 3.65, 17.13, close / 3]) for (const level of [close + shift, close - shift]) {
        const own = sizeText(Math.abs(level - close), close);
        expect(awayOf(level, close), `${level} from ${close}`).toBe(own === null ? null : `${own}%`);
        if (/^0\.0\d/.test(own ?? '')) two += 1;
      }
    }
    expect(two).toBeGreaterThan(20);
  });
});

describe('what the examples stand for is what they are', () => {
  const of = (name) => made.worlds[name];
  it('the row and the panel of one world say the same of its last check', () => {
    for (const [name, { row, panel }] of Object.entries(made.worlds)) expect(row.check, name).toEqual(panel.check);
  });
  it('the state of the last check, and the line at the head', () => {
    expect(Object.fromEntries(Object.entries(made.worlds).slice(0, 18).map(([name, { panel }]) => [name, [panel.check.code, panel.head.code]]))).toEqual({
      before_off: ['not_checked', 'not_checked'], before_off_later: ['not_checked', 'not_checked'], before_on: ['not_checked', 'not_checked'], before_due: ['not_checked', 'not_checked'],
      quiet: ['quiet', 'quiet_open'], read_through: ['read_through', 'read_through_open'], strained: ['strained', 'strained_open'], gap: ['gap', 'data_gap_open'],
      ended_test: ['ended', 'wrong_if'], ended_player: ['ended', 'ended'], strained_calm: ['strained', 'quiet_open'], early: ['quiet', 'quiet_open'], silent: ['quiet', 'silent'],
      unreadable: [null, 'unreadable'], due: ['quiet', 'quiet_open'], overdue: ['quiet', 'quiet_open'], no_reading: ['quiet', 'quiet_open'], one_headline: ['quiet', 'quiet_open'],
    });
  });
  it('the long ones are as long as the server keeps', () => {
    expect([LONG.line240.length, LONG.line300.length > 296 && LONG.line300.length <= 304, LONG.test200.length > 190 && LONG.test200.length <= 200]).toEqual([240, true, true]);
    expect([of('line_240').panel.update.line.text, of('line_300').panel.update.line.text, of('test_long').row.test.line]).toEqual([LONG.line240, LONG.line300, LONG.test200]);
    expect([LONG.words500.length > 490 && LONG.words500.length <= DIRECTION_MAX, of('words_long').row.direction]).toEqual([true, LONG.words500]);
    expect([LONG.sells200.length > 190 && LONG.sells200.length <= 200, of('words_area').row.sells, of('words_area').panel.parts.link.sells]).toEqual([true, LONG.sells200, LONG.sells200]);
  });
  it('where each plan came from, which the sentence it opens with is made by', () => {
    expect(Object.fromEntries(['quiet', 'words_long', 'parts_one', 'before_one', 'words_area', 'diversifier', 'parts_second_open', 'parts_none', 'older'].map((n) => { const { cameFrom, sells } = of(n).row; return [n, [cameFrom.kind, cameFrom.offerId, sells]]; }))).toEqual({
      quiet: ['thought', null, SELLS], words_long: ['thought', null, SELLS], parts_one: ['offered', 'electric-grid-equipment', SELLS], before_one: ['offered', 'electric-grid-equipment', SELLS],
      words_area: ['area', null, LONG.sells200], diversifier: ['area', null, 'Data centers buy its switches.'], parts_second_open: ['company', null, null], parts_none: ['company', null, null],
      older: ['area', null, null],
    });
    // the older row has no line on what the company sells, though the research it was made from still does, and the panel sends that one
    expect([of('older').panel.parts, of('older').row.idea]).toEqual([of('quiet').panel.parts, SELLS]);
    expect(of('older').panel.parts.link.sells).toBe(SELLS);
  });
  it('the next check: a day ahead, the day itself, a day gone by, and none while checks are off', () => {
    expect(['before_off', 'before_on', 'before_due', 'quiet', 'due', 'overdue'].map((n) => of(n).panel.check.next)).toEqual([
      null, { day: '2026-12-30', words: 'Dec 30', due: false }, { day: '2026-12-30', words: 'Dec 30', due: true }, { day: '2027-01-07', words: 'Jan 7', due: false },
      { day: '2027-01-07', words: 'Jan 7', due: true }, { day: null, words: null, due: true },
    ]);
  });
  it('the idea\'s parts', () => {
    const parts = (name) => { const { premise, link } = of(name).panel.parts; return [premise?.state ?? null, link?.state ?? null]; };
    expect(Object.fromEntries(['quiet', 'parts_shown', 'parts_stale', 'parts_unconfirmed', 'parts_second_open', 'parts_both_open', 'parts_one', 'parts_none'].map((n) => [n, parts(n)]))).toEqual({
      quiet: ['not_shown', 'supported'], parts_shown: ['shown', 'supported'], parts_stale: ['stale', 'supported'], parts_unconfirmed: ['unconfirmed', 'supported'],
      parts_second_open: ['shown', 'not_supported'], parts_both_open: ['not_shown', 'not_supported'], parts_one: [null, 'supported'], parts_none: [null, null],
    });
    // no line of its own is stored for a company taken from the list beside
    expect([of('parts_second_open').panel.parts.link, of('parts_second_open').row.direction]).toEqual([{ state: 'not_supported', open: true, sells: null, ifRight: null }, OWN_WORDS]);
  });
  it('the price since following: shown, and each reason it is not', () => {
    expect(['before_off', 'quiet', 'price_split_since', 'price_split_not_known', 'price_no_price', 'ended_test'].map((n) => { const { price } = of(n).panel; return price === null ? null : price.why ?? [price.from, price.through, price.stock.text]; })).toEqual([
      'starts_later', [DAY0, '2026-12-30', '+1.7'], 'split_since', 'split_not_known', 'no_price', null,
    ]);
  });
  it('two worlds are of a store that fails, and they alone: the parts that could not be read say so, and nothing else in the file was a failed read', () => {
    const { price, scan, calendar, sources, pattern, head, update } = of('not_read').panel;
    expect([price, scan, calendar, sources, pattern, head.code, update.result]).toEqual([{ state: 'withheld', why: 'not_read' }, { state: 'not_read' }, null, null, null, 'quiet_open', 'quiet']);
    expect(of('notes_unread').panel.notes.weeks.map((week) => week.did)).toEqual([null, null]);
    expect(SAID).toHaveLength(5);
    for (const [name, { panel }] of Object.entries(made.worlds)) {
      if (name !== 'not_read') expect([panel.price?.why === 'not_read', panel.scan?.state === 'not_read', panel.calendar === null, panel.sources === null, panel.pattern === null], name).toEqual([false, false, false, false, false]);
      if (name !== 'notes_unread') expect([panel.notes === null, panel.notes.weeks.some((week) => week.did === null)], name).toEqual([false, false]);
    }
  });
  it('the calendar\'s own cases: a time of day, a company that competes and has a date, and each reason a report has no day', () => {
    const reports = (name) => of(name).panel.calendar.days.filter((d) => d.code === 'report').map((d) => [d.day, d.symbol, d.relation, d.timing]);
    expect(reports('reports_timed')).toEqual([['2027-01-29', 'ETN', 'supplier', 'after'], ['2027-02-09', 'DUK', 'customer', null], ['2027-02-19', 'PWR', null, 'before'], ['2027-02-19', 'MTZ', 'competitor', null]]);
    const missing = (name) => [of(name).panel.calendar.reports.by, of(name).panel.calendar.noDate.map((d) => [d.symbol, d.why])];
    expect([missing('quiet'), missing('reports_missing'), missing('reports_unread')]).toEqual([
      ['nightly', [['MTZ', 'none']]], ['nightly', [['ETN', 'none'], ['MTZ', 'none'], ['PRY.MI', 'not_covered']]], ['both', [['MTZ', 'not_read']]],
    ]);
  });
  it('the sources\' cases: four, two without a day, one, and none that counts', () => {
    expect(['quiet', 'sources_undated', 'sources_one', 'sources_none'].map((name) => of(name).panel.sources.map((s) => s.day))).toEqual([['2026-12-09', '2026-11-30', '2026-12-14', '2026-12-18'], ['2026-12-09', null, null, '2026-12-18'], ['2026-12-14'], []]);
  });
  it('the notes\' cases: every answer of one day, and more updates than the ones whose answers are read', () => {
    expect(of('notes_answers').panel.notes.weeks.at(-1).did.map((one) => one.code)).toEqual(['not_useful', 'keep', 'check_again']);
    expect(['quiet', 'notes_older'].map((name) => [of(name).panel.notes.older, of(name).panel.notes.weeks.length])).toEqual([[false, 2], [true, 5]]);
  });
  it('the replay\'s first night: drawn, and each reason it is not', () => {
    const why = (name) => { const { patternReplay: r } = of(name).replay; return r.then.why ?? r.then.picture.pattern; };
    expect(Object.fromEntries(REPLAYED.map((n) => [n, why(n)]))).toEqual({
      before_on: 'pullback_resume', quiet: 'pullback_resume', weeks: 'pullback_resume', price_split_since: 'split_since', price_split_not_known: 'split_not_known',
      replay_reached: 'pullback_resume', replay_reached_and_back: 'pullback_resume', replay_broken: 'pullback_resume', replay_broken_and_back: 'pullback_resume', replay_under: 'pullback_resume', replay_same_close: 'pullback_resume',
      replay_part: 'pullback_resume', replay_part_lost: 'pullback_resume', replay_not_kept: 'row_not_kept', replay_split_no_ratio: 'split_since', replay_other_rules: 'row_of_other_rules', replay_too_long_ago: 'too_long_ago', replay_not_finished: 'night_not_finished',
      diversifier: 'first_close_above_average', diversifier_broken: 'first_close_above_average', diversifier_some_unknown: 'first_close_above_average', diversifier_no_target: 'first_close_above_average',
    });
  });
  it('a whole pattern has a stop, and a target where one is above the close; a part of one has neither, and its first step that does not hold is the dip', () => {
    const of1 = (name) => { const { through, steps, levels } = of(name).replay.patternReplay.then.picture; return [steps.length, through, steps.find((s) => s.holds === false)?.heading ?? null, levels.stop.text, levels.target.text]; };
    expect(['quiet', 'replay_part', 'diversifier', 'diversifier_no_target'].map(of1)).toEqual([
      [6, 6, null, '$416.96', '$450.84'], [6, 3, 'It dipped to its 20-day average', null, null], [5, 5, null, '$91.65', '$104.00'], [5, 5, null, '$91.65', null],
    ]);
    expect(['quiet', 'replay_part', 'replay_reached', 'replay_under'].map((n) => of(n).panel.pattern.now?.step?.heading ?? null)).toEqual(['It dipped to its 20-day average', 'It dipped to its 20-day average', 'On active volume', null]);
  });
  it('the plan\'s levels against tonight\'s close, by the server\'s own lists', () => {
    const lists = (name) => { const { hurdles, below, passed } = of(name).replay.patternReplay; return [hurdles, below, passed].map((l) => l.map((h) => h.code).join(' ')); };
    expect(Object.fromEntries(['quiet', 'replay_reached', 'replay_reached_and_back', 'replay_broken', 'replay_broken_and_back', 'replay_under', 'weeks', 'diversifier', 'diversifier_broken', 'diversifier_no_target'].map((n) => [n, lists(n)]))).toEqual({
      quiet: ['high20 target', 'sma20 stop sma50', ''],
      replay_reached: ['', 'sma20 stop sma50', 'high20 target'], replay_reached_and_back: ['target high20', 'sma20 stop sma50', ''],
      replay_broken: ['sma50 sma20 high20 target', '', 'stop'], replay_broken_and_back: ['sma20 high20 target', 'stop sma50', ''],
      replay_under: ['sma20 high20 target', 'stop sma50', ''], weeks: ['sma20 target high20', 'sma50 stop', ''],
      diversifier: ['high20 target', 'sma50 sma20 stop', ''], diversifier_broken: ['sma20 sma50 high20 target', '', 'stop'], diversifier_no_target: ['', 'sma50 sma20 stop', 'high20'],
    });
  });
  it('an update written here has the fields of one the real job stored, and no other', async () => {
    Object.assign(flags, OFF);
    const db = checkDbOf();
    await runAt(db);
    const [real] = Object.values(db.all('ideaUpdates'));
    expect(Object.keys(updateOf()).sort()).toEqual(Object.keys(real).sort());
    expect(Object.keys(updateOf().read).sort()).toEqual(Object.keys(real.read).sort());
    expect([typeof real.line.text, Object.keys(real.line).sort(), Object.keys(real.health).sort()]).toEqual(['string', Object.keys(updateOf().line).sort(), Object.keys(updateOf().health).sort()]);
  });
});
