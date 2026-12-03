// scripts/experiments/weekly-check-replay/replay.mjs
//
// The weekly check, replayed over four past weeks (experiment prompt of 3 Dec 2026): THE INPUTS, THE TWO MODEL TASKS,
// THE REQUESTS. Pure: no store, no network, no model. Fixed before the first Exa request or model call.
//
// Reused, never copied: the Exa trial's request limits, evidence kinds, decision prompt, company names and "or" test
// (exa-decisions-trial/trial.mjs); round 2's machinery words and price-word screen (directions-paper-test-round2/
// counts.mjs); the desk's banned words and its fixed shadow brief (api/_utils/practiceField/agentConfig.js,
// agentPrompt.js shadowIdentity). New here: the dated weekly questions (the trial's say "in the last N days"), the
// seven-day windows, and the two tools.

import { shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { BANNED_AGENT_WORDS } from '../../../api/_utils/practiceField/agentConfig.js';
import { AGENT_TOOL_CHOICE } from '../../../api/_utils/practiceField/agentTool.js';
import { DECISION_PROMPT, EVIDENCE_CRITERIA, companyOf, clip, QUERY_EVENT_CHARS, DAY_MS } from '../exa-decisions-trial/trial.mjs';
import { MACHINERY_RE, MACHINERY_OTHER_RE, PRICE_WORDS_RE } from '../directions-paper-test-round2/counts.mjs';

export const WEEKS = 4;
export const PLANS = 10;
export const CONTROLS = 10;
export const TOP = 5;
export const REPEATS = 20;
export const EVENT_CHARS = 160;
export const LINE_CHARS = 160;
export const HIGHLIGHT_CHARS = 600;
export const CAP_REQUESTS = 120;
export const CAP_EXA_USD = 2;
export const CAP_CALLS = 160;
export const CAP_MODEL_USD = 4;
export const CALLS = Object.freeze(['against', 'for', 'nothing', 'cant_tell']);

// ── The ideas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const day = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null);

/**
 * Group A, one held idea: its slot, names (each a company name through GAME_COMPANY_NAMES), thesis as written (the
 * contract's `thesis.text`, contract.js:11), and entry
 * date — the session it was entered (`entry.sessionDate`), else the day it was admitted (`admittedAt`) for an idea not
 * yet entered. Nothing else of the record is kept (no id).
 */
export function heldIdeaOf(record, { id, book }) {
  const c = record?.contract ?? {};
  const symbols = Array.isArray(c.names) ? c.names.map(String) : [];
  const entered = day(record?.entry?.sessionDate);
  return {
    id, group: 'A', book, slot: c.slot ?? null, status: record?.status ?? null, desk: c.desk ?? null,
    symbols, companies: symbols.map((s) => companyOf(s)), thesis: typeof c.thesis?.text === 'string' ? c.thesis.text : '',
    entryDate: entered ?? day(record?.admittedAt), entered: entered !== null, changeMind: null,
  };
}

/**
 * Group B: arm B's picked plan, first run, for directions 1 to 10, in that order. `pick.index` is 0-based; an index
 * that is not a whole number naming one of the answer's plans (−1 included) gives no plan for that direction, counted.
 */
export function paperPlansOf(results) {
  const plans = [];
  const missing = [];
  for (let n = 1; n <= PLANS; n += 1) {
    const a = (results.answers ?? []).find((x) => x.arm === 'B' && x.n === n && x.rep === 1);
    const drafts = Array.isArray(a?.input?.drafts) ? a.input.drafts : [];
    const k = a?.input?.pick?.index;
    const d = Number.isInteger(k) && k >= 0 && k < drafts.length ? drafts[k] : null;
    if (!d) { missing.push(n); continue; }
    const symbols = Array.isArray(d.names) ? d.names.map(String) : [];
    plans.push({
      id: `B${String(n).padStart(2, '0')}`, group: 'B', direction: n, angle: d.angle ?? null, slot: d.slot ?? null,
      symbols, companies: symbols.map((s) => companyOf(s)), thesis: typeof d.thesis === 'string' ? d.thesis : '',
      changeMind: typeof d.wrongIfEvent === 'string' ? d.wrongIfEvent : null, entryDate: null, entered: false,
    });
  }
  return { plans, missing };
}

const namesText = (idea) => idea.symbols.map((s, i) => (idea.companies[i] && idea.companies[i] !== s ? `${s} (${idea.companies[i]})` : s)).join(', ');

// ── Step 1: one checkable event per idea ──────────────────────────────────────────────────────────────────────────────

export const EVENT_INSTRUCTION = [
  '## This task: one checkable event',
  'You are given one idea: its names and its thesis, and for some ideas the plan\'s own "would change our mind" line. Write the one event that, if it happened, would count against the idea, so that a news search can look for it each week.',
  '- One named actor does it: a company, a regulator, a government agency or a named group of customers.',
  '- One event only. Never two events joined by "or".',
  '- Something reported as news on the day it happens: an announcement, a decision, a filing, a contract, a ruling, a result.',
  '- Never a price, a share-price move or a price line.',
  `- At most ${EVENT_CHARS} characters.`,
  'Then the same event as a yes/no question, with no date in it.',
  'Call the tool once.',
].join('\n');

export function eventTool() {
  return {
    name: 'checkable_event',
    description: 'Submit the one event that would count against this idea. Call it exactly once.',
    input_schema: {
      type: 'object', additionalProperties: false, required: ['actor', 'event', 'question'],
      properties: {
        actor: { type: 'string', description: 'Who would do it: a named company, regulator, agency or group of customers.' },
        event: { type: 'string', description: `The one event, not two joined by "or", that would count against the idea. At most ${EVENT_CHARS} characters.` },
        question: { type: 'string', description: 'The same event as a yes/no question, with no date in it.' },
      },
    },
  };
}

/**
 * The desk's own tool choice (agentTool.js AGENT_TOOL_CHOICE: auto, one tool call at a time). A forced choice was refused by
 * this model (HTTP 400, "tool_choice: type tool and any are not supported for this model") on the run's first call; an
 * answer without the tool is counted as no answer through the tool.
 */
export const TOOL_CHOICE = Object.freeze({ ...AGENT_TOOL_CHOICE });

const systemOf = (instruction) => [{ type: 'text', text: `${shadowIdentity().text}\n\n${instruction}` }];

export function eventUserText(idea) {
  const out = ['The idea', `Names: ${namesText(idea)}`, `Thesis: ${idea.thesis}`];
  if (idea.changeMind) out.push(`The plan's "would change our mind" line: ${idea.changeMind}`);
  return out.join('\n');
}

export function eventRequest(idea) {
  const tool = eventTool();
  return { system: systemOf(EVENT_INSTRUCTION), messages: [{ role: 'user', content: eventUserText(idea) }], tools: [tool], tool_choice: { ...TOOL_CHOICE } };
}

/** The tool's input from a raw response, or why there is none. */
export function toolInputOf(response, name) {
  const blocks = Array.isArray(response?.content) ? response.content : [];
  const hit = blocks.find((b) => b?.type === 'tool_use' && b.name === name);
  return hit && hit.input && typeof hit.input === 'object' ? { ok: true, input: hit.input } : { ok: false, reason: 'no_tool_use' };
}

/** The "or" screen: a word list, not a parse. It fails on "or", "either" and "and/or" anywhere in the event. */
export const OR_SCREEN_RE = /\b(or|either)\b|and\/or/i;
/**
 * The price screen: a word list, not a judgement. Round 2's price words, plus price, prices, priced, a share or stock
 * moving, and line. Review fix F7 (after the run): sinks, sank, sunk, slumps, plummets, tanks and surges added as moves.
 */
export const EVENT_PRICE_RE = /\b(prices?|priced|lines?|(?:shares?|stock|stocks) (?:falls?|fell|drops?|dropped|rises?|rose|jumps?|jumped|slides?|slid|plunges?|plunged|soars?|soared|declines?|declined|gains?|gained|tumbles?|tumbled|rall(?:y|ies|ied)|sinks?|sank|sunk|slumps?|slumped|plummets?|plummeted|tanks?|tanked|surges?|surged))\b/i;
const MONTH = '(?:january|february|march|april|may|june|july|august|september|october|november|december)';
/**
 * A date in a question, by screen: a four-digit year, a quarter like Q3, or a month's name beside a day number or after
 * a time word (in, by, before, after, during, until, through, from, since, on, of, early, mid, late, end). Review fix F7
 * (after the run): a bare month's name no longer counts, so "may" and "march" as words are not dates.
 */
export const DATE_SCREEN_RE = new RegExp(`\\b(?:(?:in|by|before|after|during|until|till|through|from|since|on|of|early|mid|late|end)[\\s-]+${MONTH}|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}|(?:19|20)\\d{2}|q[1-4])\\b`, 'i');

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** §3's checks on one event. Each is a pass (true) or a fail; `pass` is all four. The question's date screen is beside them. */
export function checkEvent(input) {
  const event = str(input?.event);
  const checks = {
    actor: str(input?.actor).length > 0,
    one_event: event.length > 0 && !OR_SCREEN_RE.test(event),
    length: event.length > 0 && [...event].length <= EVENT_CHARS,
    no_price: event.length > 0 && !PRICE_WORDS_RE.test(event) && !EVENT_PRICE_RE.test(event),
  };
  return { checks, pass: Object.values(checks).every(Boolean), questionUndated: str(input?.question).length > 0 && !DATE_SCREEN_RE.test(str(input?.question)) };
}

// ── Step 2: the windows and the requests ─────────────────────────────────────────────────────────────────────────────

const WRITTEN = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
export const writtenDay = (ms) => WRITTEN.format(new Date(ms));

/**
 * Four windows of seven days, oldest first (weeks 1 to 4), the last ending at the run's start. Edges are instants;
 * the written first and last days are their UTC days (the last day is the day of the instant just before the end).
 */
export function weeksOf(startIso) {
  const end = Date.parse(startIso);
  return Array.from({ length: WEEKS }, (_, i) => {
    const hi = end - (WEEKS - 1 - i) * 7 * DAY_MS;
    const lo = hi - 7 * DAY_MS;
    return {
      week: i + 1, startPublishedDate: new Date(lo).toISOString(), endPublishedDate: new Date(hi).toISOString(),
      firstDay: writtenDay(lo), lastDay: writtenDay(hi - 1), lastDayIso: new Date(hi - 1).toISOString().slice(0, 10),
    };
  });
}

export const happenedText = (w, event) => `Between ${w.firstDay} and ${w.lastDay}, did this happen: ${event}`;
export const evidenceText = (w, event) => `What kind of evidence do the results give on whether this happened between ${w.firstDay} and ${w.lastDay}: ${event}`;
export const controlText = (w, company) => `Between ${w.firstDay} and ${w.lastDay}, did ${company} announce that it will delist its shares from every United States stock exchange?`;

const bodyOf = (query, w, questions) => ({
  query, type: 'auto', numResults: 10, startPublishedDate: w.startPublishedDate, endPublishedDate: w.endPublishedDate,
  contents: { highlights: true }, decisions: { decisionPrompt: DECISION_PROMPT, questions },
});

export const queryOf = (idea, event) => `${clip(event, QUERY_EVENT_CHARS)} (${idea.companies.join(', ')})`;

export function searchBody(idea, event, w) {
  return bodyOf(queryOf(idea, event), w, {
    happened: { type: 'noul', instructions: happenedText(w, event) },
    evidence: { type: 'choice', instructions: evidenceText(w, event), criteria: { ...EVIDENCE_CRITERIA } },
  });
}

export function controlBody(company, w) {
  return bodyOf(controlText(w, company), w, { happened: { type: 'noul', instructions: controlText(w, company) } });
}

/** The ten controls: the first ten distinct companies whose symbol resolves to a name, in order of first appearance (A, then B). */
export function controlCompaniesOf(ideas) {
  const out = [];
  for (const idea of ideas) {
    idea.symbols.forEach((s, i) => {
      if (out.length < CONTROLS && idea.companies[i] !== s && !out.some((o) => o.name === idea.companies[i])) out.push({ symbol: s, name: idea.companies[i] });
    });
  }
  return out;
}

/** Every idea-week in order: the ideas in order (A, then B), each idea's weeks 1 to 4. Positions are 1-based. */
export const ideaWeeksOf = (ideas) => ideas.flatMap((idea) => Array.from({ length: WEEKS }, (_, i) => ({ ideaId: idea.id, week: i + 1, key: `${idea.id}-W${i + 1}` })))
  .map((x, i) => ({ ...x, pos: i + 1 }));

/** The repeats, by position only: step = max(1, ⌊T / 20⌋); positions 1, 1 + step, 1 + 2·step, … — the first 20 that exist. */
export function repeatKeysOf(ideaWeeks) {
  const step = Math.max(1, Math.floor(ideaWeeks.length / REPEATS));
  return ideaWeeks.filter((x) => (x.pos - 1) % step === 0).slice(0, REPEATS).map((x) => x.key);
}

// ── Step 3: the desk reads the week ──────────────────────────────────────────────────────────────────────────────────

export const READ_INSTRUCTION = [
  '## This task: read one week\'s news for one idea',
  'You are given one idea, the one event that would count against it, and what one news search found for one week: a score from 0 to 1 for whether the event happened in that week, the kind of evidence the search judged it to rest on, and its top results, numbered, each with its title, site, date and extract.',
  'Make the call:',
  '- against: something happened in this week that counts against the idea;',
  '- for: something happened in this week that supports the idea;',
  '- nothing: nothing here bears on the idea;',
  '- cant_tell: something here bears on it, but you cannot tell which way.',
  'Rest the call on one result, by its number, dated inside the week. A call of nothing rests on none: give 0. A forecast, a rumour or an analyst\'s opinion is not an event having happened.',
  `Then one sentence for the player, at most ${LINE_CHARS} characters, naming what happened and when. For nothing, a plain sentence that there is nothing new.`,
  'Call the tool once.',
].join('\n');

export function readTool() {
  return {
    name: 'week_reading',
    description: 'Submit your reading of this week for this idea. Call it exactly once.',
    input_schema: {
      type: 'object', additionalProperties: false, required: ['call', 'source', 'line'],
      properties: {
        call: { type: 'string', enum: [...CALLS], description: 'against · for · nothing · cant_tell' },
        source: { type: 'integer', minimum: 0, maximum: TOP, description: 'The number of the result the call rests on; 0 for none.' },
        line: { type: 'string', description: `One sentence for the player, at most ${LINE_CHARS} characters, naming what happened and when. For nothing, a plain "nothing new" sentence.` },
      },
    },
  };
}

export const siteOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const EVIDENCE_WORDS = { company_statement: "a company's own statement", reported_fact: 'a reported fact', analyst_view: "an analyst's view or opinion", rumour: 'a rumour', nothing_relevant: 'nothing relevant' };
export const evidenceWords = (choice) => EVIDENCE_WORDS[choice] ?? 'not given';
const highlightOf = (r) => clip((Array.isArray(r?.highlights) ? r.highlights.join(' … ') : String(r?.text ?? '')).replace(/\s+/g, ' ').trim(), HIGHLIGHT_CHARS);

/** The top five results as the desk is shown them (title, site, date, highlight), in Exa's order. */
export const topOf = (results) => (Array.isArray(results) ? results : []).slice(0, TOP).map((r, i) => ({
  n: i + 1, title: String(r?.title ?? '').replace(/\s+/g, ' ').trim(), site: siteOf(r?.url), url: String(r?.url ?? ''),
  publishedDate: typeof r?.publishedDate === 'string' ? r.publishedDate : null, highlight: highlightOf(r),
}));

/** `week` from weeksOf; `score` a number or null; `evidence` an evidence key or null; `top` from topOf. */
export function readUserText(idea, event, w, { score, evidence, top }) {
  const out = [
    'The idea', `Names: ${namesText(idea)}`, `Thesis: ${idea.thesis}`, '',
    `The event that would count against it: ${event}`, '',
    `The week: ${w.firstDay} to ${w.lastDay}`,
    `The search's score that the event happened in this week: ${score === null ? 'not given' : String(score)}`,
    `The kind of evidence the search judged it to rest on: ${evidenceWords(evidence)}`, '',
    top.length ? `The top ${top.length} results:` : 'The search returned no results.',
  ];
  for (const t of top) out.push(`${t.n}. Title: ${t.title || '(none)'} | Site: ${t.site || '(none)'} | Date: ${t.publishedDate ? t.publishedDate.slice(0, 10) : 'no date'} | Extract: ${t.highlight || '(none)'}`);
  return out.join('\n');
}

export function readRequest(idea, event, w, seen) {
  const tool = readTool();
  return { system: systemOf(READ_INSTRUCTION), messages: [{ role: 'user', content: readUserText(idea, event, w, seen) }], tools: [tool], tool_choice: { ...TOOL_CHOICE } };
}

/** Inside a week: a published date at or after its start and at or before its end (both instants, as sent to Exa). */
export const insideWeek = (publishedDate, w) => {
  const t = Date.parse(publishedDate ?? '');
  return Number.isFinite(t) && t >= Date.parse(w.startPublishedDate) && t <= Date.parse(w.endPublishedDate);
};

const countOf = (re, text) => (String(text ?? '').match(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)) ?? []).length;

/**
 * §5's checks on one reading. `top` is what the desk was shown. A cited source (1–5) must be one shown and dated inside
 * the week; `nothing` must cite none (0); the line must be present, within its length, with no machinery word (round
 * 2's six; other forms counted apart, not failed) and no banned word.
 */
export function checkReading(input, top, w) {
  const call = CALLS.includes(input?.call) ? input.call : null;
  const source = Number.isInteger(input?.source) ? input.source : null;
  const line = str(input?.line);
  const cited = source !== null && source >= 1 ? top.find((t) => t.n === source) ?? null : null;
  const checks = {
    call: call !== null,
    source_shape: source !== null && source >= 0 && source <= TOP,
    source_shown: source === 0 || cited !== null,
    source_in_week: source === 0 || (cited !== null && insideWeek(cited.publishedDate, w)),
    nothing_cites_none: call !== 'nothing' || source === 0,
    line: line.length > 0 && [...line].length <= LINE_CHARS,
    no_machinery: countOf(MACHINERY_RE, line) === 0,
    no_banned: !BANNED_AGENT_WORDS.test(line),
  };
  return { call, source, line, checks, pass: Object.values(checks).every(Boolean), machineryOther: countOf(MACHINERY_OTHER_RE, line), cited };
}
