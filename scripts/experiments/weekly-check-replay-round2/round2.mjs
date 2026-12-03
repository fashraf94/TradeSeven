// scripts/experiments/weekly-check-replay-round2/round2.mjs
//
// The weekly check, round 2 (experiment prompt of 3 Dec 2026): what happened to each company, read by the desk.
// THE INPUTS, THE TWO MODEL TASKS, THE REQUESTS AND THE READING'S CHECKS. Pure: no store, no network, no model.
// Fixed before the first Exa request or model call.
//
// Reused, never copied: round 1's held-idea record, weeks, inside-a-week test, idea-week order, site, tool-input
// reader, tool choice and date screen (weekly-check-replay/replay.mjs); the trial's clip (exa-decisions-trial/
// trial.mjs); round 2's machinery words (directions-paper-test-round2/counts.mjs); the desk's banned words and its fixed
// shadow brief; the product's company core names and company-name screen (api/_utils/sharedResearch/companies.js).
// New here: the two tools, the per-company query, the shown list (grouped, numbered once, a link shown once), the
// reading's checks and the repeat rule.

import { shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { BANNED_AGENT_WORDS } from '../../../api/_utils/practiceField/agentConfig.js';
import { coreNameOf, namesCompany } from '../../../api/_utils/sharedResearch/companies.js';
import { siteOf, insideWeek, toolInputOf, TOOL_CHOICE, DATE_SCREEN_RE, ideaWeeksOf, WEEKS } from '../weekly-check-replay/replay.mjs';
import { clip } from '../exa-decisions-trial/trial.mjs';
import { MACHINERY_RE, MACHINERY_OTHER_RE } from '../directions-paper-test-round2/counts.mjs';

export { toolInputOf, TOOL_CHOICE, WEEKS };
export const MAX_IDEAS = 12;
export const TOP = 5;
export const HIGHLIGHT_CHARS = 400;
export const MIND_CHARS = 160;
export const THEME_WORDS = 12;
export const LINE_CHARS = 140;
export const WHY_CHARS = 100;
export const MAX_ITEMS = 2;
export const REPEATS = 16;
export const CAP_REQUESTS = 170;
export const CAP_EXA_USD = 2;
export const CAP_CALLS = 90;
export const CAP_MODEL_USD = 3;
export const THE_IDEA = 'the idea';
export const BEARINGS = Object.freeze(['against', 'for', 'watch']);
export const KINDS = Object.freeze(['company_statement', 'reported_fact', 'analyst_view', 'rumour']);
export const WEAK_KINDS = Object.freeze(['analyst_view', 'rumour']);
export const KIND_WORDS = Object.freeze({ company_statement: "a company's own statement", reported_fact: 'a reported fact', analyst_view: "an analyst's view or opinion", rumour: 'a rumour' });

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const chars = (s) => [...s].length;
const countOf = (re, text) => (String(text ?? '').match(new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)) ?? []).length;

// ── The ideas ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Prompt §2: the first twelve held ideas, in the listing's order; the rest are counted, not used. */
export const capIdeas = (held) => ({ ideas: held.slice(0, MAX_IDEAS), left: Math.max(0, held.length - MAX_IDEAS) });

/**
 * The name a company is searched and shown by: the product's core name (companies.js coreNameOf, which drops "Inc",
 * "Corporation", "Class A" and the like), after a trailing "Ordinary Shares" or "Common Stock" is dropped. An
 * unresolved symbol stays a symbol.
 */
export const queryNameOf = (company) => {
  const raw = String(company ?? '').trim();
  return coreNameOf(raw.replace(/\s+(?:ordinary|common)\s+(?:shares?|stock)$/i, '').trim()) || raw;
};
export const namesOf = (idea) => idea.companies.map(queryNameOf);
const namesText = (idea) => idea.symbols.map((s, i) => (namesOf(idea)[i] && namesOf(idea)[i] !== s ? `${s} (${namesOf(idea)[i]})` : s)).join(', ');
const systemOf = (instruction) => [{ type: 'text', text: `${shadowIdentity().text}\n\n${instruction}` }];

// ── Step 1: what to watch for (one call per idea) ─────────────────────────────────────────────────────────────────────

export const WATCH_INSTRUCTION = [
  '## This task: what to watch for',
  'You are given one idea: its names and its thesis. Each week, news searches will look at what happened to each of its companies, and at the idea as a whole.',
  `- mind: one sentence on what would change our mind about this idea. It may be broad. At most ${MIND_CHARS} characters.`,
  `- theme: a search phrase for the idea as a whole, not for any one company: at most ${THEME_WORDS} words, no company name, no date.`,
  'Call the tool once.',
].join('\n');

export function watchTool() {
  return {
    name: 'what_to_watch',
    description: 'Submit what to watch for in this idea. Call it exactly once.',
    input_schema: {
      type: 'object', additionalProperties: false, required: ['mind', 'theme'],
      properties: {
        mind: { type: 'string', description: `One sentence: what would change our mind about this idea. It may be broad. At most ${MIND_CHARS} characters.` },
        theme: { type: 'string', description: `A search phrase for the idea as a whole, not for one company: at most ${THEME_WORDS} words, no company name, no date.` },
      },
    },
  };
}

export const watchUserText = (idea) => ['The idea', `Names: ${namesText(idea)}`, `Thesis: ${idea.thesis}`].join('\n');

export function watchRequest(idea) {
  return { system: systemOf(WATCH_INSTRUCTION), messages: [{ role: 'user', content: watchUserText(idea) }], tools: [watchTool()], tool_choice: { ...TOOL_CHOICE } };
}

/**
 * Step 1's checks (word screens, counted; a failing answer is still used). The theme's company screen is the product's
 * namesCompany against this idea's own companies only; its date screen is round 1's.
 */
export function checkWatch(input, idea) {
  const mind = str(input?.mind);
  const theme = str(input?.theme);
  const words = theme.split(/\s+/).filter(Boolean).length;
  const checks = {
    mind: mind.length > 0 && chars(mind) <= MIND_CHARS,
    theme: theme.length > 0,
    theme_words: theme.length > 0 && words <= THEME_WORDS,
    theme_no_company: theme.length > 0 && !idea.symbols.some((s, i) => namesCompany(theme, { symbol: s, name: idea.companies[i] })),
    theme_no_date: theme.length > 0 && !DATE_SCREEN_RE.test(theme),
  };
  return { mind, theme, words, checks, pass: Object.values(checks).every(Boolean) };
}

// ── Step 2: the searches ─────────────────────────────────────────────────────────────────────────────────────────────

export const companyQuery = (name) => `${name}: news this week — results, guidance, regulators, courts, deals, outages, management`;
const bodyOf = (query, w) => ({ query, type: 'auto', numResults: 10, startPublishedDate: w.startPublishedDate, endPublishedDate: w.endPublishedDate, contents: { highlights: true } });

/** One idea-week's searches: one per company in the idea's order, then the idea's own (its theme) when it has one. */
export function searchesOf(idea, w, theme) {
  const out = namesOf(idea).map((name, i) => ({ label: `S-${idea.id}-W${w.week}-C${i + 1}`, key: `${idea.id}-W${w.week}`, group: 'company', about: name, body: bodyOf(companyQuery(name), w) }));
  const t = str(theme);
  if (t) out.push({ label: `S-${idea.id}-W${w.week}-T`, key: `${idea.id}-W${w.week}`, group: 'idea', about: THE_IDEA, body: bodyOf(t, w) });
  return out;
}

/** The most requests the plan can make: every company and one theme per idea, each week. */
export const plannedRequestsOf = (ideas) => ideas.reduce((n, i) => n + (i.companies.length + 1) * WEEKS, 0);
/** Rule 4: no `decisions` object is sent. The labels of bodies that carry one (empty = clean). */
export const decisionsBreaches = (plan) => plan.filter((r) => r.body === null || typeof r.body !== 'object' || Object.hasOwn(r.body, 'decisions')).map((r) => r.label);

// ── Step 3: what the desk is shown, and its reading ───────────────────────────────────────────────────────────────────

const highlightOf = (r) => clip((Array.isArray(r?.highlights) ? r.highlights.join(' … ') : String(r?.text ?? '')).replace(/\s+/g, ' ').trim(), HIGHLIGHT_CHARS);

/**
 * What the desk is shown for one idea-week. For each search in order (the companies, then the idea's own), its top five
 * results in Exa's order. A link already shown earlier in this idea-week is dropped, not replaced (the same exact URL
 * string; a result with no URL is never dropped). Numbered 1, 2, … once across the whole list.
 * `searches`: [{ group, about, results }], `results` Exa's array or null for a search that failed.
 */
export function shownOf(searches) {
  const shown = [];
  const seen = {};
  let dropped = 0;
  searches.forEach((s, g) => {
    for (const r of (Array.isArray(s.results) ? s.results : []).slice(0, TOP)) {
      const url = String(r?.url ?? '');
      if (url && Object.hasOwn(seen, url)) { dropped += 1; continue; }
      if (url) seen[url] = true;
      shown.push({
        n: shown.length + 1, g, group: s.group, about: s.about, title: String(r?.title ?? '').replace(/\s+/g, ' ').trim(), site: siteOf(url), url,
        publishedDate: typeof r?.publishedDate === 'string' ? r.publishedDate : null, highlight: highlightOf(r),
      });
    }
  });
  return { shown, dropped };
}

export const READ_INSTRUCTION = [
  "## This task: read one week's news for one idea",
  "You are given one idea: its names, its thesis and what would change our mind about it; one week's dates; and what news searches found that week, grouped by company and then a search for the idea as a whole, numbered, each with its title, site, date and extract.",
  'Tell the player what happened this week to the companies in the idea that bears on the idea, and connect it to the thesis.',
  `- Give at most ${MAX_ITEMS} things worth telling, the most important first. For each: which company it is about, or "the idea"; its bearing: against, for, or watch (it bears on the idea and the direction is not clear yet); the kind of source it rests on; the number of that result; what happened and when, in one sentence of at most ${LINE_CHARS} characters; and why it bears on this idea, in a few words, at most ${WHY_CHARS} characters.`,
  '- A recap of something that happened before this week is not news. Tell an event only in the week it happened.',
  "- A forecast or an analyst's opinion is not an event. An item resting on an analyst's view or a rumour may only be watch.",
  '- Ordinary share-price commentary, price targets and "should you buy" pieces are never worth telling.',
  '- Most weeks, for most ideas, something happens to one of its companies. Say nothing only when nothing in the results bears on the idea, and then give no items.',
  '- If a result names something dated after this week, such as a results date, you may give it as coming up: its company, what it is, its date and the number of its result. At most one.',
  'Call the tool once.',
].join('\n');

/** The reading's tool. `about` and `comingUp.company` are this idea's own names; `source` runs 1 to the number shown. */
export function readTool(idea, n) {
  const names = namesOf(idea);
  return {
    name: 'week_news',
    description: "Submit what is worth telling the player about this week for this idea. Call it exactly once.",
    input_schema: {
      type: 'object', additionalProperties: false, required: ['nothing', 'items'],
      properties: {
        nothing: { type: 'boolean', description: 'True when nothing in the week is worth telling the player.' },
        items: {
          type: 'array', maxItems: MAX_ITEMS, description: `At most ${MAX_ITEMS} things worth telling, the most important first. Empty when nothing is true.`,
          items: {
            type: 'object', additionalProperties: false, required: ['about', 'bearing', 'kind', 'source', 'line', 'why'],
            properties: {
              about: { type: 'string', enum: [...names, THE_IDEA], description: `One of the idea's companies, or "${THE_IDEA}".` },
              bearing: { type: 'string', enum: [...BEARINGS], description: 'against · for · watch (it bears on the idea and the direction is not clear yet)' },
              kind: { type: 'string', enum: [...KINDS], description: "The source's kind: company_statement (a company's own statement) · reported_fact (a reported fact) · analyst_view (an analyst's view or opinion) · rumour (a rumour)" },
              source: { type: 'integer', minimum: 1, maximum: Math.max(1, n), description: 'The number of the result it rests on.' },
              line: { type: 'string', description: `What happened and when, in one sentence. At most ${LINE_CHARS} characters.` },
              why: { type: 'string', description: `Why it bears on this idea, in a few words. At most ${WHY_CHARS} characters.` },
            },
          },
        },
        comingUp: {
          type: 'object', additionalProperties: false, required: ['company', 'what', 'date', 'source'],
          description: 'Optional, at most one: something dated after this week that a result names, such as a results date.',
          properties: {
            company: { type: 'string', enum: [...names], description: "One of the idea's companies." },
            what: { type: 'string', description: 'What it is.' },
            date: { type: 'string', description: 'Its date, as YYYY-MM-DD.' },
            source: { type: 'integer', minimum: 1, maximum: Math.max(1, n), description: 'The number of the result that names it.' },
          },
        },
      },
    },
  };
}

const dayOf = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : 'no date');

/** The reading's message. `searches`: the idea-week's searches in order ({ group, about }); `shown` from shownOf. */
export function readUserText(idea, mind, w, searches, shown) {
  const out = ['The idea', `Names: ${namesText(idea)}`, `Thesis: ${idea.thesis}`, `What would change our mind: ${str(mind) || 'not given'}`, '', `The week: ${w.firstDay} to ${w.lastDay}`, ''];
  out.push(shown.length ? 'What the news searches found this week, numbered:' : 'The news searches found nothing this week.');
  searches.forEach((s, g) => {
    out.push('', s.group === 'company' ? `${s.about}:` : 'The idea as a whole:');
    const mine = shown.filter((t) => t.g === g);
    if (mine.length === 0) out.push(Array.isArray(s.results) && s.results.length > 0 ? '(only links already shown above)' : '(no results)');
    for (const t of mine) out.push(`${t.n}. Title: ${t.title || '(none)'} | Site: ${t.site || '(none)'} | Date: ${dayOf(t.publishedDate)} | Extract: ${t.highlight || '(none)'}`);
  });
  return out.join('\n');
}

export function readRequest(idea, mind, w, searches, shown) {
  return { system: systemOf(READ_INSTRUCTION), messages: [{ role: 'user', content: readUserText(idea, mind, w, searches, shown) }], tools: [readTool(idea, shown.length)], tool_choice: { ...TOOL_CHOICE } };
}

const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** A coming-up date: a calendar day written YYYY-MM-DD, strictly after the week's last UTC day. */
export const comingUpAfter = (cu, w) => typeof cu?.date === 'string' && ISO_DAY_RE.test(cu.date) && Number.isFinite(Date.parse(`${cu.date}T00:00:00.000Z`)) && new Date(`${cu.date}T00:00:00.000Z`).toISOString().slice(0, 10) === cu.date && cu.date > w.lastDayIso;

/**
 * §5's checks on one reading, each true (pass) or false. Item checks hold over every item (an empty list passes them).
 *   shape            `nothing` is true or false; `items` is a list of at most two; each item's bearing and kind are
 *                    among the allowed and its source is a whole number
 *   nothing_agrees   `nothing` is true with no items, or false with at least one
 *   source_shown     every item's source is the number of a result shown
 *   source_in_week   every item's source is a result shown and dated inside the week (round 1's insideWeek)
 *   about_known      every item's `about` is exactly one of the idea's names or "the idea"
 *   weak_is_watch    every item resting on an analyst's view or a rumour is `watch`
 *   line_length      every line is present and at most 140 characters
 *   why_length       every `why` is present and at most 100 characters
 *   no_machinery     no line or `why` holds one of round 2's six machinery words (other forms counted apart)
 *   no_banned        no line or `why` holds a banned word
 *   coming_up_after  when `comingUp` is given (not null), its date is after the week's last day
 */
export function checkReading(input, idea, shown, w) {
  const names = [...namesOf(idea), THE_IDEA];
  const nothing = input?.nothing;
  const isList = Array.isArray(input?.items);
  const items = isList ? input.items : [];
  const cite = (src) => (Number.isInteger(src) ? shown.find((t) => t.n === src) ?? null : null);
  const texts = items.flatMap((it) => [str(it?.line), str(it?.why)]);
  const cu = input?.comingUp ?? null;
  const checks = {
    shape: typeof nothing === 'boolean' && isList && items.length <= MAX_ITEMS && items.every((it) => BEARINGS.includes(it?.bearing) && KINDS.includes(it?.kind) && Number.isInteger(it?.source)),
    nothing_agrees: (nothing === true && items.length === 0) || (nothing === false && items.length > 0),
    source_shown: items.every((it) => cite(it?.source) !== null),
    source_in_week: items.every((it) => { const c = cite(it?.source); return c !== null && insideWeek(c.publishedDate, w); }),
    about_known: items.every((it) => names.includes(it?.about)),
    weak_is_watch: items.every((it) => !WEAK_KINDS.includes(it?.kind) || it?.bearing === 'watch'),
    line_length: items.every((it) => str(it?.line).length > 0 && chars(str(it?.line)) <= LINE_CHARS),
    why_length: items.every((it) => str(it?.why).length > 0 && chars(str(it?.why)) <= WHY_CHARS),
    no_machinery: texts.every((t) => countOf(MACHINERY_RE, t) === 0),
    no_banned: texts.every((t) => !BANNED_AGENT_WORDS.test(t)),
    coming_up_after: cu === null || comingUpAfter(cu, w),
  };
  return {
    checks, pass: Object.values(checks).every(Boolean), cited: items.map((it) => cite(it?.source)),
    comingUp: cu === null ? null : { pass: comingUpAfter(cu, w), sourceShown: cite(cu?.source) !== null },
    machineryOther: texts.reduce((n, t) => n + countOf(MACHINERY_OTHER_RE, t), 0),
  };
}

// ── The repeats ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The repeats, by position only: first the idea-weeks whose idea's place (0-based) plus week (0-based) is even, in
 * position order, then the others in position order; the first 16. With eight ideas this is a checkerboard: two weeks
 * per idea and four repeats in each week (round 1's review F9: a plain step of ⌊32 ÷ 16⌋ = 2 would put every repeat
 * in weeks 1 and 3).
 */
export function repeatKeysOf(ideas) {
  const place = Object.fromEntries(ideas.map((i, k) => [i.id, k]));
  const iw = ideaWeeksOf(ideas);
  const even = iw.filter((x) => (place[x.ideaId] + x.week - 1) % 2 === 0);
  const odd = iw.filter((x) => (place[x.ideaId] + x.week - 1) % 2 === 1);
  return [...even, ...odd].slice(0, REPEATS).map((x) => x.key);
}
