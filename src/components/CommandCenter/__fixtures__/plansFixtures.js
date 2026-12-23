// src/components/CommandCenter/__fixtures__/plansFixtures.js
//
// The Plans tab — EVERY STATE OF THE TAB, as the server's answer would carry it (the contract accepted on 22 Dec 2026, with its
// seven changes). Tests and the local page draw from these; the app never imports this file.
//
// Each entry of PLANS_ANSWERS is a whole answer to the tab's one read, before the client reads it field by field
// (src/services/directionPlansService.js plansViewOf). PLANS_REQUESTS holds what a request can meet instead of an answer.
// The companies, their findings and their numbers are made up. The notice's words are the server's own, held equal by
// plansFixtures.test.js, with a made-up contact in place of the one the founder has still to give.

export const FIXTURE_CONTACT = 'notes@example.com';

const NOTICE_WORDS = {
  title: 'Before you start',
  paragraphs: [
    'FantasyTrades is practice. No real money is used.',
    'We keep what you type, the research your agent does for you, and the plans you follow, with the time of each. We keep them so you can come back to them later, on any device.',
    'The small team that builds FantasyTrades can read them. We read them to make the agents better. In this pilot, nothing you write or find is shown to another player.',
    "To do the research, your words are sent to the company that runs your agent's AI model (Anthropic) and to our search service (Exa).",
    `To have what we keep deleted, write to ${FIXTURE_CONTACT}. We will delete it and tell you when it is done.`,
  ],
  button: 'I understand',
};

export const NOTICE_NOT_READY = { version: 1, accepted: false, ready: false };
export const NOTICE_DUE = { version: 1, accepted: false, ready: true, ...NOTICE_WORDS };
export const NOTICE_ACCEPTED = { ...NOTICE_DUE, accepted: true };

const answer = (over = {}) => ({
  plansTab: true,
  pilot: true,
  notice: NOTICE_ACCEPTED,
  runs: { usedToday: 0, perDay: 2 },
  directionMax: 500,
  offers: [],
  run: null,
  rows: [],
  counts: { toChoose: 0, following: 0, max: 5 },
  blocked: null,
  ...over,
});

/** Before the notice is accepted the read carries who the player is, the notice and the runs, and nothing else. */
const beforeNotice = (notice) => ({ plansTab: true, pilot: true, notice, runs: { usedToday: 0, perDay: 2 } });

const OFFERS = [
  { id: 'offer-grid', text: 'Power for data centers', why: 'Three companies on the list report new orders here.' },
  { id: 'offer-water', text: 'Clean water for factories', why: 'Two companies on the list named it in their last report.' },
  { id: 'offer-ports', text: 'Busier ports' },
];

// ── Rows ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const LEVELS = {
  thin: { level: 'thin', words: 'Thin', counts: '1 dated fact, 1 source' },
  supported: { level: 'supported', words: 'Supported', counts: '2 dated facts, 3 sources' },
  well: { level: 'well', words: 'Well supported', counts: '4 dated facts, 6 sources' },
};
const SPANS = {
  short: { group: 'short', words: 'About three weeks' },
  medium: { group: 'medium', words: 'About three months' },
  longer: { group: 'longer', words: 'About seven months' },
};
const RISKS = {
  calm: { word: 'Calm', usualMove: 'Usually moves 0.9% in a day' },
  usual: { word: 'About usual', usualMove: 'Usually moves 1.8% in a day' },
  jumpy: { word: 'Jumpy', usualMove: 'Usually moves 3.6% in a day' },
};
const PATH = [100, 100.6, 101.4, 100.9, 102.2, 103.1, 102.7, 104.4, 105.2, 104.8, 106.1, 107.3];

const row = (over) => ({ lead: 'research', direction: 'Power for data centers', archetype: null, isNew: false, leaves: null, ended: null, ...over });

const NORTHLINE = row({
  kind: 'choose', sessionId: 'form-northline', symbol: 'NRTL', name: 'Northline Grid',
  idea: 'Orders for its switchgear are growing faster than it can build it.',
  evidence: LEVELS.well, span: SPANS.medium, risk: RISKS.usual,
  test: { line: 'orders fall below last quarter in its next report', percent: null },
  answerBy: 'by 18 Mar', path: PATH, isNew: true,
});
const COPPERVALE = row({
  kind: 'choose', sessionId: 'form-coppervale', symbol: 'CPVL', name: 'Coppervale Cable',
  idea: 'It sells the heavy cable new data centers need.',
  evidence: LEVELS.supported, span: SPANS.short, risk: RISKS.calm,
  test: { line: 'it closes 8% below where it was found', percent: 8 },
  answerBy: 'by 14 Jan',
});
const HALDEN = row({
  kind: 'choose', sessionId: 'form-halden', symbol: 'HLDN', name: 'Halden Cooling',
  idea: 'Its cooling units are named in two new building plans.',
  evidence: LEVELS.thin, span: SPANS.longer, risk: RISKS.jumpy,
  test: { line: 'neither building plan is approved by summer', percent: null },
  answerBy: 'by 30 Jun', direction: null,
});

const followed = (over) => row({
  kind: 'followed', rev: 1, evidence: LEVELS.supported, span: SPANS.medium, risk: RISKS.usual,
  health: { state: 'not_checked', words: 'Not checked yet' }, ...over,
});
const TIDEWATER = followed({
  planId: 'plan-tidewater', symbol: 'TDWR', name: 'Tidewater Pumps',
  idea: 'Cities are replacing old pumps, and it makes the most common size.',
  test: { line: 'a large city order goes to another maker', percent: null }, answerBy: 'by 2 Apr',
  lastLine: { day: '21 Dec', text: 'You started following Tidewater Pumps. Its next check is 5 Jan.' },
});
const ALDER = followed({
  planId: 'plan-alder', symbol: 'ALDR', name: 'Alder Freight',
  idea: 'It is adding ships while others are cutting back.',
  test: { line: 'it closes 10% below where it was found', percent: 10 }, answerBy: 'by 20 Feb',
});

const choose = [NORTHLINE, COPPERVALE, HALDEN];
const following = [TIDEWATER, ALDER];
const boardOf = (rows, over = {}) => answer({
  rows, counts: { toChoose: rows.filter((r) => r.kind === 'choose').length, following: rows.filter((r) => r.kind === 'followed').length, max: 5 }, ...over,
});
const FIVE = ['one', 'two', 'three', 'four', 'five'].map((n, i) => followed({
  planId: `plan-${n}`, symbol: `FLW${i + 1}`, name: `Followed ${n}`, idea: 'A made-up plan.', test: { line: 'a made-up test', percent: null }, answerBy: 'by 2 Apr',
}));

// ── Runs ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const PARTS = ['question', 'fact', 'wrongIf', 'peers', 'nextCheck'];
const partsOf = (filled) => PARTS.map((key, i) => ({ key, state: i < filled ? 'filled' : 'not_verified' }));
const COMPANIES = [['NRTL', 'Northline Grid'], ['CPVL', 'Coppervale Cable'], ['HLDN', 'Halden Cooling']];

const formOf = (i, filled, over = {}) => ({
  sessionId: `run-form-${i + 1}`, symbol: COMPANIES[i][0], name: COMPANIES[i][1],
  state: filled === PARTS.length ? 'finished' : 'running', parts: partsOf(filled), line: null, ...over,
});
const runOf = (over) => ({
  runId: 'run-1', direction: 'Power for data centers', state: 'filling', startedAt: '2026-12-22T15:00:00.000Z', endedAt: null,
  movedAt: '2026-12-22T15:01:10.000Z', finishesAlone: false, forms: [], leftOut: [], finished: 0, message: null, ...over,
});
const inRun = (over, rest = {}) => answer({ runs: { usedToday: 1, perDay: 2 }, run: runOf(over), ...rest });
const ended = (over) => ({ state: 'done', endedAt: '2026-12-22T15:03:00.000Z', ...over });
/** The run with `n` boxes, from no part filled to all five. */
const stepsOf = (n) => [0, 1, 2, 3, 4, 5].map((filled) => inRun({ forms: Array.from({ length: n }, (_, i) => formOf(i, filled)), finished: filled === 5 ? n : 0 }));

export const PLANS_ANSWERS = Object.freeze({
  // the notice
  noticeNotReady: beforeNotice(NOTICE_NOT_READY),
  noticeDue: beforeNotice(NOTICE_DUE),
  // the direction box
  empty: answer(),
  oneUsed: answer({ runs: { usedToday: 1, perDay: 2 } }),
  bothUsed: answer({ runs: { usedToday: 2, perDay: 2 } }),
  offers: answer({ offers: OFFERS }),
  monthUsed: boardOf(choose, { blocked: { code: 'month_limit', message: 'This month\'s research is used. You can give another direction from the first day of next month.' } }),
  paused: boardOf(choose, { blocked: { code: 'research_paused', message: 'Your agents cannot take a new direction right now.' } }),
  // the run
  runRead: inRun({ state: 'reading' }),
  runFind: inRun({ state: 'finding' }),
  runOne: stepsOf(1),
  runTwo: stepsOf(2),
  runThree: stepsOf(3),
  runUneven: inRun({ forms: [formOf(0, 4), formOf(1, 1), formOf(2, 2)] }),
  runFinishesAlone: inRun({ finishesAlone: true, forms: [formOf(0, 2), formOf(1, 1)] }),
  runOneFails: inRun(ended({
    forms: [formOf(0, 5), formOf(1, 2, { state: 'not_finished', line: 'No dated fact was found for it.' })], finished: 1,
  }), { rows: [NORTHLINE], counts: { toChoose: 1, following: 0, max: 5 } }),
  runNoneFinished: inRun(ended({
    forms: [formOf(0, 1, { state: 'not_finished', line: 'No dated fact was found for it.' })], message: 'The research found no dated fact to stand on.',
  })),
  runNoneFound: inRun(ended({ message: 'No company on the list is paid in this idea\'s money flow.' })),
  runLeftOut: inRun(ended({
    forms: [formOf(0, 5), formOf(1, 5)], finished: 2, leftOut: [{ symbol: 'HLDN', name: 'Halden Cooling', line: 'It is already on your list.' }],
  }), { rows: [NORTHLINE, COPPERVALE], counts: { toChoose: 2, following: 0, max: 5 } }),
  // the board
  boardChoose: boardOf(choose),
  boardFollowing: boardOf(following),
  boardBoth: boardOf([...choose, ...following]),
  boardFull: boardOf([NORTHLINE, ...FIVE]),
  boardNoRisk: boardOf([{ ...NORTHLINE, risk: null }, COPPERVALE]),
  boardNoSpan: boardOf([{ ...NORTHLINE, span: null }, COPPERVALE]),
  boardLeaving: boardOf([{ ...HALDEN, leaves: '24 Dec' }]),
  boardHealth: boardOf([
    { ...TIDEWATER, health: { state: 'holding', words: 'Holding' } },
    { ...ALDER, health: { state: 'strained', words: 'Strained' } },
    { ...FIVE[0], health: { state: 'broken', words: 'Broken' } },
    { ...FIVE[1], health: { state: 'not_checked', words: 'Not checked yet' } },
  ]),
  boardEnded: boardOf([{ ...ALDER, ended: 'You stopped following it on 20 Dec' }]),
  // a later build's row, beside today's: led by the archetype, with no research test and no level
  boardArchetypeLed: boardOf([NORTHLINE, { ...COPPERVALE, lead: 'archetype', evidence: null, test: null, archetype: { name: 'Diversifier', words: 'A setup is forming' } }]),
});

/** What a request can meet in place of an answer, as the service resolves it. */
export const PLANS_REQUESTS = Object.freeze({
  notAdmitted: { ok: false, off: true },
  cut: { ok: false, network: true },
  error: { ok: false, message: 'Something went wrong with the research. Try again.' },
  errorNoLine: { ok: false, message: null },
  // session 2: a second start while a run is in flight, and a plan that changed elsewhere
  startRefused: { ok: false, message: 'Your agents are already working on a direction.' },
  planStale: { ok: false, message: 'This plan changed in another tab or on another device. Here it is as it is now: please try again.' },
});

/** An owner's answer (the founder's): the same tab, not a pilot player. */
export const asOwner = (body) => ({ ...body, pilot: false });
