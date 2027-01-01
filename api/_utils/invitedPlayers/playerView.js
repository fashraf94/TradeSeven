// api/_utils/invitedPlayers/playerView.js
//
// Beta task 2.4 (ruling R5 of 17 Dec 2026): WHAT AN INVITED PLAYER'S ANSWER MAY CARRY, as an ALLOWLIST. Every answer
// the route's invited path gives, success and error alike and at every status, passes through playerAnswerOf: a field
// is kept only when it is named below, so a field a later task adds to a session, a form, a plan or an error
// (`eventGaps`, anything of the spend ledger) never reaches a player until someone names it here. (What is sent before
// the route knows the caller is invited is the gate's and its middleware's, and holds nothing of the player's or ours:
// `error`, a `message` where one is set, and at the per-IP limit `success` and `retryAfter`.)
//
// Named: the fields a player reads; the ids resume needs (sessionId, planId, stepId); the top-level `error` with its
// `message`; `lastStep` with its stepId, status and error; `lastError`; each note's `field` and plain `reason`; the
// form's and the plan's state codes the screen picks its words by (`next`, the form's `route.noneKind` from its fixed
// list, the plan's `ended.reason` and its story's `code`); and what a later request sends back (a candidate's or a
// context entry's `symbol`, the plan's `rev`). Never named: a cost, a time taken, a call or search count, what the
// model said (`said`) or why code overrode it (`overrode`, `failed`), any record or finding id but the three, the
// player's id, a top-level reason code. (The plan page's picture is answered with a top-level `code`: why there is no
// picture, from the picture's own fixed list, which the screen picks its words by.) The update panel (beta task 3.3)
// names one id more, an update's own `updateId`: the player's answer to an update sends it back, and it is a hash that
// says nothing of the check it came from (no check's id and no item's id is named).
//
// The founder's answers, `formViewOf`, every stored form and plan, and the exam are untouched: this module only reads
// an answer about to be sent. Pure; never throws on a value it does not know (it leaves it out).

/** A leaf: kept when it is a string, a number, a boolean or null; an object or an array there is left out. */
const P = true;

/** The form as an invited player reads it (the stored form, formViewOf, is left as it is). */
const FORM = Object.freeze({
  input: { text: P, read: P, symbol: P },
  list: P,
  premise: { claim: P, state: P, date: P, ageDays: P, lastConfirmed: P, reason: P, line: P },
  flow: { payers: [{ name: P, symbol: P }], bought: P, paid: [{ name: P, symbol: P }] },
  candidates: [{ symbol: P, name: P, role: P, sells: P, ifRight: P }],
  pending: [{ symbol: P, name: P, role: P, sells: P, ifRight: P }],
  context: [{ name: P, symbol: P, role: P, why: P, ifRight: P }],
  blocked: P,
  choice: { symbol: P, name: P, by: P, fromContext: P },
  fields: {
    question: { state: P, reason: P, text: P },
    fact: { state: P, reason: P, text: P, url: P, publishedDate: P },
    wrongIf: {
      state: P, reason: P, text: P, check: P, awaitingClose: P,
      value: { percent: P, direction: P, close: P, closeDate: P, level: P, figure: P, date: P },
    },
    peers: {
      state: P, reason: P, confirmed: P,
      items: [{
        symbol: P, name: P, relation: P, why: P, from: P, link: P, quote: P, url: P, publishedDate: P, namedAs: P, expiresOn: P, dueForRecheck: P,
        figure: { value: P, unit: P, qualifier: P, base: P, period: P, asWritten: P },
        research: { relation: P, why: P },
      }],
      dropped: [{ name: P, symbol: P, reason: P, from: P }],
    },
    nextCheck: { state: P, reason: P, date: P, rule: P, what: P },
  },
  match: { ok: P, symbol: P, failedField: P, reason: P },
  state: P,
  pass: P,
  next: P,
  steps: [{ stepId: P, pass: P, kind: P, at: P }],
  failedSteps: [{ stepId: P, pass: P, kind: P, at: P }],
  stepsUsed: P,
  notes: [{ field: P, reason: P }],
  route: { state: P, kind: P, company: { symbol: P, name: P }, area: P, noneKind: P, shown: P, stepId: P, at: P },
  createdAt: P,
  updatedAt: P,
});

/** A session (sessionViewOf) as an invited player reads it. */
const SESSION = Object.freeze({
  sessionId: P,
  status: P,
  lastError: { code: P, at: P },
  exchanges: [{ who: P, kind: P, text: P, at: P, stepId: P }],
  stepsUsed: P,
  stepBudget: P,
  lastStep: { stepId: P, status: P, error: P },
  createdAt: P,
  updatedAt: P,
  universe: P,
  question: { text: P, by: P, at: P },
});

/** A finding (findingViewOf) as an invited player reads it: no finding, record or exchange id. */
const FINDING = Object.freeze({ kind: P, symbol: P, fact: P, source: { label: P, url: P }, at: P, asOf: P, status: P });

/** The research record's projection (projectionOf) as an invited player reads it. */
const RECORD = Object.freeze({
  question: P, state: P, terminalReason: P, endedAt: P, createdAt: P, lastTurnAt: P,
  summary: { text: P, at: P }, answerStale: P, findings: [FINDING], nextAction: FINDING, age: P,
});

/** The companies the record supports (companiesOf) as an invited player reads them. */
const COMPANIES = Object.freeze({
  supported: [{ symbol: P, name: P, role: P, relationship: P, eligibility: P, openQuestion: { fact: P }, claim: { fact: P } }],
  leads: [{ name: P, symbol: P, status: P }],
});

/** The player's own day counts (quotaViewOf): counts and limits, no figure of ours. */
const QUOTA = Object.freeze({ investigationsToday: P, perDay: P, framingsToday: P, framingsPerDay: P, stepsToday: P, stepsPerDay: P });

/**
 * A plan's plain lines as a screen is sent them (plain plan ideas, Part B, dark; the plan thread's ruling of 28 Dec 2026:
 * `plain` and `plainTest` are fields a player reads; plainLines/view.js plainViewOf): the plain test as a clause with the
 * row's case, and the plain question. The stored record (`plainLines`: the lines as the model wrote them, the reasons,
 * the cost) is not named anywhere here, so it reaches no player.
 */
const PLAIN = Object.freeze({ test: { clause: P, case: P }, question: { line: P } });

/** A plan (planOf, as stored) as an invited player reads it: no player id, no schema, no source ids. */
const PLAN = Object.freeze({
  planId: P, rev: P, createdAt: P, updatedAt: P, status: P,
  // `day`: the day of the close that ended a plan by its own price test (the plan thread's ruling 5 of 25 Dec 2026). The
  // archetype a plan keeps is not named: it leaves the server in no answer (directionPlans/pageCheckDay.js pagePlanOf)
  ended: { at: P, by: P, reason: P, day: P },
  choice: { symbol: P, name: P, by: P, fromContext: P, option: P, at: P },
  research: FORM,
  known: [{ kind: P, symbol: P, relation: P, text: P, quote: P, source: { from: P, url: P, publishedDate: P }, addedAt: P }],
  nextCheck: { date: P, rule: P, what: P },
  health: { state: P, at: P, reason: P },
  story: [{ at: P, day: P, code: P, text: P }],
  // the plan's page, with the plain lines' switch on (directionPlans/pageCheckDay.js pagePlanOf)
  plain: PLAIN,
});

/** One row of the plan list (planRowOf). */
const PLAN_ROW = Object.freeze({ planId: P, symbol: P, name: P, status: P, health: { state: P, at: P, reason: P }, nextCheckDate: P, lastLine: { day: P, text: P } });

/** One row of the open list (listOpen). */
const OPEN_ROW = Object.freeze({ sessionId: P, question: P, state: P, lastTurnAt: P, findingsCount: P });

/** Where a direction started (directionPlans/startedFrom.js): the place's code and the player's own words, on their run and on each of its plans. */
const STARTED_FROM = Object.freeze({ place: P, thought: P });

/**
 * A run (plans from a direction, session 1; directionPlans/run.js runViewOf): the screens' contract v1.1, section 2,
 * field by field. A field of the run that is not named here never reaches an invited player. `ending` is a code from the
 * run's own fixed list (RUN_ENDINGS), which the screen picks its words by. `named`: the companies a run that came to no
 * plan found, each with what a tap on it writes (directionPlans/named.js).
 */
const RUN = Object.freeze({
  runId: P, direction: P, startedFrom: STARTED_FROM, state: P, startedAt: P, endedAt: P, movedAt: P, finishesAlone: P,
  forms: [{ sessionId: P, symbol: P, name: P, state: P, parts: [{ key: P, state: P }], line: P }],
  leftOut: [{ symbol: P, name: P, line: P }],
  finished: P, ending: P, message: P,
  named: [{ symbol: P, name: P, write: P }],
});

/**
 * The "last check" state of a followed plan (beta task 3.3, the update panel; planUpdates/panel.js checkStateOf): its
 * code, the day of the plan's last check, the next check's day and whether that day is due, and whether checks run.
 */
const CHECK_STATE = Object.freeze({ code: P, day: P, words: P, next: { day: P, words: P, due: P }, on: P });

/**
 * A row of the Plans tab's board (plans from a direction, session 2; directionPlans/row.js chooseRowOf and
 * followedRowOf): the screens' contract v1.1, section 3, field by field. The stored row's own facts (its counts, the
 * night, the liquidity tier, why it is thin) are not named, so none reaches a player. `path` is not named: this build
 * sends none (it was cut), and a name is added here with the build that sends it.
 * `cameFrom` and `sells` (plain plan ideas, Part A; the plan thread's go of 27 Dec 2026): where the plan came from, as a
 * code with the offered direction's id, and the company's own "sells" line. The screen makes the sentence a plan opens
 * with from them, so a pilot player must be sent both.
 * `span.why` and `checkLine` (how long to follow a plan, the go of 30 Dec 2026): the sentence the plan's page adds behind
 * the time span, and the next check in words. Without their names here an invited player's page would say neither.
 */
const TAB_ROW = Object.freeze({
  kind: P, lead: P, sessionId: P, planId: P, rev: P, symbol: P, name: P, idea: P, direction: P, startedFrom: STARTED_FROM,
  cameFrom: { kind: P, offerId: P }, sells: P,
  // the row's plain test, with the plain lines' switch on (directionPlans/tab.js readPlansTab)
  plainTest: PLAIN.test,
  evidence: { level: P, words: P, counts: P },
  span: { group: P, words: P, why: P },
  risk: { word: P, usualMove: P },
  test: { line: P, percent: P },
  answerBy: P,
  checkDay: P,
  checkLine: P,
  archetype: { name: P, words: P },
  leaves: P, isNew: P,
  health: { state: P, words: P },
  lastLine: { day: P, text: P },
  ended: P,
  // the row's "last check" state (beta task 3.3, the update panel; planUpdates/panel.js checkStateOf)
  check: CHECK_STATE,
  // the pattern's state on a followed row, with that switch on (planUpdates/panel.js rowPatternOf): the read's answer, the
  // night it is for, why there is none, and the id of the archetype the read was made by, which the screen names
  pattern: { archetype: P, answer: P, night: P, nightWords: P, why: P },
});

/** One item of an update (planUpdates/panel.js itemViewOf): a report, a price move, or a headline or found page. No item's id. */
const UPDATE_ITEM = Object.freeze({
  kind: P, symbol: P, date: P, words: P, period: P, epsActual: P, epsEstimate: P,
  day: P, move: P, moveText: P, fundSymbol: P, fundMove: P, fundMoveText: P, marketSymbol: P, marketMove: P, marketMoveText: P,
  title: P, url: P, publication: P, publishedDate: P, quote: P,
});
/** A price move that woke a check early (the panel's "why now"): a move's own fields of an item, and no other kind's. */
const UPDATE_MOVE = Object.freeze({
  kind: P, symbol: P, day: P, words: P, move: P, moveText: P, fundSymbol: P, fundMove: P, fundMoveText: P, marketSymbol: P, marketMove: P, marketMoveText: P,
});
/** An update's own line, as the check stored it, and who wrote it (code or the model). */
const UPDATE_LINE = Object.freeze({ text: P, by: P });
/** A percent the panel shows: the figure, and the text a player reads. */
const PERCENT = Object.freeze({ symbol: P, percent: P, text: P });
/**
 * The update panel (beta task 3.3; planUpdates/panel.js panelOf), field by field. Not named, so none reaches an invited
 * player: a check's id, an item's id, a wake's reasons (the panel sends `early` and, for a price move, the moves
 * themselves), the check's own reason codes, the plan's research whole (the two parts' own sentences and the test's own
 * line are named one by one). A field added to the panel reaches no player until it is named here.
 */
const PANEL = Object.freeze({
  version: P, planId: P, rev: P, symbol: P, name: P, following: P,
  ended: { by: P, reason: P, day: P, words: P },
  check: CHECK_STATE,
  health: { state: P, words: P },
  head: { code: P },
  update: {
    updateId: P, night: P, words: P, result: P, current: P, early: P,
    line: UPDATE_LINE,
    items: [UPDATE_ITEM],
    figures: P,
    priceTest: { running: P, since: P, sinceWords: P, line: P },
    was: { state: P, words: P },
    planEnded: P,
    why: [UPDATE_MOVE],
    // WHAT THE CHECK READ (the plan thread's ruling of 24 Dec 2026, finding 1). These four are counts of what was
    // read: how many headlines, whether more were left unread, how many nights of prices, and whether the report
    // calendar was read. They are NOT counts of calls or of searches, which this file's rule above keeps from every
    // player and still does: no figure here says how often anything was asked, or what it cost. The check's own build
    // writes the block; until an update holds one, nothing is sent here.
    read: { headlines: P, headlinesCut: P, priceNights: P, reportCalendar: P },
    answerable: P, mark: P, answers: [P],
  },
  earlier: { items: [{ night: P, words: P, result: P, line: UPDATE_LINE }], more: P },
  parts: { premise: { state: P, open: P, claim: P, line: P }, link: { state: P, open: P, sells: P, ifRight: P }, open: P },
  test: { line: P, check: P, answerBy: { day: P, words: P, passed: P } },
  price: { state: P, why: P, from: P, fromWords: P, through: P, throughWords: P, stock: PERCENT, fund: PERCENT, fundLeftOut: P, series: [{ day: P, stock: P, fund: P }] },
  scan: { state: P, why: P, answer: P, answerWord: P, line: P, labels: [P], night: P, nightWords: P, play: P },
  actions: { first: P, keep: P, again: P, stop: P, mark: P, newIdea: P },
  // the plan's calendar (monitoring in tabs, the server half, Part B; planUpdates/calendar.js): codes, days and names
  calendar: {
    from: P, to: P,
    reports: { by: P, readOn: P, through: P },
    days: [{ day: P, kind: P, code: P, symbol: P, name: P, relation: P, timing: P, expected: P, afterCheck: P }],
    noDate: [{ symbol: P, name: P, relation: P, why: P }],
  },
  // Part C: the sources the plan's research counted, one a site, and the evidence level stored with them (sources.js);
  // the stock's name and its industry. No finding's id and no count of searches is named.
  sources: [{ site: P, url: P, day: P, parts: [P] }],
  level: P,
  companyInfo: { name: P, industry: P, list: P },
  // Part E: how far the archetype's pattern holds tonight, in the picture's own words, and whether its replay has an answer
  pattern: { now: { night: P, title: P, held: P, of: P, step: { number: P, heading: P, why: P, line: P } }, replay: P },
  notes: { weeks: [{ week: P, days: [P], code: P, numbers: { checks: P, found: P, gaps: P, every: P }, did: [{ day: P, code: P }], next: P }], older: P },
});

/** A number the picture draws, beside the text a player reads. */
const DRAWN = Object.freeze({ value: P, text: P });
/**
 * The plan page's picture (its session 2, 3.2): what "Play the pattern", its chart and the page's Technical tab draw and
 * read, field by field. Four parts of the picture are not named, so none reaches an invited player: the versions of our
 * rules, our own name of the rule family, a step's numbers apart from its sentence (the sentence holds each), and the slot of
 * the usual range, which is empty until its rule is set. A field added to the picture reaches no player until it is named.
 */
const PICTURE = Object.freeze({
  state: P, reason: P, night: P, answerWord: P, pattern: P, title: P, through: P, sameDayBreakout: P, line: P,
  candles: { restated: P, splits: [{ date: P, ratio: P, text: P }], days: [{ date: P, open: P, high: P, low: P, close: P, volume: P }] },
  averages: [{ date: P, sma20: P, sma50: P }],
  latest: { close: DRAWN, sma20: DRAWN, sma50: DRAWN },
  levels: {
    high20: { ...DRAWN, day: P }, low20: { ...DRAWN, day: P }, extensionLimit: { ...DRAWN, why: P }, stop: { ...DRAWN, why: P }, target: { ...DRAWN, why: P },
  },
  tiles: { stop: P, target: P, ratio: P },
  counts: { closesUnderSma50: { count: P, of: P }, low3: { ...DRAWN, day: P, why: P } },
  fund: {
    symbol: P, closes: [{ date: P, close: P }], base: { date: P, close: P }, restated: P,
    moves: { from: P, to: P, stock: DRAWN, fund: DRAWN, why: P }, why: P,
  },
  steps: [{ number: P, check: P, heading: P, holds: P, why: P, day: P, line: P }],
  plan: {
    wrongIf: { level: P, text: P, direction: P, setOn: P, why: P }, wrongIfDate: { date: P, why: P },
    nextCheck: { date: P, why: P }, nextReport: { date: P, symbol: P, why: P },
  },
  bands: { support: [{ low: P, high: P, lowText: P, highText: P }], resistance: [{ low: P, high: P, lowText: P, highText: P }], why: P },
  case: { foundOn: P, filled: P, daysRun: P },
  labels: [P],
});

/** A number of the replay: as the picture draws one, and why there is none. A level of it: against tonight's close, and how far. */
const DRAWN_OR_WHY = Object.freeze({ ...DRAWN, why: P });
const HURDLE = Object.freeze({ code: P, value: P, text: P, away: P });
/**
 * The replay of a followed plan's pattern (monitoring in tabs, the server half, Part E; the picture's own replay.js): the
 * plan page's picture of the night the plan came in, cut as any picture is; the days since; tonight's numbers and levels.
 */
const PATTERN_REPLAY = Object.freeze({
  version: P,
  then: { night: P, picture: PICTURE, why: P },
  since: { from: P, through: P, restated: P, splits: [{ date: P, ratio: P, text: P }], days: [{ date: P, open: P, high: P, low: P, close: P, volume: P }], why: P },
  now: { night: P, close: DRAWN_OR_WHY, sma20: DRAWN_OR_WHY, sma50: DRAWN_OR_WHY, sma50_5ago: DRAWN_OR_WHY, high20: DRAWN_OR_WHY, stop: DRAWN_OR_WHY, target: DRAWN_OR_WHY },
  hurdles: [HURDLE], below: [HURDLE], passed: [HURDLE],
  reportDay: P,
  labels: [P],
});

/** Every top-level key an invited player's answer may carry. */
export const PLAYER_ANSWER = Object.freeze({
  error: P,
  message: P,
  // the notice's words (title, paragraphs, button) are sent by the Plans tab's read only, and only when it is ready
  notice: { version: P, accepted: P, ready: P, title: P, paragraphs: [P], button: P },
  session: SESSION,
  record: RECORD,
  companies: COMPANIES,
  form: FORM,
  // a plan to choose: its plain lines beside its form, with the plain lines' switch on
  plain: PLAIN,
  next: P,
  quota: QUOTA,
  changed: { findings: P },
  replay: P,
  plan: PLAN,
  plans: [PLAN_ROW],
  following: P,
  max: P,
  open: [OPEN_ROW],
  run: RUN,
  busy: P,
  // the Plans tab's one read (the screens' contract v1.1, section 1)
  plansTab: P,
  pilot: P,
  runs: { usedToday: P, perDay: P },
  directionMax: P,
  offers: [{ id: P, text: P, why: P, footnote: P }],
  rows: [TAB_ROW],
  counts: { toChoose: P, following: P, max: P },
  blocked: { code: P, message: P },
  // the plan page's picture, or null and why; and the replay of a followed plan's pattern, asked for in its place
  picture: PICTURE,
  patternReplay: PATTERN_REPLAY,
  code: P,
  // the update panel (beta task 3.3), and what one of the player's answers came to (planUpdates/answer.js)
  panel: PANEL,
  done: { op: P, saved: P, replay: P, request: P, allowedFrom: P, allowedFromWords: P },
});

const DROP = Symbol('drop');
const isLeaf = (v) => v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** `value` cut to `shape`: a key, an item or a leaf that the shape does not name, or that is not of its kind, is left out. */
export function pick(value, shape) {
  if (shape === P) return isLeaf(value) ? value : DROP;
  if (value === null) return null;
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) return DROP;
    const out = [];
    for (const item of value) {
      const kept = pick(item, shape[0]);
      if (kept !== DROP) out.push(kept);
    }
    return out;
  }
  if (!isRecord(value)) return DROP;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (!Object.hasOwn(shape, k)) continue;
    const kept = pick(v, shape[k]);
    if (kept !== DROP) out[k] = kept;
  }
  return out;
}

/** An invited player's answer: the body cut to PLAYER_ANSWER (an answer that is not an object becomes an empty one). */
export function playerAnswerOf(body) {
  const out = pick(body, PLAYER_ANSWER);
  return isRecord(out) ? out : {};
}

/**
 * The response an invited player's request writes to: `status` and `setHeader` as the real one; `json` sends the body
 * cut to PLAYER_ANSWER. Every answer the route gives, the error answers included, goes through it.
 */
export function playerResponseOf(res) {
  const out = {
    status(code) { res.status(code); return out; },
    setHeader(name, value) { res.setHeader(name, value); return out; },
    json(body) { return res.json(playerAnswerOf(body)); },
  };
  return out;
}
