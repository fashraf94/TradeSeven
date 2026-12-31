// src/components/CommandCenter/__fixtures__/plansFixtures.js
//
// The Plans tab — EVERY STATE OF THE TAB, as the server's answer would carry it (the contract v1.1, 22 Dec 2026). Tests and the local
// page draw from these; the app never imports this file.
//
// Each entry of PLANS_ANSWERS is a whole answer to the tab's one read, before the client reads it field by field
// (src/services/directionPlansService.js plansViewOf). PLANS_PAGES holds the answers a plan's own page is read from. PLANS_REQUESTS holds
// what a request can meet instead of an answer. The run's own answers, as the server gave them, are plansRunAnswers.json beside this file.
// The companies, their findings and their numbers are made up. The notice's words are the server's own, held equal by
// plansFixtures.test.js, with a made-up contact in place of the one the founder has still to give.

export const FIXTURE_CONTACT = 'notes@example.com';

const NOTICE_WORDS = {
  title: 'Your work here is yours',
  paragraphs: [
    'FantasyTrades is practice. No real money is used.',
    'What you make here is yours: the thoughts you type or drop in, the research your agent does for you, and the plans you follow. We save it so you can pick it up later, on any device. From a screenshot we save the words, not the picture.',
    `Want a copy? Ask and we send you a file of it, to use wherever you like. Want it gone? Ask and we delete it, and tell you when it is done. Either way, write to ${FIXTURE_CONTACT}.`,
    "To do the research, what you type or drop in goes to the company that runs your agent's AI model (Anthropic), and your words go to our search service (Exa).",
    'To make the agents better, the small team that builds FantasyTrades may read the research done here. In this pilot, nothing you write or find is shown to another player.',
  ],
  button: 'Start',
};

export const NOTICE_NOT_READY = { version: 2, accepted: false, ready: false };
export const NOTICE_DUE = { version: 2, accepted: false, ready: true, ...NOTICE_WORDS };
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
  thin: { level: 'thin', words: 'Thin', counts: '1 source, 1 from the last 30 days' },
  supported: { level: 'supported', words: 'Supported', counts: '3 sources, 2 from the last 30 days' },
  well: { level: 'well', words: 'Well supported', counts: '6 sources, 4 from the last 30 days, 1 peer' },
};
// How long to follow a plan, as the server says it since 30 Dec 2026 (api/_utils/directionPlans/lines.js ROW.followLineOf): `words` is the line the
// card and the page both show, `why` the sentence the page alone adds behind it. `short` is the archetype's lane and `none` an older answer's: no
// row of today's server has either, and the board still draws both.
const SPANS = {
  short: { group: 'short', words: 'Follow until Jan 14, when its test ends.', why: null },
  medium: { group: 'medium', words: 'Follow until its next report, expected Mar 18.', why: 'That is when new numbers come out.' },
  longer: { group: 'longer', words: 'Follow until Jul 20, when its test ends.', why: null },
  report: { group: 'medium', words: 'Follow until its next report, expected Feb 19.', why: 'That is when new numbers come out.' },
  latest: { group: 'medium', words: 'Follow until its next report, or Mar 21 at the latest.', why: 'Companies usually report every three months.' },
  none: { group: 'none', words: 'No end date yet' },
};
const RISKS = {
  calm: { word: 'Calm', usualMove: 'Usually moves 0.9% in a day' },
  average: { word: 'Average', usualMove: 'Usually moves 1.8% in a day' },
  jumpy: { word: 'Jumpy', usualMove: 'Usually moves 3.6% in a day' },
};
const PATH = [100, 100.6, 101.4, 100.9, 102.2, 103.1, 102.7, 104.4, 105.2, 104.8, 106.1, 107.3];

const row = (over) => ({ lead: 'research', direction: 'Power for data centers', archetype: null, isNew: false, leaves: null, ended: null, ...over });

const NORTHLINE = row({
  kind: 'choose', sessionId: 'form-northline', symbol: 'NRTL', name: 'Northline Grid',
  idea: 'Orders for its switchgear are growing faster than it can build it.',
  evidence: LEVELS.well, span: SPANS.medium, risk: RISKS.average,
  test: { line: 'orders fall below last quarter in its next report', percent: null },
  answerBy: 'Next report Thu Mar 18', checkLine: 'Next check Thu Feb 18', path: PATH, isNew: true,
});
const COPPERVALE = row({
  kind: 'choose', sessionId: 'form-coppervale', symbol: 'CPVL', name: 'Coppervale Cable',
  idea: 'It sells the heavy cable new data centers need.',
  evidence: LEVELS.supported, span: SPANS.short, risk: RISKS.calm,
  test: { line: 'it closes 8% below where it was found', percent: 8 },
  answerBy: 'Answer by Thu Jan 14', checkLine: 'Next check Tue Jan 5',
});
const HALDEN = row({
  kind: 'choose', sessionId: 'form-halden', symbol: 'HLDN', name: 'Halden Cooling',
  idea: 'Its cooling units are named in two new building plans.',
  evidence: LEVELS.thin, span: SPANS.longer, risk: RISKS.jumpy,
  test: { line: 'neither building plan is approved by Jul 20', percent: null },
  answerBy: 'Answer by Tue Jul 20', checkLine: 'Next check Wed Jan 6', direction: null,
});

/** The last check of a followed plan and the next: `day` for one that ran, and no next one for a plan that ended. */
const checkOf = (code, day = null, next = { day: '2027-01-05', words: 'Jan 5', due: false }) => ({ code, day: day && `2026-12-${day}`, words: day && `Dec ${day}`, next, on: true });
const followed = (over) => row({
  kind: 'followed', rev: 1, evidence: LEVELS.supported, span: SPANS.latest, risk: RISKS.average, checkLine: 'Next check Tue Jan 5',
  health: { state: 'not_checked', words: 'Not checked yet' }, check: checkOf('not_checked'), ...over,
});
const TIDEWATER = followed({
  planId: 'plan-tidewater', symbol: 'TDWR', name: 'Tidewater Pumps',
  idea: 'Cities are replacing old pumps, and it makes the most common size.',
  test: { line: 'a large city order goes to another maker', percent: null }, answerBy: 'Next check Tue Jan 5',
  lastLine: { day: 'Dec 21', text: 'You started following Tidewater Pumps. Its next check is Jan 5.' },
});
const ALDER = followed({
  planId: 'plan-alder', symbol: 'ALDR', name: 'Alder Freight',
  idea: 'It is adding ships while others are cutting back.',
  test: { line: 'it closes 10% below where it was found', percent: 10 }, answerBy: 'Next report Fri Feb 19', span: SPANS.report,
});

/** A plan that ended says no time span and no next check (the server's followedRowOf): what its row is sent in their place. */
const OVER = { span: null, checkLine: null };

const choose = [NORTHLINE, COPPERVALE, HALDEN];
const following = [TIDEWATER, ALDER];
const boardOf = (rows, over = {}) => answer({
  rows, counts: { toChoose: rows.filter((r) => r.kind === 'choose').length, following: rows.filter((r) => r.kind === 'followed').length, max: 5 }, ...over,
});
const FIVE = ['one', 'two', 'three', 'four', 'five'].map((n, i) => followed({
  planId: `plan-${n}`, symbol: `FLW${i + 1}`, name: `Followed ${n}`, idea: 'A made-up plan.', test: { line: 'a made-up test', percent: null }, answerBy: 'Next check Tue Jan 5',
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
/** Companies a run found and made no plan for, as the server sends them: real ones, because their names on the real list are the matter here. The second is one whose tap writes its ticker. */
const NAMED = [
  { symbol: 'DAL', name: 'Delta Air Lines Inc', write: 'Delta Air Lines Inc' },
  { symbol: 'KO', name: 'The Coca-Cola Company', write: 'KO' },
  { symbol: 'LUV', name: 'Southwest Airlines Company', write: 'Southwest Airlines Company' },
];
/** The rows a run's finished plans become: the same plans, by the run's own session ids, marked new. */
const LANDED = [NORTHLINE, COPPERVALE, HALDEN].map((r, i) => ({ ...r, sessionId: `run-form-${i + 1}`, direction: 'Power for data centers', isNew: true }));
const [NORTHLINE_RUN] = LANDED;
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
    forms: [formOf(0, 5), formOf(1, 2, { state: 'not_finished', line: 'No dated fact was found for it.' })], finished: 1, message: '1 of 2 plans is finished. The other could not be finished.',
  }), { rows: [NORTHLINE_RUN], counts: { toChoose: 1, following: 0, max: 5 } }),
  runNoneFinished: inRun(ended({
    forms: [formOf(0, 1, { state: 'not_finished', line: 'No dated fact was found for it.' })], message: 'The research found no dated fact to stand on.',
  })),
  // a stopped run: the month's research ran out with one plan finished
  runStopped: inRun(ended({
    state: 'stopped', forms: [formOf(0, 5), formOf(1, 2, { state: 'not_finished', line: 'This plan was not finished: this month\'s research is used up.' })], finished: 1,
    message: 'This month\'s research is used up, so your agents stopped here. What they finished is kept.',
  }), { rows: [NORTHLINE_RUN], counts: { toChoose: 1, following: 0, max: 5 } }),
  // a run that waits for tomorrow: it stays in flight and nothing moves it
  runPaused: inRun({ forms: [formOf(0, 1)], message: 'Research is paused for today. This direction can go on tomorrow.' }),
  // a finished run, as the end of runThree leaves the board
  runDone: inRun(ended({ forms: [0, 1, 2].map((i) => formOf(i, 5)), finished: 3 }), { rows: LANDED, counts: { toChoose: 3, following: 0, max: 5 } }),
  runNoneFound: inRun(ended({ message: 'No company on the list is paid in this idea\'s money flow.' })),
  // no plan, and companies of the area found all the same: three, and one
  runFound: inRun(ended({ direction: 'Airlines', ending: 'no_company', message: 'The research found companies in this direction, but did not make a plan for any of them.', named: NAMED })),
  runFoundOne: inRun(ended({ direction: 'Airlines', ending: 'no_company', message: 'The research found a company in this direction, but did not make a plan for it.', named: NAMED.slice(0, 1) })),
  runLeftOut: inRun(ended({
    forms: [formOf(0, 5), formOf(1, 5)], finished: 2, leftOut: [{ symbol: 'HLDN', name: 'Halden Cooling', line: 'Left out: it is already on your list.' }],
  }), { rows: LANDED.slice(0, 2), counts: { toChoose: 2, following: 0, max: 5 } }),
  // the board
  boardChoose: boardOf(choose),
  boardFollowing: boardOf(following),
  boardBoth: boardOf([...choose, ...following]),
  boardFull: boardOf([NORTHLINE, ...FIVE]),
  boardNoRisk: boardOf([{ ...NORTHLINE, risk: null }, COPPERVALE]),
  boardNoSpan: boardOf([{ ...NORTHLINE, span: null }, COPPERVALE]),
  boardNoEnd: boardOf([{ ...NORTHLINE, span: SPANS.none }, COPPERVALE]),
  boardNoEvidence: boardOf([{ ...NORTHLINE, evidence: null }, COPPERVALE]),
  // what the server's first answer may hold: no idea, span, risk, test, chart or archetype on any row
  boardBare: boardOf(choose.map((r) => ({ kind: r.kind, sessionId: r.sessionId, symbol: r.symbol, name: r.name }))),
  boardLeaving: boardOf([{ ...HALDEN, leaves: 'Dec 24' }]),
  boardHealth: boardOf([
    { ...TIDEWATER, health: { state: 'holding', words: 'Holding' }, check: checkOf('quiet', 21) },
    { ...ALDER, health: { state: 'strained', words: 'Strained' }, check: checkOf('strained', 21) },
    { ...FIVE[0], ...OVER, health: { state: 'broken', words: 'Broken' }, check: checkOf('ended', 21, null), ended: 'It ended on Dec 21' },
    { ...FIVE[1], health: { state: 'not_checked', words: 'Not checked yet' } },
  ]),
  boardEnded: boardOf([{ ...ALDER, ...OVER, check: checkOf('ended', null, null), ended: 'You stopped following it on Dec 20' }]),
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
  startRefused: { ok: false, message: 'Your agents are still working on your last direction. You can start another when they finish.' },
  planStale: { ok: false, message: 'This plan changed in another tab or on another device. Here it is as it is now: please try again.' },
});

// ── One plan's page ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** A finished form as the server stores it: its five parts, with the prices, codes and ids the screen must never draw. */
const FORM = {
  schema: 'made-up', state: 'complete', next: 'done', choice: { symbol: 'NRTL', name: 'Northline Grid' },
  fields: {
    question: { state: 'filled', reason: null, text: 'Will its new orders outlast this year?' },
    fact: { state: 'filled', reason: null, text: 'It reported a third more switchgear orders than a year ago.', findingId: 'finding-secret', url: 'https://news.example.com/northline-orders', publishedDate: '2026-12-09' },
    wrongIf: { state: 'filled', reason: null, text: 'orders fall below last quarter in its next report', check: 'figure', value: { figure: '20', close: 187.2, level: 171.4, percent: null }, findingIds: ['finding-secret'] },
    peers: {
      state: 'filled', reason: null, dropped: [], items: [
        { symbol: 'CPVL', name: 'Coppervale Cable', relation: 'supplier', why: 'It sells Northline the heavy cable inside each unit.', findingId: 'finding-secret' },
        { symbol: 'HLDN', name: 'Halden Cooling', relation: 'customer', why: null, findingId: 'finding-secret' },
      ],
    },
    nextCheck: { state: 'filled', reason: null, date: '2027-02-18', rule: 'earnings', what: 'Whether orders are still rising.' },
  },
};
const PLAN = {
  schema: 'made-up', planId: 'form-northline', rev: 1, userId: 'uid-secret', status: 'following', ended: null, choice: FORM.choice, research: FORM,
  nextCheck: { date: '2027-02-18', rule: 'earnings', what: 'Whether orders are still rising.' }, health: { state: 'not_checked' },
  story: [{ at: '2026-12-22T15:10:00.000Z', day: '2026-12-22', code: 'followed', text: 'You started following NRTL. Its next check is Feb 18.' }],
};

/** A form made from an idea, as the server stores it: its claim, which a source showed, and what each company it looked at sells. */
const RESEARCHED = {
  ...FORM,
  premise: { claim: 'event', state: 'shown', date: '2026-12-08', ageDays: 14, lastConfirmed: null, reason: 'made-up-reason', findingId: 'finding-secret', line: 'A trade paper reports a year\'s wait for switchgear.' },
  candidates: [
    { symbol: 'CPVL', name: 'Coppervale Cable', role: 'made-up-role', sells: 'It sells the heavy cable inside each unit.', ifRight: 'gains', findingId: 'finding-secret' },
    { symbol: 'NRTL', name: 'Northline Grid', role: 'made-up-role', sells: 'It sells the switchgear.', ifRight: 'gains', findingId: 'finding-secret' },
  ],
};
/** One finding of a research session's record, as the server's own view of it has them (companies.js findingViewOf). */
const finding = (over) => ({ findingId: 'finding-secret', kind: 'coverage', symbol: 'NRTL', fact: 'Orders grew by a third.', source: { recordKind: 'retrieval', recordId: 'record-secret', label: 'news.example.com', url: 'https://news.example.com/orders' }, at: '2026-12-21T15:00:00.000Z', asOf: '2026-12-09T00:00:00.000Z', status: 'verified', statusReason: null, supersedes: null, ...over });
const FOUND = [
  finding({}),
  finding({ symbol: 'CPVL', fact: 'It names Northline among its customers.', source: { recordKind: 'retrieval', recordId: 'record-secret', label: 'filings.example.com', url: 'https://www.filings.example.com/cpvl' }, asOf: null }),
  finding({ kind: 'inference', fact: 'An inferred line.' }),
  finding({ status: 'unverified', statusReason: 'made-up-reason', fact: 'A line nobody has checked.' }),
  finding({ kind: 'next_action', fact: 'A next step.', source: { recordKind: 'exchange', recordId: null, label: 'x' } }),
  finding({ fact: 'A line with no web address.', source: { recordKind: 'retrieval', recordId: 'record-secret', label: 'x', url: 'javascript:alert(1)' } }),
];

export const PLANS_PAGES = Object.freeze({
  /** `GET ?sessionId=`: a plan to choose */
  free: { session: { sessionId: 'form-northline', costUsd: 0.42 }, record: null, companies: null, form: FORM, next: 'done', quota: null },
  /** The same from an idea, with its record; and followed, with what the plan knows. */
  researched: { session: { sessionId: 'form-northline', costUsd: 0.42 }, record: { researchWorkId: 'work-secret', findings: FOUND, superseded: [finding({ fact: 'A corrected line.' })] }, companies: null, form: RESEARCHED, next: 'done', quota: null },
  researchedFollowed: { plan: { ...PLAN, research: RESEARCHED, known: [
    { kind: 'fact', symbol: 'NRTL', text: 'Orders grew by a third.', source: { from: 'form', url: 'https://news.example.com/orders', publishedDate: '2026-12-09', findingId: 'finding-secret' }, addedAt: '2026-12-22T15:10:00.000Z' },
    { kind: 'peer', symbol: 'CPVL', relation: 'supplier', text: 'It sells Northline the heavy cable.', quote: 'a quoted line', source: { from: 'map', url: 'https://filings.example.com/cpvl', publishedDate: null, linkId: 'link-secret' }, addedAt: '2026-12-22T15:10:00.000Z' },
    { kind: 'peer', symbol: 'HLDN', relation: 'customer', text: 'No source for this one.', source: { from: 'form', url: null, publishedDate: null }, addedAt: '2026-12-22T15:10:00.000Z' },
  ] } },
  /** `plan` read, save or stop: a followed one, the same after a check raised its revision, and one that was stopped */
  followed: { plan: PLAN },
  checked: { plan: { ...PLAN, rev: 2, story: [...PLAN.story, { at: '2026-12-23T09:00:00.000Z', day: '2026-12-23', code: 'checked', text: 'Nothing new on NRTL since you followed it.' }] } },
  stopped: { plan: { ...PLAN, rev: 3, status: 'ended', ended: { at: '2026-12-23T15:00:00.000Z', by: 'player', reason: null }, story: [...PLAN.story, { at: '2026-12-23T15:00:00.000Z', day: '2026-12-23', code: 'stopped', text: 'You stopped following NRTL. Its research stays here to read.' }] } },
  full: { error: 'plan_limit', message: 'You are following 5 plans, the most at one time. Stop following one of them to follow this one.' },
});

/** An owner's answer (the founder's): the same tab, not a pilot player. */
export const asOwner = (body) => ({ ...body, pilot: false });
