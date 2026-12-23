// src/services/directionPlansService.js
//
// The Plans tab (the Command Center's fifth tab) — ITS CLIENT for the research route, api/forge/shared-research.js, and the one
// place that knows the shape of the server's answers. Session 1 makes two requests, each through fetchWithAuth:
//   - the tab's ONE read (readDirectionPlans): who the player is (`plansTab`, `pilot`), the notice, the day's runs, the offered
//     directions, the run and the board's rows;
//   - the notice's acceptance (acceptPlansNotice), the route's existing `notice` action. It never starts a run.
//
// It is a small client of its own, beside sharedResearchService.js, so that service's pinned list of importers does not move
// (src/components/SharedResearch/sharedResearch.boundary.test.js). Its one importer is src/hooks/useHubPlans.js.
//
// Every call RESOLVES, never throws:
//   { ok: true, view }                       a read the tab can draw (plansViewOf below)
//   { ok: true, notice }                     an acceptance the server took
//   { ok: false, off: true }                 404: this player is not admitted. Never asked again until the app is loaded again
//   { ok: false, network: true }             no answer arrived (the connection, or this client's own timeout)
//   { ok: false, message }                   the server refused or failed; `message` is its own line, or null
//
// THE ANSWER IS READ FIELD BY FIELD: only the agreed fields are taken, each checked for its type, so an answer with a field
// missing, extra or of another type draws less and never throws. Nothing here writes a word, counts, or works out a fact: every
// line, level, count and percent is the server's.

import { fetchWithAuth } from '../utils/fetchWithAuth';

export const DIRECTION_PLANS_ROUTE = '/api/forge/shared-research';
/** The tab's read. The address is the server build's to confirm; it is written here and nowhere else. */
export const DIRECTION_PLANS_READ = `${DIRECTION_PLANS_ROUTE}?list=plans`;
/** The client gives up after this long: the route's maxDuration is 30 s. */
export const CLIENT_TIMEOUT_MS = 35_000;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' && v.trim().length > 0 ? v : null);
const whole = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
const number = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const oneOf = (list, v) => (list.includes(v) ? v : null);
const listOf = (v, one) => (Array.isArray(v) ? v.map(one).filter((x) => x !== null) : []);

const EVIDENCE_LEVELS = ['thin', 'supported', 'well'];
const SPAN_GROUPS = ['short', 'medium', 'longer'];
const LEADS = ['research', 'archetype'];
const RUN_STATES = ['reading', 'finding', 'filling', 'done'];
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

const offerOf = (v) => (isObject(v) && text(v.id) && text(v.text) ? { id: v.id, text: v.text, why: text(v.why) } : null);

const namedOf = (v) => ({ symbol: text(v.symbol), name: text(v.name) });

function formOf(v) {
  const state = isObject(v) ? oneOf(FORM_STATES, v.state) : null;
  if (state === null || !text(v.sessionId) || !text(v.symbol)) return null;
  const parts = listOf(v.parts, (p) => (isObject(p) && oneOf(PART_KEYS, p.key) && oneOf(PART_STATES, p.state) ? { key: p.key, state: p.state } : null));
  return { sessionId: v.sessionId, ...namedOf(v), state, parts, line: text(v.line) };
}

function runOf(v) {
  const state = isObject(v) ? oneOf(RUN_STATES, v.state) : null;
  if (state === null || !text(v.runId)) return null;
  return {
    runId: v.runId,
    direction: text(v.direction),
    state,
    startedAt: text(v.startedAt),
    endedAt: text(v.endedAt),
    movedAt: text(v.movedAt),
    // Only a plain `true` may tell a player they can leave.
    finishesAlone: v.finishesAlone === true,
    forms: listOf(v.forms, formOf),
    leftOut: listOf(v.leftOut, (l) => (isObject(l) && (text(l.name) || text(l.symbol)) ? { ...namedOf(l), line: text(l.line) } : null)),
    finished: whole(v.finished),
    message: text(v.message),
  };
}

/** The level is never drawn without its counts, so a level that arrives without them is not taken at all. */
function evidenceOf(v) {
  const level = isObject(v) ? oneOf(EVIDENCE_LEVELS, v.level) : null;
  return level && text(v.words) && text(v.counts) ? { level, words: v.words, counts: v.counts } : null;
}

const spanOf = (v) => (isObject(v) && oneOf(SPAN_GROUPS, v.group) && text(v.words) ? { group: v.group, words: v.words } : null);
const riskOf = (v) => (isObject(v) && text(v.word) ? { word: v.word, usualMove: text(v.usualMove) } : null);
const testOf = (v) => (isObject(v) && text(v.line) ? { line: v.line, percent: number(v.percent) } : null);
const archetypeOf = (v) => (isObject(v) && text(v.name) ? { name: v.name, words: text(v.words) } : null);
const healthOf = (v) => (isObject(v) && text(v.words) ? { state: text(v.state), words: v.words } : null);
const lastLineOf = (v) => (isObject(v) && text(v.text) ? { day: text(v.day), text: v.text } : null);

/** An index of up to 30 points that starts at 100. Never a price; anything else is no path at all. */
function pathOf(v) {
  if (!Array.isArray(v) || v.length < 2 || v.length > 30) return null;
  return v.every((n) => number(n) !== null && n > 0) && v[0] === 100 ? [...v] : null;
}

/** One board row, or null for a row that cannot be opened (no id for its kind) or named (no symbol). */
function rowOf(v) {
  if (!isObject(v) || !text(v.symbol)) return null;
  const choose = v.kind === 'choose' && text(v.sessionId) !== null;
  const followed = v.kind === 'followed' && text(v.planId) !== null && whole(v.rev) !== null;
  if (!choose && !followed) return null;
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
    answerBy: text(v.answerBy),
    archetype: archetypeOf(v.archetype),
    direction: text(v.direction),
    path: pathOf(v.path),
    leaves: text(v.leaves),
    isNew: v.isNew === true,
    health: followed ? healthOf(v.health) : null,
    lastLine: followed ? lastLineOf(v.lastLine) : null,
    ended: text(v.ended),
  };
}

function runsOf(v) {
  const usedToday = isObject(v) ? whole(v.usedToday) : null;
  const perDay = isObject(v) ? whole(v.perDay) : null;
  return usedToday === null || perDay === null ? null : { usedToday, perDay };
}

const countsOf = (v) => (isObject(v) ? { toChoose: whole(v.toChoose), following: whole(v.following), max: whole(v.max) } : { toChoose: null, following: null, max: null });
const blockedOf = (v) => (isObject(v) && text(v.message) ? { code: text(v.code), message: v.message } : null);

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

async function call(url, init) {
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
    if (res.status === 404) return { ok: false, off: true };
    if (res.ok !== true || !isObject(body)) return { ok: false, message: text(body?.message) };
    return { ok: true, body };
  } catch {
    return { ok: false, network: true };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** The tab's one read. */
export async function readDirectionPlans() {
  const out = await call(DIRECTION_PLANS_READ, { method: 'GET' });
  return out.ok ? { ok: true, view: plansViewOf(out.body) } : out;
}

/** The player accepts the notice, in the version they were shown. The server refuses any other version. */
export async function acceptPlansNotice({ version }) {
  const out = await call(DIRECTION_PLANS_ROUTE, { method: 'POST', body: JSON.stringify({ action: 'notice', op: 'accept', version }) });
  if (!out.ok) return out;
  const accepted = isObject(out.body.notice) && out.body.notice.accepted === true ? whole(out.body.notice.version) : null;
  return accepted === null ? { ok: false, message: null } : { ok: true, notice: { version: accepted } };
}
