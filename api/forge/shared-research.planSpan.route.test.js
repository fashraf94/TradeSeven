// api/forge/shared-research.planSpan.route.test.js
//
// HOW LONG TO FOLLOW A PLAN, THROUGH THE ROUTE (the build page of 30 Dec 2026, section 3 point 1, and the go of that evening).
//   The page: "One more read only when needed: when a form finishes complete, its test holds no day, and the dates it already
//    read hold no report of the chosen company after that day: ask once for that company's report dates, from that day to 98
//    days ahead. A report on the very day is not the one to count to. [...] the chosen company alone, never a related
//    company's. It runs beside readRiskNight, before the save. A failed read, or none found, never fails the step and never
//    holds it longer than its own limit."
//   The page: "The two reads the form makes today stay letter for letter (companies, 31 days, the next check)."
//   The go, ruling 1: ""The dates it already read": the whole 31 days. Take only rows of the chosen company's own symbol, from
//    the answers the step holds in its hands. A read that failed, or that did not ask for that symbol, counts as holding none,
//    and the longer read is then asked. The form's own two reads and what the form keeps do not change by a letter."
//   The go, ruling 2: "`none_listed` when the longer read answered and listed none. `read_failed` when it failed."
//   The go, section 4: "a report of the chosen company on day 20 of the 31 is used and no second request is made; the same day
//    for a related company alone is not used, and the longer read is asked."
//
// The real route and the real form, row and store; the model, the search and the market are fakes that count what they are
// asked. The clock stands at Wednesday 23 Dec 2026, 10:00 AM Eastern. The pure table of plans is in
// api/_utils/directionPlans/row.span.test.js. Every figure and report day here is made up.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';

const state = vi.hoisted(() => ({
  db: null, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], earningsAnswer: null, closeAnswer: null, mapEmpty: true, nights: [], beside: null,
}));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'on',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  SHARED_RESEARCH_FORM_MODE: 'allowlist',
}));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: () => true }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => ({ uid: 'u1' }) }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    runTurn: async (args) => {
      state.turns.push(args);
      const next = state.turnQueue.shift();
      if (!next) throw new Error('test: no model answer queued');
      return typeof next === 'function' ? next(args) : next;
    },
  };
});
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    retrieve: async (args) => {
      state.retrievals.push(args);
      return state.retrievalQueue.shift() ?? { items: [], costDollars: 0, elapsedMs: 5, readAt: new Date().toISOString() };
    },
  };
});
// The market, counted: every request for report days is kept with what it asked. `beside`: a row's own gates, to hold that the
// longer read and the stored night's read are under way at the same time.
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({
  readLastClose: async () => state.closeAnswer ?? { ok: true, close: 400, date: '2026-12-22' },
  readEarningsDates: async (args) => {
    state.earnings.push(args);
    if (state.beside && args.symbols.length === 1) { state.beside.longerStarted(); await state.beside.untilNightStarted; }
    return typeof state.earningsAnswer === 'function' ? state.earningsAnswer(args) : state.earningsAnswer ?? { ok: true, dates: {} };
  },
}));
vi.mock('../_utils/directionPlans/source.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    readRiskNight: async (...args) => {
      state.nights.push({ args, earningsBefore: state.earnings.length });
      if (state.beside) { state.beside.nightStarted(); await state.beside.untilLongerStarted; }
      return real.readRiskNight(...args);
    },
  };
});
// the map holds nothing unless a row says so: its company is then Microsoft, read in a request of its own
vi.mock('../_utils/sharedResearch/peerMap.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    peerMapPeersOf: (...args) => (state.mapEmpty ? { peers: [], offList: [] } : real.peerMapPeersOf(...args)),
    peerMapSymbolsOf: (...args) => (state.mapEmpty ? [] : real.peerMapSymbolsOf(...args)),
  };
});

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { sessionAfter } = await import('../_utils/sharedResearch/formSchedule.js');
const { chooseRowOf, SPAN_REPORT_READ_DAYS } = await import('../_utils/directionPlans/row.js');
const { FORM_EARNINGS_LOOKAHEAD_SESSIONS } = await import('../../src/constants/sharedResearch.js');

const NOW = '2026-12-23T15:00:00.000Z'; // 10:00 AM Eastern, Wed Dec 23
const NOW_MS = Date.parse(NOW);
const TODAY = '2026-12-23';
/** The calendar day `n` days after today, worked out here and not by the code under test. */
const after = (n) => new Date(Date.parse(`${TODAY}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const [DAY_20, DAY_28, DAY_31, DAY_57, DAY_98] = [after(20), after(28), after(31), after(57), after(98)];
const AGENT = { ownerId: 'u1', name: 'Atlas', archetype: 'contrarian', loadouts: { baggerbomb: { archetype: 'momentum_chaser', book: null } } };

let env;
const res = () => { const r = { statusCode: null, body: null }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = () => r; return r; };
const post = async (body) => { resetUidRateLimits(); const r = res(); await handler({ method: 'POST', headers: {}, query: {}, body }, r); return r; };
const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const cutOff = { ok: false, reason: 'output_cut_off', usage: { input: 8000, output: 2000 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.04, stopReason: 'max_tokens' };
const uuid = (n) => `9a8b7c6d-5e4f-4a3b-8c2d-${String(n).padStart(12, '0')}`;
const ITEMS = [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));
const searched = () => state.retrievalQueue.push({ items: ITEMS, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() });

const PRICE = { text: "Constellation Energy's shares fall more than 15% from today's close", check: 'price', direction: 'falls', percent: 15, date: null, figure: null, refs: ['t1'] };
const DATED = { text: 'Constellation Energy has not reported higher earnings by January 12, 2027', check: 'date', direction: null, percent: null, date: '2027-01-12', figure: null, refs: ['t1'] };
/** A Constellation Energy fill: the fact, the test, and the agent's two related companies, Eaton and GE Vernova. */
const fill = (wrongIf = PRICE) => turnOk({
  findings: [
    { tempId: 't1', kind: 'earnings_fact', fact: 'Constellation Energy reported third-quarter earnings up 12 percent.', symbol: 'CEG', company: 'Constellation Energy', item: 1, date: null },
    { tempId: 't2', kind: 'relationship', fact: 'Eaton supplies grid equipment to Constellation Energy.', symbol: 'ETN', company: 'Eaton', item: 2, date: null },
    { tempId: 't3', kind: 'relationship', fact: 'GE Vernova supplies turbines to Constellation Energy.', symbol: 'GEV', company: 'GE Vernova', item: 3, date: null },
  ],
  question: "Will Constellation Energy's earnings keep rising next year?",
  fact: 't1',
  wrongIf,
  peers: [
    { name: 'Eaton', symbol: 'ETN', relation: 'supplier', why: 'Eaton supplies grid equipment that Constellation Energy buys.', ref: 't2' },
    { name: 'GE Vernova', symbol: 'GEV', relation: 'supplier', why: 'GE Vernova supplies turbines that Constellation Energy buys.', ref: 't3' },
  ],
  whatToCheck: "Whether Constellation Energy's earnings keep rising.",
  plain: 'Constellation Energy reported higher earnings.',
});

const listed = (dates) => ({ ok: true, dates });
const FAILED = { ok: false, reason: 'http_500' };
/** Is this request the longer one: one company, 98 days ahead. */
const isLonger = (args) => args.to === DAY_98;
/** The market's answers by request: `first` to the form's own reads (31 days), `longer` to the longer one. Either may be a function of the request. */
const market = ({ first = listed({}), longer = listed({}) } = {}) => (args) => {
  const answer = isLonger(args) ? longer : first;
  return typeof answer === 'function' ? answer(args) : answer;
};

/** One form of Constellation Energy, opened and taken through its one step. What was asked, what was stored, and what a player reads. */
async function finish({ turn = fill(), answers = market(), requestId = 'req-1' } = {}) {
  state.earningsAnswer = answers;
  const open = await post({ action: 'form', op: 'open', requestId, text: 'CEG' });
  expect(open.statusCode, JSON.stringify(open.body)).toBe(200);
  const sessionId = open.body.session.sessionId;
  searched();
  state.turnQueue.push(turn);
  const r = await post({ action: 'form', op: 'step', sessionId, stepId: uuid(1) });
  const stored = env.doc(`sharedResearchSessions/${sessionId}`);
  const row = stored.planRow ?? null;
  return {
    r, sessionId, stored, row,
    reads: state.earnings.map((e) => [e.symbols, e.from, e.to]),
    said: row ? chooseRowOf({ sessionId, row, nowMs: NOW_MS, todayEt: TODAY }).span : null,
  };
}
const OWN_READ = [['CEG', 'ETN', 'GEV'], TODAY, DAY_31];
const LONGER_READ = [['CEG'], TODAY, DAY_98];
const THREE_MONTHS = { end: '2027-03-23', from: 'three_months', days: 90, group: 'medium' };
const SAID_THREE_MONTHS = { group: 'medium', words: 'Follow until its next report, or Mar 23 at the latest.', why: 'Companies usually report every three months.' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW_MS);
  env = makeSrFirestore({ 'agents/agent-1': AGENT });
  Object.assign(state, { db: env.db, turns: [], turnQueue: [], retrievals: [], retrievalQueue: [], earnings: [], earningsAnswer: null, closeAnswer: null, mapEmpty: true, nights: [], beside: null });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the days of these rows', () => {
  it('worked out here: day 20, 28, 31, 57 and 98; the form keeps a report to its 15th market day, Jan 15', () => {
    expect([DAY_20, DAY_28, DAY_31, DAY_57, DAY_98]).toEqual(['2027-01-12', '2027-01-20', '2027-01-23', '2027-02-18', '2027-03-31']);
    expect([sessionAfter(TODAY, FORM_EARNINGS_LOOKAHEAD_SESSIONS), SPAN_REPORT_READ_DAYS]).toEqual(['2027-01-15', 98]);
  });
});

describe('the dates the step already read: the whole 31 days, the chosen company\'s own rows alone (the go, ruling 1)', () => {
  it('the chosen company reports on day 20 of the 31: that day is used, and no second request is made', async () => {
    const { r, reads, row, said } = await finish({ answers: market({ first: listed({ CEG: [DAY_20] }) }) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ]);
    expect(row.span).toEqual({ end: DAY_20, from: 'next_report', days: 20, group: 'medium' });
    expect(row.risk.report).toEqual({ inSpan: true, why: null });
    expect(said).toEqual({ group: 'medium', words: 'Follow until its next report, expected Jan 12.', why: 'That is when new numbers come out.' });
  });
  it('the chosen company reports on day 28 of the 31, past the 15 market days the form keeps: used from the answer the step holds, and no second request', async () => {
    const { r, reads, row, said } = await finish({ answers: market({ first: listed({ CEG: [DAY_28] }) }) });
    // the form itself keeps no report of the company: the day is past its 15th market day
    expect(r.body.form.fields.nextCheck.earningsWithin15.filter((e) => e.symbol === 'CEG')).toEqual([]);
    expect(reads).toEqual([OWN_READ]);
    expect(row.span).toEqual({ end: DAY_28, from: 'next_report', days: 28, group: 'medium' });
    expect(said.words).toBe('Follow until its next report, expected Jan 20.');
    // the line under the test is as before this build: it reads only what the form keeps, so it names the next check
    expect(row.answerBy).toEqual({ kind: 'check', date: r.body.form.fields.nextCheck.date });
  });
  it('the same day for a related company alone is not used, and the longer read is asked: the chosen company alone, from today to 98 days ahead', async () => {
    const { r, reads, row, said } = await finish({ answers: market({ first: listed({ ETN: [DAY_20] }) }) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    // the related company's report is where it was before this build: in the form's own dates, for the next check
    expect(r.body.form.fields.nextCheck.earningsWithin15).toEqual([{ symbol: 'ETN', date: DAY_20 }]);
    // the longer read listed none of the company's own: three months, and the code says the read answered
    expect([row.span, row.risk.report, said]).toEqual([THREE_MONTHS, { inSpan: null, why: 'none_listed' }, SAID_THREE_MONTHS]);
  });
  it('a related company\'s report is never the company\'s own, in the longer read\'s answer either', async () => {
    const { reads, row } = await finish({ answers: market({ first: listed({ ETN: [DAY_20], GEV: [after(9)] }), longer: listed({ ETN: [DAY_57], GEV: [after(40)] }) }) });
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect([row.span, row.risk.report]).toEqual([THREE_MONTHS, { inSpan: null, why: 'none_listed' }]);
  });
  it('the map\'s company alone reports on day 20: its read asked for other companies, so it holds none of the chosen company\'s, and the longer read is asked', async () => {
    state.mapEmpty = false;
    const { reads, row } = await finish({ answers: market({ first: (args) => listed(args.symbols.includes('MSFT') ? { MSFT: [DAY_20], CEG: [DAY_20] } : {}) }) });
    // the map's read named Microsoft alone: a row under the chosen company's name in its answer is no answer to a question that was not asked
    expect(reads).toEqual([OWN_READ, [['MSFT'], TODAY, DAY_31], LONGER_READ]);
    expect(row.span).toEqual(THREE_MONTHS);
  });
  it('the form\'s own read failed: it holds none, the longer read is asked, and its report is the end', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { r, reads, row, said } = await finish({ answers: market({ first: FAILED, longer: listed({ CEG: [DAY_57] }) }) });
    expect([r.statusCode, r.body.form.state, r.body.form.fields.nextCheck.earningsRead]).toEqual([200, 'complete', 'failed']);
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect(row.span).toEqual({ end: DAY_57, from: 'next_report', days: 57, group: 'medium' });
    expect(said.words).toBe('Follow until its next report, expected Feb 18.');
    errors.mockRestore();
  });
  it('a report on the very day is not the one to count to: the longer read is asked, and that day is passed over in its answer too', async () => {
    const { reads, row } = await finish({ answers: market({ first: listed({ CEG: [TODAY] }), longer: listed({ CEG: [TODAY, after(91)] }) }) });
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect(row.span).toEqual({ end: '2027-03-24', from: 'next_report', days: 91, group: 'longer' });
  });
});

describe('when the longer read is not asked at all', () => {
  it('a test with its day: the test\'s day is the end, and one request for report days was made, the form\'s own', async () => {
    const { r, reads, row, said } = await finish({ turn: fill(DATED) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ]);
    expect(row.span).toEqual({ end: '2027-01-12', from: 'wrong_if_date', days: 20, group: 'medium' });
    expect(said).toEqual({ group: 'medium', words: 'Follow until Jan 12, when its test ends.', why: null });
  });
  it('a step that does not finish its form: no row, and no request beyond the form\'s own', async () => {
    // THE STEP REACHES THE REPORT READS AND STILL LEAVES ITS FORM UNFINISHED (the review of 30 Dec 2026, B-2): it is the form's
    // last step and it fills every field, but the last close cannot be read, so the form is not complete. A price test, so the
    // longer read would be asked if the step had finished. The form's own read is made; the longer read and the stored night's
    // read are not, and no row is stored.
    state.closeAnswer = { ok: false, reason: 'http_500' };
    const { r, reads, row, stored } = await finish();
    expect(r.statusCode, JSON.stringify(r.body)).toBe(200);
    expect(stored.form.state).not.toBe('complete');
    expect(reads).toEqual([OWN_READ]);
    expect(state.nights).toEqual([]);
    expect(row).toBeNull();
  });
  it('a step whose model answer is cut off ends before any market read: no row, and no report read at all', async () => {
    const { r, reads, row } = await finish({ turn: cutOff });
    expect(r.body.form?.state).not.toBe('complete');
    expect(row).toBeNull();
    expect(reads).toEqual([]);
  });
});

describe('the longer read\'s answer (the go, ruling 2), and a read that fails', () => {
  it('it finds the report, 57 days off: the end is that day, "expected"', async () => {
    const { reads, row, said } = await finish({ answers: market({ longer: listed({ CEG: [DAY_57] }) }) });
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect([row.span, row.risk.report]).toEqual([{ end: DAY_57, from: 'next_report', days: 57, group: 'medium' }, { inSpan: true, why: null }]);
    expect(said).toEqual({ group: 'medium', words: 'Follow until its next report, expected Feb 18.', why: 'That is when new numbers come out.' });
  });
  it('it answers and lists none: three months, `none_listed`', async () => {
    const { row, said } = await finish({ answers: market({ longer: listed({}) }) });
    expect([row.span, row.risk.report, said]).toEqual([THREE_MONTHS, { inSpan: null, why: 'none_listed' }, SAID_THREE_MONTHS]);
  });
  // The review of 30 Dec 2026, A-1, A-4 and B-1: a day that is no day to count to, through the real step.
  it.each([
    ['only the report of the very day (a plan made on its company\'s report day)', () => ({ first: listed({ CEG: [TODAY] }), longer: listed({ CEG: [TODAY] }) })],
    ['a day past the 98 days it was asked for (day 150, and one in 2028)', () => ({ longer: listed({ CEG: [after(150), '2028-06-30'] }) })],
    ['a day on no calendar (February 30)', () => ({ longer: listed({ CEG: ['2027-02-30'] }) })],
  ])('it lists %s: no day to count to, so three months, `none_listed`, and no line says a day that is none', async (_what, answers) => {
    const { r, reads, row, said } = await finish({ answers: market(answers()) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect([row.span, row.risk.report, said]).toEqual([THREE_MONTHS, { inSpan: null, why: 'none_listed' }, SAID_THREE_MONTHS]);
  });
  it('the form\'s own read lists a far day (day 150): it hides no nearer report, the longer read is asked and its day is the end', async () => {
    const { reads, row } = await finish({ answers: market({ first: listed({ CEG: [after(150)] }), longer: listed({ CEG: [DAY_57, after(150)] }) }) });
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect(row.span).toEqual({ end: DAY_57, from: 'next_report', days: 57, group: 'medium' });
  });
  it.each([
    ['fails', () => FAILED],
    ['fails with no reason', () => ({ ok: false })],
    ['answers nothing', () => null],
    ['answers something that is no answer', () => 'soon'],
    ['answers with no list of days', () => ({ ok: 'yes', dates: { CEG: [DAY_57] } })],
  ])('it %s: the step still answers 200, the form is complete, the row is stored with its three months, `read_failed`', async (_how, longer) => {
    const { r, reads, row, said } = await finish({ answers: market({ longer }) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect([row.span, row.risk.report, said]).toEqual([THREE_MONTHS, { inSpan: null, why: 'read_failed' }, SAID_THREE_MONTHS]);
  });
  it.each([
    ['throws', () => { throw new Error('test: the market is down'); }],
    ['is refused', () => Promise.reject(new Error('test: the market is down'))],
    ['throws something that is no error', () => { throw undefined; }],
  ])('it %s: the step still answers 200, the form is complete, the row is stored with its three months, and the throw is logged', async (_how, longer) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { r, row, said } = await finish({ answers: market({ longer }) });
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect([row.span, row.risk.report, said]).toEqual([THREE_MONTHS, { inSpan: null, why: 'read_failed' }, SAID_THREE_MONTHS]);
    expect(errors.mock.calls.filter((c) => String(c[0]).includes('longer report read'))).toHaveLength(1);
    errors.mockRestore();
  });
});

describe('the form\'s own two reads and what the form keeps do not change by a letter', () => {
  /**
   * A step's answer and its stored form, whole. Each step here opens a session of its own, and a finding's id is minted at random: an id is
   * written as its place among the ids of its form, so two forms are the same text when everything but those names is.
   */
  const formOf = ({ r, stored }) => {
    const names = new Map();
    return JSON.stringify([r.body.form, stored.form, r.body.next ?? null]).replace(/f_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (id) => {
      if (!names.has(id)) names.set(id, `finding-${names.size + 1}`);
      return names.get(id);
    });
  };
  it('whatever the longer read answers, the form, its next check, the dates it keeps and the step\'s answer are the same', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const first = listed({ ETN: [after(5)] }); // Mon Dec 28, the second market day ahead: a report there sets the next check
    const seen = [];
    let n = 0;
    for (const longer of [listed({ CEG: [DAY_57] }), listed({}), FAILED, () => { throw new Error('test: the market is down'); }, listed({ CEG: [after(1)] }), listed({ CEG: [TODAY] })]) {
      // (the fifth: the chosen company itself reports tomorrow, earlier than the related company, and only the longer read says so)
      n += 1;
      env = makeSrFirestore({ 'agents/agent-1': AGENT });
      Object.assign(state, { db: env.db, earnings: [], nights: [] });
      const done = await finish({ answers: market({ first, longer }), requestId: `req-${n}` });
      expect(done.r.statusCode).toBe(200);
      seen.push({ form: formOf(done), nextCheck: done.r.body.form.fields.nextCheck, end: done.row.span.end, own: state.earnings[0] });
    }
    errors.mockRestore();
    // six different ends of the plan ...
    expect(seen.map((s) => s.end)).toEqual([DAY_57, '2027-03-23', '2027-03-23', '2027-03-23', after(1), '2027-03-23']);
    // ... and one form: the next check is the related company's report, as with no longer read
    expect(new Set(seen.map((s) => s.form)).size).toBe(1);
    expect(seen[0].nextCheck).toMatchObject({ date: '2026-12-28', rule: 'earnings', earningsSymbol: 'ETN', earningsRead: 'ok', earningsWithin15: [{ symbol: 'ETN', date: '2026-12-28' }] });
    // the form's own request for report days is the same request each time: the same companies, 31 days
    for (const s of seen) expect([s.own.symbols, s.own.from, s.own.to]).toEqual(OWN_READ);
  });
  it('a report of the chosen company that only the longer read found changes nothing of the form: not its next check, not the dates it keeps', async () => {
    const alone = await finish({ answers: market({ longer: listed({}) }) });
    env = makeSrFirestore({ 'agents/agent-1': AGENT });
    Object.assign(state, { db: env.db, earnings: [], nights: [] });
    // a report on Mon Dec 28, the second market day ahead, which the form's own read did not list: had the form read it, its next check
    // would be that day, by its rule for a report (the row above). It is not: the longer read's answer goes to the row alone.
    const found = await finish({ answers: market({ longer: listed({ CEG: [after(5)] }) }), requestId: 'req-2' });
    expect(formOf(found)).toBe(formOf(alone));
    expect(formOf(found)).toMatch(/"finding-1"/);
    expect(found.r.body.form.fields.nextCheck).toMatchObject({ date: '2026-12-31', rule: 'first_check', earningsSymbol: null, earningsWithin15: [] });
    expect([alone.row.span.from, found.row.span]).toEqual(['three_months', { end: '2026-12-28', from: 'next_report', days: 5, group: 'medium' }]);
    // and the line under the test, which reads what the form keeps, names the next check on both
    expect([alone.row.answerBy, found.row.answerBy]).toEqual([{ kind: 'check', date: '2026-12-31' }, { kind: 'check', date: '2026-12-31' }]);
  });
});

describe('how the longer read is made', () => {
  it('through the same bounded request as the form\'s own market reads, for the one company, and it is handed nothing else', async () => {
    const { reads } = await finish({ answers: market() });
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    const [own, longer] = state.earnings;
    expect(Object.keys(longer).sort()).toEqual(Object.keys(own).sort());
    expect(Object.keys(longer).sort()).toEqual(['apiKey', 'fetchImpl', 'from', 'symbols', 'to']);
    // the one fetch that carries the step's own limit: the longer read cannot hold the step past it
    expect(longer.fetchImpl).toBe(own.fetchImpl);
    expect(typeof longer.fetchImpl).toBe('function');
  });
  it('after the model\'s one turn and the form\'s own reads, beside the read of the stored night, and before the save', async () => {
    // each of the two waits until the other has started: one after the other, in either order, this row would not end
    const gate = {};
    gate.untilNightStarted = new Promise((open) => { gate.nightStarted = open; });
    gate.untilLongerStarted = new Promise((open) => { gate.longerStarted = open; });
    state.beside = gate;
    // what the session's document holds at the moment the longer read is answered: the form not yet complete, and no row
    const atLonger = [];
    const sessionNow = () => env.doc([...env.store.keys()].find((k) => k.startsWith('sharedResearchSessions/')));
    const done = finish({ answers: (args) => { if (isLonger(args)) { const s = sessionNow(); atLonger.push([s.form.state === 'complete', Object.hasOwn(s, 'planRow')]); } return listed({}); } });
    const late = new Promise((_, no) => { setTimeout(() => no(new Error('the longer read and the stored night\'s read did not run beside each other')), 8_000); });
    const { r, reads, row } = await Promise.race([done, late]);
    expect([r.statusCode, r.body.form.state]).toEqual([200, 'complete']);
    expect(reads).toEqual([OWN_READ, LONGER_READ]);
    expect(state.turns).toHaveLength(1);
    // the night was read once, for the chosen company, when the form's own request had been made and the longer one had not
    expect(state.nights.map((n) => [n.args[1], n.earningsBefore])).toEqual([[{ symbol: 'CEG', todayEt: TODAY }, 1]]);
    // before the save: nothing of this step was stored when the longer read was answered; after the step the form is complete and has its row
    expect(atLonger).toEqual([[false, false]]);
    expect([sessionNow().form.state, sessionNow().planRow.span, row.span]).toEqual(['complete', THREE_MONTHS, THREE_MONTHS]);
  }, 15_000);
  it('once: the row is stored by the finishing step and never written again; no later step and no read asks for report days', async () => {
    const { sessionId, row } = await finish({ answers: market({ longer: listed({ CEG: [DAY_57] }) }) });
    const asked = state.earnings.length;
    expect(asked).toBe(2);
    // the same step sent again, and a new step on the finished form: the market would now list an earlier report
    state.earningsAnswer = market({ first: listed({ CEG: [after(3)] }), longer: listed({ CEG: [after(3)] }) });
    for (const n of [1, 2]) { searched(); state.turnQueue.push(fill()); await post({ action: 'form', op: 'step', sessionId, stepId: uuid(n) }); }
    expect(state.earnings.length).toBe(asked);
    expect(env.doc(`sharedResearchSessions/${sessionId}`).planRow).toEqual(row);
    expect(row.span.end).toBe(DAY_57);
  });
});
