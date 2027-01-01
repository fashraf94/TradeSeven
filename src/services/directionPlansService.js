// src/services/directionPlansService.js
//
// The Plans tab (the Command Center's fifth tab) — ITS CLIENT for the research route, api/forge/shared-research.js, and the one
// place that knows the shape of the server's answers and the names in them. Every request goes through fetchWithAuth:
//   - the tab's ONE read (readDirectionPlans): who the player is (`plansTab`, `pilot`), the notice, the day's runs, the offered
//     directions, the run and the board's rows;
//   - the notice's acceptance (acceptPlansNotice), the route's existing `notice` action. It never starts a run;
//   - THE RUN (session 2): its start, the advance that moves it one step, and its own light read;
//   - ONE PLAN (session 2): the saved facts of a plan to choose (its research session) or of a followed one (its plan file), Follow
//     and Stop. These are reads and actions the route has had since the plan file's build;
//   - ONE PLAN'S CHART (the plan page, session 2): the picture of the plan's stock, asked for by the plan's id;
//   - ONE FOLLOWED PLAN'S MONITORING (the monitoring tabs): its panel, the player's four answers to it, and the replay of its pattern.
//
// It is a small client of its own, beside sharedResearchService.js, so that service's pinned list of importers does not move
// (src/components/SharedResearch/sharedResearch.boundary.test.js). Its one importer is src/hooks/useHubPlans.js.
//
// Every call RESOLVES, never throws:
//   { ok: true, … }                          what the call is for: `view`, `notice`, `run` (with `busy` or `replay`), `page`, `panel`
//                                            (with `done`, what an answer did), or `picture` and `replay` (null when there is none,
//                                            with the server's `code` for why)
//   { ok: false, off: true }                 the gate's own 404: this player is not admitted. Never asked again until the app is
//                                            loaded again. A 404 that names a missing run, session or plan is a refusal, not this
//   { ok: false, network: true }             no answer arrived (the connection, or this client's own timeout)
//   { ok: false, message, code, … }          the server refused or failed; `message` is its own line, or null. With it, when they
//                                            are there: `run` (the one already in flight), `page` (the plan as it is now),
//                                            `waitMs` (too many requests: how long until the next), and `unsure` (a failure that
//                                            does not say whether the request was taken)
//
// THE ANSWER IS READ FIELD BY FIELD: only the agreed fields are taken, each checked for its type, so an answer with a field
// missing, extra or of another type draws less and never throws. Nothing here writes a word, counts, or works out a fact: every
// line, level, count and percent is the server's. A price is never taken (the founder's own answers are not cut by the server), with one
// exception: the picture, which is prices. It is taken whole or not at all: each part the page draws is checked for its type (chartShape below), and
// a picture that does not hold them is a failed read, never half a chart. The panel's prices are taken the same way, a part at a time (partsOfPanel
// below): a part that is not made as the screens draw it says that it could not be read, never that there is nothing.

import { fetchWithAuth } from '../utils/fetchWithAuth';

export const DIRECTION_PLANS_ROUTE = '/api/forge/shared-research';
/** The tab's read. The address is the server build's to confirm; it is written here and nowhere else. */
export const DIRECTION_PLANS_READ = `${DIRECTION_PLANS_ROUTE}?list=plans`;
/** The client gives up after this long: the route's maxDuration is 30 s. */
export const CLIENT_TIMEOUT_MS = 35_000;
/** Too many requests in the minute (429 `rate_limited`), with no word on how long: this long. The longest wait it may ask for: a minute. */
export const RATE_WAIT_MS = 5_000;
const RATE_WAIT_MOST_MS = 60_000;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' && v.trim().length > 0 ? v : null);
const whole = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
const number = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const oneOf = (list, v) => (list.includes(v) ? v : null);
const listOf = (v, one) => (Array.isArray(v) ? v.map(one).filter((x) => x !== null) : []);

const EVIDENCE_LEVELS = ['thin', 'supported', 'well'];
const SPAN_GROUPS = ['short', 'medium', 'longer', 'none'];
const LEADS = ['research', 'archetype'];
const RUN_STATES = ['reading', 'finding', 'filling', 'done', 'stopped'];
const RUN_OVER = ['done', 'stopped'];
/** How a run that is over ended, by the server's short code (api/_utils/directionPlans/run.js RUN_ENDINGS). */
const RUN_ENDINGS = ['all_finished', 'some_finished', 'nothing_verified', 'none_finished', 'no_company', 'not_researchable', 'first_look_failed', 'closed', 'no_plan', 'month', 'week'];
/** Where a thought can come from (api/_utils/directionPlans/startedFrom.js); each has its own words in hub/hubCopy.js. */
const STARTED_FROM_PLACES = ['x', 'news', 'youtube', 'reddit', 'tiktok', 'own_words'];
const CAME_FROM_KINDS = ['offered', 'thought', 'area', 'company'];
const FORM_STATES = ['running', 'finished', 'not_finished'];
const PART_KEYS = ['question', 'fact', 'wrongIf', 'peers', 'nextCheck'];
const PART_STATES = ['filled', 'not_verified'];

function noticeOf(v) {
  const version = isObject(v) ? whole(v.version) : null;
  if (version === null) return null;
  const paragraphs = listOf(v.paragraphs, text);
  const words = { title: text(v.title), paragraphs, button: text(v.button) };
  return {
    version,
    accepted: v.accepted === true,
    // Ready only with every word the sheet needs: a notice is never shown half written.
    ready: v.ready === true && words.title !== null && paragraphs.length > 0 && paragraphs.length === v.paragraphs.length && words.button !== null,
    ...words,
  };
}

/** An offered direction. A footnote belongs to its reason line: one that comes without a line is none. */
const offerOf = (v) => (isObject(v) && text(v.id) && text(v.text) ? { id: v.id, text: v.text, why: text(v.why), ...(text(v.why) && text(v.footnote) ? { footnote: v.footnote } : {}) } : null);

const namedOf = (v) => ({ symbol: text(v.symbol), name: text(v.name) });
/** A company a run found and made no plan for, with the text a tap on it puts in the direction box. One that comes without any of the three is not taken. */
const foundCompanyOf = (v) => (isObject(v) && text(v.symbol) && text(v.name) && text(v.write) ? { symbol: v.symbol, name: v.name, write: v.write } : null);

/** Where a direction started: a place the screen has words for, with the player's own; anything else is none. */
const startedFromOf = (v) => (isObject(v) && oneOf(STARTED_FROM_PLACES, v.place) && text(v.thought) ? { place: v.place, thought: v.thought } : null);

/**
 * Where a plan came from, by the server's code (api/_utils/directionPlans/row.js CAME_FROM_KINDS), with the offered direction's id when one
 * started it. The screen picks the sentence a plan opens with by it (hub/planBoardModel.js openingOf); a code it does not know is none.
 */
const cameFromOf = (v) => (isObject(v) && oneOf(CAME_FROM_KINDS, v.kind) ? { kind: v.kind, offerId: text(v.offerId) } : null);

function formOf(v) {
  const state = isObject(v) ? oneOf(FORM_STATES, v.state) : null;
  if (state === null || !text(v.sessionId) || !text(v.symbol)) return null;
  const parts = listOf(v.parts, (p) => (isObject(p) && oneOf(PART_KEYS, p.key) && oneOf(PART_STATES, p.state) ? { key: p.key, state: p.state } : null));
  return { sessionId: v.sessionId, ...namedOf(v), state, parts, line: text(v.line) };
}

/** The run cannot go on: every plan of it has ended, or the server stopped it. */
export const runOver = (run) => RUN_OVER.includes(run?.state);

function runOf(v) {
  const state = isObject(v) ? oneOf(RUN_STATES, v.state) : null;
  if (state === null || !text(v.runId)) return null;
  const named = listOf(v.named, foundCompanyOf);
  return {
    runId: v.runId,
    direction: text(v.direction),
    startedFrom: startedFromOf(v.startedFrom),
    state,
    startedAt: text(v.startedAt),
    endedAt: text(v.endedAt),
    movedAt: text(v.movedAt),
    // Only a plain `true` may tell a player they can leave.
    finishesAlone: v.finishesAlone === true,
    forms: listOf(v.forms, formOf),
    leftOut: listOf(v.leftOut, (l) => (isObject(l) && (text(l.name) || text(l.symbol)) ? { ...namedOf(l), line: text(l.line) } : null)),
    finished: whole(v.finished),
    ending: oneOf(RUN_ENDINGS, v.ending),
    message: text(v.message),
    ...(named.length > 0 ? { named } : {}),
  };
}

/** The level is never drawn without its counts, so a level that arrives without them is not taken at all. */
function evidenceOf(v) {
  const level = isObject(v) ? oneOf(EVIDENCE_LEVELS, v.level) : null;
  return level && text(v.words) && text(v.counts) ? { level, words: v.words, counts: v.counts } : null;
}

// How long to follow the plan: the server's line, and the sentence its own page adds behind it (`why`; a card shows the line alone).
const spanOf = (v) => (isObject(v) && oneOf(SPAN_GROUPS, v.group) && text(v.words) ? { group: v.group, words: v.words, why: text(v.why) } : null);
const riskOf = (v) => (isObject(v) && text(v.word) ? { word: v.word, usualMove: text(v.usualMove) } : null);
const testOf = (v) => (isObject(v) && text(v.line) ? { line: v.line, percent: number(v.percent) } : null);
// Plain plan ideas, Part B. The server sends a plain line only with its own switch on, and only one it checked and may show; this file reads no
// switch. A row's plain test says which of the two cases it is: the clause keeps every number and day of the stored test, or leaves one out.
const PLAIN_TEST_CASES = ['keeps_all', 'leaves_one_out'];
const plainTestOf = (v) => (isObject(v) && text(v.clause) && oneOf(PLAIN_TEST_CASES, v.case) ? { clause: v.clause, case: v.case } : null);
/** A plan's two plain lines, each only when it is there; null when neither is. */
function plainOf(v) {
  const test = isObject(v) ? plainTestOf(v.test) : null;
  const question = isObject(v) && isObject(v.question) && text(v.question.line) ? { line: v.question.line } : null;
  return test || question ? { test, question } : null;
}
const archetypeOf = (v) => (isObject(v) && text(v.name) ? { name: v.name, words: text(v.words) } : null);
const healthOf = (v) => (isObject(v) && text(v.words) ? { state: text(v.state), words: v.words } : null);
const lastLineOf = (v) => (isObject(v) && text(v.text) ? { day: text(v.day), text: v.text } : null);

/** What a followed plan's last check did (api/_utils/planUpdates/model.js CHECK_STATES). */
const CHECK_CODES = ['not_checked', 'quiet', 'read_through', 'strained', 'gap', 'ended'];
/** The last check and the next: a row and its opened panel hold the same one. No code is a state that could not be read; no `next`, that no check is set. */
function checkOf(v) {
  if (!isObject(v)) return null;
  const next = isObject(v.next) ? { day: dayOf(v.next.day), words: text(v.next.words), due: v.next.due === true } : null;
  return { code: oneOf(CHECK_CODES, v.code), day: dayOf(v.day), words: text(v.words), next, on: v.on === true };
}

/** An index of up to 30 points that starts at 100. Never a price; anything else is no path at all. */
function pathOf(v) {
  if (!Array.isArray(v) || v.length < 2 || v.length > 30) return null;
  return v.every((n) => number(n) !== null && n > 0) && v[0] === 100 ? [...v] : null;
}

/** The read's answers, and the reasons there is none (api/_utils/planUpdates/panel.js ROW_PATTERN_ANSWERS and ROW_PATTERN_WHY). */
const PATTERN_ANSWERS = ['found', 'waiting', 'nothing_yet', 'not_judged'];
const PATTERN_WHYS = ['no_archetype', 'no_pattern', 'no_read'];
/**
 * What the archetype's pattern is doing on a followed plan's stock (the server sends it only while its switch is on): the id of the archetype the
 * read was made by, and either the read's answer with the night it is for, or why there is no answer. Exactly one of the two: anything else is
 * no piece at all, and the row is drawn as a row that was sent none.
 */
function patternOf(v) {
  if (!isObject(v)) return null;
  const answer = oneOf(PATTERN_ANSWERS, v.answer);
  const why = oneOf(PATTERN_WHYS, v.why);
  if ((answer === null) === (why === null)) return null;
  return { archetype: text(v.archetype), answer, night: answer === null ? null : dayOf(v.night), nightWords: answer === null ? null : text(v.nightWords), why };
}

/** One board row, or null for a row that cannot be opened (no id for its kind) or named (no symbol). */
function rowOf(v) {
  if (!isObject(v) || !text(v.symbol)) return null;
  const choose = v.kind === 'choose' && text(v.sessionId) !== null;
  const followed = v.kind === 'followed' && text(v.planId) !== null && whole(v.rev) !== null;
  if (!choose && !followed) return null;
  const plainTest = plainTestOf(v.plainTest);
  const pattern = followed ? patternOf(v.pattern) : null;
  return {
    kind: v.kind,
    ...(choose ? { sessionId: v.sessionId } : { planId: v.planId, rev: v.rev }),
    lead: oneOf(LEADS, v.lead) ?? 'research',
    ...namedOf(v),
    idea: text(v.idea),
    evidence: evidenceOf(v.evidence),
    span: spanOf(v.span),
    risk: riskOf(v.risk),
    test: testOf(v.test),
    // The plan's test in plain words, only on a row that was sent one: a row without it is today's row, key for key.
    ...(plainTest ? { plainTest } : {}),
    answerBy: text(v.answerBy),
    // The next check's day itself. The server leaves out one that has passed, so nothing here compares it with today.
    checkDay: dayOf(v.checkDay),
    // The same day in the server's words ("Next check Wed Jan 6"), said once on the card and at the top of the page.
    checkLine: text(v.checkLine),
    archetype: archetypeOf(v.archetype),
    direction: text(v.direction),
    startedFrom: startedFromOf(v.startedFrom),
    // What the sentence a plan opens with is made from: where the plan came from, and the company's own "sells" line.
    cameFrom: cameFromOf(v.cameFrom),
    sells: text(v.sells),
    path: pathOf(v.path),
    leaves: text(v.leaves),
    isNew: v.isNew === true,
    health: followed ? healthOf(v.health) : null,
    lastLine: followed ? lastLineOf(v.lastLine) : null,
    check: followed ? checkOf(v.check) : null,
    ended: text(v.ended),
    // The pattern's state, only on a followed row that was sent one: a row without it is today's row, key for key.
    ...(pattern ? { pattern } : {}),
  };
}

function runsOf(v) {
  const usedToday = isObject(v) ? whole(v.usedToday) : null;
  const perDay = isObject(v) ? whole(v.perDay) : null;
  return usedToday === null || perDay === null ? null : { usedToday, perDay };
}

const countsOf = (v) => (isObject(v) ? { toChoose: whole(v.toChoose), following: whole(v.following), max: whole(v.max) } : { toChoose: null, following: null, max: null });
const blockedOf = (v) => (isObject(v) && text(v.message) ? { code: text(v.code), message: v.message } : null);

// ── one plan: its saved facts ─────────────────────────────────────────────────

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayOf = (v) => (typeof v === 'string' && DAY.test(v.slice(0, 10)) ? v.slice(0, 10) : null);

/** A web address a player may open, or null: a source's link, never anything else. */
function linkOf(v) {
  if (typeof v !== 'string') return null;
  try {
    const url = new URL(v);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * The five parts of a research form as they were saved, each only when the server says it is filled; its line on what has to be true, only
 * when a source showed it; and what each company it looked at sells, the plan's own first. The form also holds prices, codes and reasons:
 * none is taken.
 */
function savedOf(form) {
  const fields = isObject(form?.fields) ? form.fields : {};
  const filled = (key) => (isObject(fields[key]) && fields[key].state === 'filled' ? fields[key] : null);
  const fact = filled('fact');
  const next = filled('nextCheck');
  const shown = isObject(form?.premise) && form.premise.state === 'shown' && text(form.premise.line) ? form.premise : null;
  const sells = listOf(form?.candidates, (c) => (isObject(c) && (text(c.name) || text(c.symbol)) && text(c.sells) ? { ...namedOf(c), sells: c.sells } : null));
  const own = (c) => c.symbol !== null && c.symbol === text(form?.choice?.symbol);
  return {
    question: text(filled('question')?.text),
    isTrue: shown ? { text: shown.line, day: dayOf(shown.date) } : null,
    sells: [...sells.filter(own), ...sells.filter((c) => !own(c))],
    fact: fact && text(fact.text) ? { text: fact.text, link: linkOf(fact.url), day: dayOf(fact.publishedDate) } : null,
    wrongIf: text(filled('wrongIf')?.text),
    peers: listOf(filled('peers')?.items, (p) => (isObject(p) && (text(p.name) || text(p.symbol)) ? { ...namedOf(p), why: text(p.why) } : null)),
    nextCheck: next && (dayOf(next.date) || text(next.what)) ? { day: dayOf(next.date), what: text(next.what) } : null,
  };
}

/** One source behind a plan: what it says, where, its day, and the stock it is about. Without words or a web address it is none. */
const sourceOf = (said, url, day, symbol) => (text(said) && linkOf(url) ? { text: said, link: linkOf(url), day: dayOf(day), symbol: text(symbol) } : null);
/** Of a research session's findings, the ones a search showed: none that was only inferred or is not verified. */
const foundOf = (f) => (isObject(f) && f.status === 'verified' && f.kind !== 'inference' ? sourceOf(f.fact, f.source?.url, f.asOf, f.symbol) : null);
/** What a followed plan knows of its stock. */
const knownOf = (k) => (isObject(k) ? sourceOf(k.text, k.source?.url, k.source?.publishedDate, k.symbol) : null);

/** A plan to choose, from its research session's read (`GET ?sessionId=`), or null when it holds no chosen stock. */
function choosePageOf(body, sessionId) {
  const form = isObject(body.form) ? body.form : null;
  const choice = isObject(form?.choice) ? form.choice : null;
  if (!text(choice?.symbol)) return null;
  const plain = plainOf(body.plain);
  return { kind: 'choose', id: sessionId, rev: null, following: false, ...namedOf(choice), saved: savedOf(form), ...(plain ? { plain } : {}), sources: listOf(body.record?.findings, foundOf), story: [] };
}

/** A plan the player follows, or followed (the `plan` of a read, a save or a stop), or null. Its next check is the plan's own. */
function planPageOf(plan) {
  if (!isObject(plan) || !text(plan.planId) || whole(plan.rev) === null || !isObject(plan.choice) || !text(plan.choice.symbol)) return null;
  const saved = savedOf(plan.research);
  const next = isObject(plan.nextCheck) ? { day: dayOf(plan.nextCheck.date), what: text(plan.nextCheck.what) } : null;
  const plain = plainOf(plan.plain);
  return {
    kind: 'followed', id: plan.planId, rev: plan.rev, following: plan.status === 'following', ...namedOf(plan.choice),
    saved: { ...saved, nextCheck: next && (next.day || next.what) ? next : saved.nextCheck },
    ...(plain ? { plain } : {}),
    sources: listOf(plan.known, knownOf),
    story: listOf(plan.story, (l) => (isObject(l) && text(l.text) ? { day: dayOf(l.day), text: l.text } : null)),
  };
}

/** The tab's read, as the hub draws it. Pure. */
export function plansViewOf(body) {
  const b = isObject(body) ? body : {};
  return {
    plansTab: b.plansTab === true,
    pilot: b.pilot === true,
    notice: noticeOf(b.notice),
    runs: runsOf(b.runs),
    directionMax: whole(b.directionMax),
    offers: listOf(b.offers, offerOf),
    run: runOf(b.run),
    rows: listOf(b.rows, rowOf),
    counts: countsOf(b.counts),
    blocked: blockedOf(b.blocked),
  };
}

/** How long a 429 asks us to wait: its header, or the per-address limiter's own field; never under the shortest wait, never over a minute. */
function waitOf(res, body) {
  const s = Number(res.headers?.get?.('Retry-After') ?? body?.retryAfter);
  return Math.min(RATE_WAIT_MOST_MS, Math.max(RATE_WAIT_MS, Number.isFinite(s) && s > 0 ? s * 1000 : 0));
}

/** A refusal or a failure, as the hub reads it (the header's list). */
function refusalOf(res, body) {
  const code = text(body?.error);
  const run = runOf(body?.run);
  const page = planPageOf(body?.plan);
  return {
    ok: false,
    message: text(body?.message),
    code,
    ...(run ? { run } : {}),
    ...(page ? { page } : {}),
    // Too many requests in a minute (the route's limiter, or the address's, which sends `retryAfter`). The day's and the month's
    // refusals are 429s too, with codes of their own: those are the player's to read, not a wait.
    ...(res.status === 429 && (code === null || code === 'rate_limited' || Number.isFinite(body.retryAfter)) ? { waitMs: waitOf(res, body) } : {}),
    // Nobody wrote this answer (a platform page), or the server failed part way: the request may have been taken.
    ...(res.status >= 500 && (code === null || code === 'server_error') ? { unsure: true } : {}),
  };
}

/** @param {{ gateOnly?: boolean }} [p]  `gateOnly`: the route has 404s of its own here (a missing run or plan), so only the gate's is "not admitted" */
async function call(url, init, { gateOnly = false } = {}) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS) : null;
  try {
    const res = await fetchWithAuth(url, controller ? { ...init, signal: controller.signal } : init);
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null; // a non-JSON answer (a platform error page): the status still speaks
    }
    if (!isObject(body)) body = null;
    if (res.status === 404 && (!gateOnly || body?.error === 'disabled')) return { ok: false, off: true };
    if (res.ok !== true || body === null) return refusalOf(res, body ?? {});
    return { ok: true, body };
  } catch {
    return { ok: false, network: true };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const post = (body, how) => call(DIRECTION_PLANS_ROUTE, { method: 'POST', body: JSON.stringify(body) }, how);
/** An answer the server gave with a 200 that does not hold what was asked for. */
const EMPTY = Object.freeze({ ok: false, message: null, code: null, unsure: true });

/** The tab's one read. */
export async function readDirectionPlans() {
  const out = await call(DIRECTION_PLANS_READ, { method: 'GET' });
  return out.ok ? { ok: true, view: plansViewOf(out.body) } : out;
}

/** The player accepts the notice, in the version they were shown. The server refuses any other version. */
export async function acceptPlansNotice({ version }) {
  const out = await post({ action: 'notice', op: 'accept', version });
  if (!out.ok) return out;
  const accepted = isObject(out.body.notice) && out.body.notice.accepted === true ? whole(out.body.notice.version) : null;
  return accepted === null ? EMPTY : { ok: true, notice: { version: accepted } };
}

// ── the run ─────────────────────────────────────────────────────────────────

/** An id for one press of the button (the server's id shape: letters, digits, - and _). A retry of that press sends it again. */
export function newRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function runAnswerOf(out) {
  if (!out.ok) return out;
  const run = runOf(out.body.run);
  if (run === null) return EMPTY;
  return { ok: true, run, ...(out.body.busy === true ? { busy: true } : {}), ...(out.body.replay === true ? { replay: true } : {}) };
}

/**
 * Start a run from the player's own words, or from an offered direction's id in their place. `startedFrom`, when there is one, goes beside it:
 * `{ place, thought }`, where the thought came from and the thought in the player's words. It is never the direction, nor sent in its place.
 */
export async function startPlansRun({ requestId, text: words, offerId = null, startedFrom = null }) {
  return runAnswerOf(await post({ action: 'run', op: 'start', requestId, ...(offerId ? { offerId } : { text: words }), ...(startedFrom ? { startedFrom } : {}) }, { gateOnly: true }));
}

/** Move the run one step. The answer comes when the step has ended, or at once with `busy` when one is already running. */
export async function advancePlansRun({ runId }) {
  return runAnswerOf(await post({ action: 'run', op: 'advance', runId }, { gateOnly: true }));
}

/** The run alone: a light read that moves nothing. */
export async function readPlansRun({ runId }) {
  return runAnswerOf(await call(`${DIRECTION_PLANS_ROUTE}?runId=${encodeURIComponent(runId)}`, { method: 'GET' }, { gateOnly: true }));
}

// ── one plan ────────────────────────────────────────────────────────────────

const pageAnswerOf = (out) => {
  if (!out.ok) return out;
  const page = planPageOf(out.body.plan);
  return page === null ? EMPTY : { ok: true, page };
};

/** The saved facts of a plan to choose: its research session, read whole. */
export async function readPlanToChoose({ sessionId }) {
  const out = await call(`${DIRECTION_PLANS_ROUTE}?sessionId=${encodeURIComponent(sessionId)}`, { method: 'GET' }, { gateOnly: true });
  if (!out.ok) return out;
  const page = choosePageOf(out.body, sessionId);
  return page === null ? EMPTY : { ok: true, page };
}

/** A followed plan, as it is now. */
export async function readFollowedPlan({ planId }) {
  return pageAnswerOf(await post({ action: 'plan', op: 'read', planId }, { gateOnly: true }));
}

// ── the plan's chart ────────────────────────────────────────────────────────

const isNone = (v) => v === null || v === undefined;
const orNone = (shape) => (v) => isNone(v) || madeAs(shape, v);
const isText = (v) => typeof v === 'string';
const isNumber = (v) => number(v) !== null;
const isDay = (v) => typeof v === 'string' && DAY.test(v);
const isTrueOrFalse = (v) => typeof v === 'boolean';
/** Is `v` made as `shape` says: a check for one value, `[shape]` for a list, an object for its named parts? A part it does not name is let be. */
function madeAs(shape, v) {
  if (typeof shape === 'function') return shape(v);
  if (Array.isArray(shape)) return Array.isArray(v) && v.every((one) => madeAs(shape[0], one));
  return isObject(v) && Object.keys(shape).every((key) => madeAs(shape[key], v[key]));
}
/** A number the page draws: never one without the text a player reads. */
const isLevel = (v) => isObject(v) && (isNone(v.value) || (isNumber(v.value) && text(v.text) !== null));
/** One that was set on a day of its own. */
const isLevelOfADay = (v) => isLevel(v) && orNone(isDay)(v.day);
/** Every part of a picture that the page draws or reads. A function, not a table: with the switch off nothing of it stays in the app. */
const chartShape = () => ({
  night: isDay,
  ...Object.fromEntries(['answerWord', 'pattern', 'title', 'sameDayBreakout', 'line'].map((key) => [key, orNone(isText)])),
  candles: { splits: [{ date: isDay }], days: [{ date: isDay, open: isNumber, high: isNumber, low: isNumber, close: isNumber, volume: orNone(isNumber) }] },
  averages: [{ sma20: orNone(isNumber), sma50: orNone(isNumber) }],
  latest: { close: isLevel, sma20: isLevel, sma50: isLevel },
  levels: { stop: isLevel, target: isLevel, high20: isLevelOfADay, low20: isLevelOfADay },
  tiles: { stop: orNone(isText), target: orNone(isText), ratio: orNone(isText) },
  steps: [{ number: isNumber, heading: isText, holds: orNone(isTrueOrFalse), day: orNone(isDay), line: orNone(isText) }],
  plan: {
    wrongIf: { level: orNone(isNumber), text: orNone(isText) }, wrongIfDate: { date: orNone(isDay) }, nextReport: { date: orNone(isDay), symbol: orNone(isText) },
  },
  fund: orNone({ symbol: orNone(isText), closes: [{ date: isDay, close: isNumber }], base: orNone({ date: isDay, close: isNumber }), moves: orNone({ from: orNone(isDay), to: orNone(isDay) }) }),
  case: orNone({ foundOn: orNone(isDay) }),
  labels: [isText],
});

/** The picture as it was sent, or null for one the page cannot draw. A picture with no chart in it has only its state, its reason and its line. */
function pictureOf(v) {
  if (!isObject(v) || !text(v.state)) return null;
  if (isNone(v.candles)) return madeAs({ line: orNone(isText), reason: orNone(isText), labels: [isText] }, v) ? v : null;
  const { days } = isObject(v.candles) ? v.candles : {};
  // As many averages as days, and no more steps to play than there are.
  const whole = madeAs(chartShape(), v) && days.length > 0 && v.averages.length === days.length && (!v.pattern || (v.through >= 1 && v.through <= v.steps.length));
  return whole ? v : null;
}

/** The chart of one plan's stock, by the plan's id (a plan to choose has its session's). No picture is an answer too: `code` says why. */
export async function readPlanChart({ id }) {
  const out = await call(`${DIRECTION_PLANS_ROUTE}?picture=${encodeURIComponent(id)}`, { method: 'GET' }, { gateOnly: true });
  if (!out.ok) return out;
  const { picture: sent, code } = out.body;
  if (sent === null && text(code)) return { ok: true, picture: null, code };
  const picture = pictureOf(sent);
  return picture === null ? EMPTY : { ok: true, picture, code: null };
}

// ── one followed plan's monitoring ──────────────────────────────────────────

/** The four answers a player can give, and what became of an asked for check (api/_utils/planUpdates/model.js PANEL_OPS, REQUEST_STATES). */
const PANEL_OPS = ['keep', 'again', 'mark', 'stop'];
const REQUEST_STATES = ['sent', 'open', 'too_soon', 'off', 'ended'];

/** A line that was stored: never without its words. */
const isLine = (v) => isObject(v) && text(v.text) !== null;
/** What the screens draw from each part of the panel, as chartShape above: checks for one value, a list or an object's named parts. */
const panelShapes = () => {
  const [aText, aDay, aNumber, yesOrNo] = [isText, isDay, isNumber, isTrueOrFalse].map(orNone);
  const move = { symbol: aText, percent: isNumber, text: isText };
  return {
    update: {
      updateId: isText, night: aDay, words: aText, result: aText, current: isTrueOrFalse, early: isTrueOrFalse, line: orNone(isLine), was: orNone({ words: isText }), why: orNone([{ moveText: aText, day: aDay }]),
      priceTest: orNone({ line: aText }), read: orNone({ headlines: aNumber, headlinesCut: yesOrNo, priceNights: aNumber, reportCalendar: yesOrNo }), mark: aText, answers: [isText],
    },
    earlier: { items: [{ night: aDay, words: aText, line: orNone(isLine) }], more: isTrueOrFalse },
    parts: { premise: orNone({ state: isText, open: isTrueOrFalse }), link: orNone({ state: isText, open: isTrueOrFalse, sells: aText }) },
    price: { state: isText, from: isDay, through: isDay, throughWords: aText, stock: move, fund: orNone(move), series: [{ day: isDay, stock: aNumber, fund: aNumber }] },
    withheld: { state: isText, why: isText },
    scan: { state: isText, answer: aText, answerWord: aText, line: aText, why: aText, labels: orNone([isText]) },
    calendar: {
      from: isDay, to: isDay, reports: orNone({ by: aText, readOn: aDay, through: aDay }),
      days: [{ day: isDay, kind: isText, code: isText, symbol: aText, name: aText, relation: aText, timing: aText, expected: yesOrNo, afterCheck: yesOrNo }],
      noDate: [{ symbol: aText, name: aText, relation: aText, why: isText }],
    },
    pattern: { now: orNone({ night: isDay, held: aNumber, of: aNumber, step: orNone({ number: isNumber, heading: isText }) }), replay: isTrueOrFalse },
    sources: [{ site: isText, day: aDay, parts: [isText] }],
    notes: {
      weeks: [{ week: isDay, days: [aText], code: aText, numbers: { checks: isNumber, gaps: isNumber, every: isTrueOrFalse }, did: orNone([{ day: isDay, code: isText }]), next: aDay }],
      older: isTrueOrFalse,
    },
  };
};

/** The parts that are read on their own, each as it was sent; one that is not made as its shape says is one that could not be read. */
function partsOfPanel(v) {
  const shapes = panelShapes();
  const made = (name) => madeAs(shapes[name], v[name]);
  const price = () => (v.price?.state === 'withheld' ? madeAs(shapes.withheld, v.price) : made('price'));
  return {
    // An ended plan has neither; anything else that is not one was not read.
    price: v.price === null || price() ? v.price : { state: 'withheld', why: 'not_read' },
    scan: v.scan === null || made('scan') ? v.scan : { state: 'not_read' },
    parts: made('parts') ? v.parts : null,
    calendar: made('calendar') ? v.calendar : null,
    pattern: made('pattern') ? v.pattern : null,
    // An empty list is a plan for which no source counts.
    sources: made('sources') ? v.sources : null,
    notes: made('notes') ? v.notes : null,
  };
}

/**
 * One followed plan's panel (api/_utils/planUpdates/panel.js panelOf), or null for one the screens cannot stand on: no plan, no stock, or a
 * newest update that is not whole. `parts`, `calendar`, `pattern`, `sources` and `notes` are null when they could not be read; within `parts`, a
 * null is a part the plan does not have.
 */
function panelOf(v) {
  if (!isObject(v) || !text(v.planId) || whole(v.rev) === null || !text(v.symbol)) return null;
  const shapes = panelShapes();
  if (!isNone(v.update) && !madeAs(shapes.update, v.update)) return null;
  const ended = isObject(v.ended) ? { by: text(v.ended.by), reason: text(v.ended.reason), day: dayOf(v.ended.day), words: text(v.ended.words) } : null;
  const company = isObject(v.companyInfo) ? { name: text(v.companyInfo.name), industry: text(v.companyInfo.industry) } : null;
  const answerBy = isObject(v.test?.answerBy) ? { day: dayOf(v.test.answerBy.day), words: text(v.test.answerBy.words), passed: v.test.answerBy.passed === true } : null;
  const actions = isObject(v.actions) ? v.actions : {};
  return {
    planId: v.planId, rev: v.rev, ...namedOf(v), following: v.following === true, ended,
    check: checkOf(v.check), health: healthOf(v.health), head: text(v.head?.code), update: v.update ?? null,
    earlier: madeAs(shapes.earlier, v.earlier) ? v.earlier : null,
    test: text(v.test?.line) ? { line: v.test.line, answerBy: answerBy?.day ? answerBy : null } : null,
    level: oneOf(EVIDENCE_LEVELS, v.level), companyInfo: company,
    actions: { first: oneOf(PANEL_OPS, actions.first), ...Object.fromEntries(['keep', 'again', 'stop', 'mark', 'newIdea'].map((key) => [key, actions[key] === true])) },
    ...partsOfPanel(v),
  };
}

const panelAnswerOf = (out) => {
  if (!out.ok) return out;
  const panel = panelOf(out.body.panel);
  return panel === null ? EMPTY : { ok: true, panel };
};

/** One followed plan's panel, by the plan's id. */
export async function readPlanPanel({ planId }) {
  return panelAnswerOf(await call(`${DIRECTION_PLANS_ROUTE}?panel=${encodeURIComponent(planId)}`, { method: 'GET' }, { gateOnly: true }));
}

/**
 * One answer to the panel: `keep`, `again` (with the press's own `requestId`), `mark` (with `mark`) or `stop` (with the plan's `rev`). The panel
 * comes back as it is after it, with `done`: `request`, what became of an asked for check, and `allowedFrom`, the day the next may be asked.
 */
export async function answerPlanPanel({ op, planId, updateId = null, mark, rev, requestId }) {
  const own = { again: { requestId }, mark: { mark }, stop: { rev } }[op] ?? {};
  const out = await post({ action: 'panel', op, planId, ...(updateId === null ? {} : { updateId }), ...own }, { gateOnly: true });
  const answered = panelAnswerOf(out);
  if (!answered.ok) return answered;
  const done = isObject(out.body.done) ? out.body.done : {};
  return { ...answered, done: { op, request: oneOf(REQUEST_STATES, done.request), allowedFrom: text(done.allowedFromWords) } };
}

/** The levels a replay's third view can name, by the server's replay.js. One it does not know would leave a hole in the hurdles' order, so such a replay is none. */
const REPLAY_LEVELS = ['sma20', 'sma50', 'high20', 'target', 'stop'];
/** Every part of a replay that the screens draw or compare, beside its first night, which is a picture (pictureOf). */
const replayShape = () => {
  const levels = [{ code: (v) => REPLAY_LEVELS.includes(v), value: isNumber, text: isText, away: orNone(isText) }];
  return {
    then: { night: orNone(isDay), why: orNone(isText) },
    since: { days: orNone([{ date: isDay, open: isNumber, high: isNumber, low: isNumber, close: isNumber }]), why: orNone(isText) },
    now: { night: orNone(isDay), ...Object.fromEntries(['close', 'sma20', 'sma50', 'sma50_5ago', 'high20', 'stop', 'target'].map((key) => [key, isLevel])) },
    hurdles: levels, below: levels, passed: levels, reportDay: orNone(isDay), labels: [isText],
  };
};

/** The replay as it was sent, or null for one the screens cannot draw. */
function replayOf(v) {
  if (!madeAs(replayShape(), v)) return null;
  return isNone(v.then.picture) || (!isNone(v.then.picture.candles) && pictureOf(v.then.picture)) ? v : null;
}

/** The replay of the plan's pattern, by the plan's id. None is an answer too: `code` says why. */
export async function readPatternReplay({ planId }) {
  const out = await call(`${DIRECTION_PLANS_ROUTE}?picture=${encodeURIComponent(planId)}&replay=1`, { method: 'GET' }, { gateOnly: true });
  if (!out.ok) return out;
  const { patternReplay: sent, code } = out.body;
  if (sent === null && text(code)) return { ok: true, replay: null, code };
  const replay = replayOf(sent);
  return replay === null ? EMPTY : { ok: true, replay, code: null };
}

/** Follow a plan to choose. The plan's id is its session's. */
export async function followPlan({ sessionId }) {
  return pageAnswerOf(await post({ action: 'plan', op: 'save', sessionId }, { gateOnly: true }));
}

/** Stop following a plan, in the revision just read. */
export async function stopFollowingPlan({ planId, rev }) {
  return pageAnswerOf(await post({ action: 'plan', op: 'stop', planId, rev }, { gateOnly: true }));
}
