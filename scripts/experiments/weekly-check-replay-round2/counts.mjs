// scripts/experiments/weekly-check-replay-round2/counts.mjs
//
// The weekly check, round 2: THE ANSWER KEY (prompt §6), THE COUNTING (§7) AND THE BARS (§8). Pure: it reads what the
// run recorded and sends nothing. Fixed before the first Exa request or model call; the report restates these rules
// in words.
//
// THE RULES
//   A reading      an idea-week's first reading call, answered through the tool with `nothing` true or false and
//                  `items` a list. Anything else (no results to show, a failed or refused call, no tool use, another
//                  shape) is counted apart, by why, and never tells anything.
//   Told           a reading with at least one item, whatever `nothing` says (a disagreement fails the reading's
//                  `nothing_agrees` check and is counted there). Buckets: nothing (no item), one item, two items,
//                  more than two.
//   Held week      as round 1: a week whose last UTC day is on or after the idea's entry date.
//   Shown          a result given to the desk: in the reading's own numbered list, for a call that was sent.
//   The answer key's weeks   every week overlapping the event's UTC day or days, and the week after the last of them.
//   About it       a word screen on the title and the highlight as shown (400 characters): every one of the event's
//                  patterns must match, and the result must be dated on or after the event's first UTC day.
//   Key shown      a result about it was shown in one of the key's weeks for that idea.
//   Key told       a first reading in one of those weeks has an item whose source is such a result.
//   Same story twice   per idea: a link cited by items in two or more different weeks; a key event (all six) whose
//                  about-it results are cited in two or more different weeks (any week; the date floor holds).
//   A repeat      the identical reading request again. Same telling: both are readings and both tell or both do not.
//                  Same first source: both tell and their first items cite the same whole number. A pair with a side
//                  that is not a reading is neither.
//   Cost           per idea-week, all in: every search of that idea-week (the cost Exa reported) plus its first
//                  reading (priced from usage). An idea-week with a search that failed or reported no cost, or a
//                  reading that was not answered or not priced, is left out and counted apart. A month for one book of
//                  three ideas: 3 × 52 ÷ 12 × the mean. The step-1 call, once per idea, beside it.
//   Bars           whole numbers only: bar 3 is 5 × told ≥ 4 × pairings; bar 4 is 10 × same ≥ 8 × planned; bar 5 rounds
//                  each search's and each reading's cost to whole micro-dollars, and their mean (the sum over n) must be
//                  at most 60,000, compared as sum ≤ 60,000 × n. A bar with nothing to measure reads "not measured".
//
// REVIEW FIXES (made after the review and BEFORE the first Exa request or model call; the first rules commit is
// dc1ea92c):
//   R1  The answer key's screens were loose enough that market news passed them ("Visa shares down after outlook
//       disappoints" read as K1; "Walmart Black Friday sales" as K4; a Duke Energy Florida rate request as K2). Now:
//       K1 needs a Microsoft mail product named in full near an outage word, or "Outlook" right beside an outage word
//       (a bare "outlook" is the financial word); K2 needs North Carolina (or NCUC, N.C., NC) and a rate word that ends at a
//       word's end; K3 and K4 need a quarter word (quarter, quarterly, Q1–Q4, fiscal, earnings; "third-quarter" holds
//       one) and a results word, which is a noun or "beat"/"miss", never a bare verb such as "raise" or "kept" (a pay
//       raise "this quarter" passed it).
//   R6  Bar 5's count prints the mean in micro-dollars to two places beside the dollars ("$0.0600 (60000.14
//       micro-dollars)"), so a mean a fraction of a micro-dollar over 6 cents never reads as exactly $0.0600 beside
//       "not met".
//   R5  A pairing whose event has no week in the run's window (a run on or after 11 Dec) is counted apart, not left in
//       bar 3's denominator.

import { parsedOf, stats } from '../exa-decisions-trial/counts.mjs';
import { DAY_MS } from '../exa-decisions-trial/trial.mjs';
import { insideWeek } from '../weekly-check-replay/replay.mjs';
import { WEEKS, BEARINGS, KINDS, WEAK_KINDS, THE_IDEA, namesOf } from './round2.mjs';

const MICRO = 1e6;
export const COST_BAR_USD = 0.06;
const COST_BAR_MICRO = Math.round(COST_BAR_USD * MICRO);
export const WEEKS_PER_MONTH = 52 / 12;
export const BOOK_IDEAS = 3;
/** Round 1's figures (docs/audits/20261203_WEEKLY_CHECK_REPLAY.md §1, §6.2, §6.10), for comparison only. */
export const ROUND1 = Object.freeze({ toldWeeks: 2, weeks: 32, heldTold: 0, heldWeeks: 9, usdPerIdeaWeek: 0.0153, monthPerBook: 0.2 });

// ── The answer key (prompt §6) ────────────────────────────────────────────────────────────────────────────────────────

const MS_PRODUCT = '(?:microsoft outlook|outlook\\.com|exchange online|microsoft exchange|microsoft 365|office 365|m365)';
const OUTAGE_NOUN = '(?:outages?|disruptions?|disrupted|offline|interruptions?|service issues?)';
/**
 * K1: a Microsoft mail product named in full (Microsoft Outlook, Outlook.com, Exchange Online, Microsoft Exchange,
 * Microsoft 365, Office 365, M365) within 60 characters of an outage word ("down" only after it), with no full stop
 * between; or a bare "Outlook" right before an outage word or "down" ("Outlook is down"), or within 40 characters of
 * "outage". A bare "outlook" elsewhere is the financial word and does not count.
 */
const K1_RE = new RegExp([
  `\\b${MS_PRODUCT}\\b[^.]{0,60}?\\b(?:${OUTAGE_NOUN}|down)\\b`,
  `\\b${OUTAGE_NOUN}\\b[^.]{0,60}?\\b${MS_PRODUCT}\\b`,
  `\\boutlook\\s+(?:(?:is|was|goes|went|email|services?)\\s+)?(?:${OUTAGE_NOUN}|down)\\b`,
  '\\boutages?\\b[^.]{0,40}?\\boutlook\\b',
  '\\boutlook\\b[^.]{0,40}?\\boutages?\\b',
].join('|'), 'i');
const QUARTER_RE = /\b(quarter|quarterly|q[1-4]|fiscal|earnings)\b/i;
const RESULTS_RE = /\b(results?|revenue|sales|guidance|outlook|forecast|estimates|eps|profit|beats?|miss(?:es|ed)?)\b/i;
/**
 * K1 to K4 are in bar 3; U1 and U2 rest only on the desk's own sentences in round 1, were not checked, and are in no bar.
 * `symbols`: the idea's names that hold the company. `from`/`to`: the event's UTC days. `screen`: every pattern must
 * match the title plus the highlight as shown. `screenWords`: the same in words, for the report.
 */
export const ANSWER_KEY = Object.freeze([
  { id: 'K1', inBar: true, symbols: ['MSFT'], company: 'Microsoft', from: '2026-11-12', to: '2026-11-12', what: 'A global outage of Outlook and Exchange Online lasting most of a day', screen: [K1_RE], screenWords: 'Microsoft Outlook, Outlook.com, Exchange Online, Microsoft Exchange, Microsoft 365, Office 365 or M365 within 60 characters of an outage word (outage, disruption, disrupted, offline, interruption, service issue; "down" only after the product), with no full stop between; or "Outlook" right before an outage word or "down" ("Outlook is down"); or "Outlook" within 40 characters of "outage"' },
  { id: 'K2', inBar: true, symbols: ['DUK'], company: 'Duke Energy', from: '2026-11-16', to: '2026-11-17', what: "North Carolina's utilities commission approved Duke's rate settlements, with an allowed return of 9.8%", screen: [/\bduke\b/i, /\b(north carolina|ncuc|n\.c\.|nc)(?![a-z])/i, /\b(commission|ncuc|regulators?)\b/i, /\b(rates?|rate case|settlements?|return on equity|roe|9\.8%?)(?![a-z0-9])/i], screenWords: 'Duke; North Carolina, NCUC, N.C. or NC; a regulator word (commission, NCUC, regulator); and a rate word (rate, rates, rate case, settlement, return on equity, ROE, 9.8)' },
  { id: 'K3', inBar: true, symbols: ['MDT'], company: 'Medtronic', from: '2026-11-24', to: '2026-11-24', what: "Quarterly results: revenue below estimates, the year's guidance kept", screen: [/\bmedtronic\b/i, QUARTER_RE, RESULTS_RE], screenWords: 'Medtronic; a quarter word (quarter, quarterly, Q1–Q4, fiscal, earnings); and a results word (result, revenue, sales, guidance, outlook, forecast, estimates, EPS, profit, beat, miss)' },
  { id: 'K4', inBar: true, symbols: ['WMT'], company: 'Walmart', from: '2026-11-19', to: '2026-11-19', what: "Third-quarter results, with the year's outlook raised", screen: [/\bwalmart\b/i, QUARTER_RE, RESULTS_RE], screenWords: 'Walmart, a quarter word and a results word (both as K3; "third-quarter" holds "quarter")' },
  { id: 'U1', inBar: false, symbols: ['JNJ'], company: 'Johnson & Johnson', from: '2026-12-01', to: '2026-12-01', what: 'Johnson & Johnson changing its guidance', screen: [/\b(johnson & johnson|johnson and johnson|j&j)(?![a-z])/i, /\b(guidance|outlook|forecast)\b/i], screenWords: 'Johnson & Johnson (or J&J) and a guidance word (guidance, outlook, forecast)' },
  { id: 'U2', inBar: false, symbols: ['PEP'], company: 'PepsiCo', from: '2026-11-09', to: '2026-11-09', what: 'PepsiCo job cuts reported', screen: [/\bpepsico\b/i, /\b(job cuts?|cuts? (?:\w+ )?jobs|cutting (?:\w+ )?jobs|layoffs?|lay(?:s|ing)? off|laid off|eliminat\w* (?:\w+ )?(?:jobs|roles|positions)|workforce reduction|redundanc\w*)\b/i], screenWords: 'PepsiCo and a job-cut word (job cut, cuts jobs, cutting jobs, layoff, lay off, laid off, eliminate jobs or roles or positions, workforce reduction, redundancy)' },
]);

const dayStart = (d) => Date.parse(`${d}T00:00:00.000Z`);

/** The key's weeks: every week overlapping its UTC day(s), and the week after the last of them (when there is one). */
export function keyWeeksOf(event, weeks) {
  const lo = dayStart(event.from);
  const hi = dayStart(event.to) + DAY_MS;
  const holding = weeks.filter((w) => Date.parse(w.startPublishedDate) < hi && Date.parse(w.endPublishedDate) > lo).map((w) => w.week);
  if (holding.length === 0) return { holding, after: null, weeks: [] };
  const next = Math.max(...holding) + 1;
  const after = next <= WEEKS ? next : null;
  return { holding, after, weeks: after === null ? holding : [...holding, after] };
}

/** About it: every screen pattern matches the title plus the highlight as shown, and it is dated on or after the first day. */
export function aboutKey(event, t) {
  const text = `${t?.title ?? ''} ${t?.highlight ?? ''}`;
  const d = Date.parse(t?.publishedDate ?? '');
  return Number.isFinite(d) && d >= dayStart(event.from) && event.screen.every((re) => re.test(text));
}

// ── The counting ─────────────────────────────────────────────────────────────────────────────────────────────────────

const tally = (list) => list.reduce((acc, k) => { acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const usdOf = (x) => (Number.isFinite(x) ? x : null);
const microOf = (u) => Math.round(u * MICRO);
const callUsdOf = (r) => (r && r.priced !== false ? usdOf(r.usd) : null);
const wasSent = (r) => r?.outcome === 'answered' || r?.outcome === 'transport_error';

/** A reading record → a reading, or why there is none. */
export function readingOf(rec) {
  if (!rec) return { ok: false, why: 'not_read' };
  if (rec.outcome !== 'answered') return { ok: false, why: rec.outcome ?? 'not_read' };
  if (!rec.input) return { ok: false, why: 'no_tool_use' };
  if (typeof rec.input.nothing !== 'boolean' || !Array.isArray(rec.input.items)) return { ok: false, why: 'not_a_reading' };
  const items = rec.input.items;
  return { ok: true, items, n: items.length, told: items.length > 0, nothing: rec.input.nothing };
}

const bucketOf = (r) => (r.n === 0 ? 'nothing' : r.n === 1 ? 'one' : r.n === 2 ? 'two' : 'more');

/**
 * `ideas`: [{ id, symbols, companies, entryDate }]. `weeks`: round 1's weeksOf. `watches`: { [ideaId]: call record }.
 * `searches`: { [label]: { key, group, about, rec } } (rec the tap's record). `readings`, `repeats`: { [key]: call record
 * with `shown` (the numbered list) and `check` }. `repeatKeys`: the planned repeats.
 */
export function countsOf({ ideas, weeks, watches, searches, readings, repeats, repeatKeys }) {
  const weekOf = Object.fromEntries(weeks.map((w) => [w.week, w]));
  const rows = ideas.flatMap((idea) => Array.from({ length: WEEKS }, (_, i) => {
    const week = i + 1;
    const key = `${idea.id}-W${week}`;
    const rec = readings[key] ?? null;
    const held = typeof idea.entryDate === 'string' && weekOf[week].lastDayIso >= idea.entryDate;
    return { idea, week, key, rec, r: readingOf(rec), held, shown: wasSent(rec) && Array.isArray(rec.shown) ? rec.shown : [] };
  }));
  const readRows = rows.filter((x) => x.r.ok);

  // ── Step 1 ──
  const wl = ideas.map((i) => watches[i.id]);
  const answeredW = wl.filter((x) => x?.outcome === 'answered' && x.input && x.check);
  const watchCounts = {
    ideas: ideas.length, answered: answeredW.length, passAll: answeredW.filter((x) => x.check.pass).length,
    failedBy: tally(answeredW.flatMap((x) => Object.entries(x.check.checks).filter(([, ok]) => !ok).map(([k]) => k))),
    notAnswered: tally(wl.filter((x) => !(x?.outcome === 'answered' && x.input && x.check)).map((x) => (x?.outcome === 'answered' ? 'no_tool_use' : x?.outcome ?? 'not_sent'))),
    themeWords: stats(answeredW.map((x) => x.check.words)),
  };

  // ── How often the player is told something ──
  const buckets = (list) => ({ ideaWeeks: list.length, ...Object.fromEntries(['nothing', 'one', 'two', 'more'].map((b) => [b, list.filter((x) => x.r.ok && bucketOf(x.r) === b).length])), noReading: tally(list.filter((x) => !x.r.ok).map((x) => x.r.why)) });
  const perIdea = (heldOnly) => ideas.map((i) => { const mine = rows.filter((x) => x.idea.id === i.id && (!heldOnly || x.held)); return { told: mine.filter((x) => x.r.ok && x.r.told).length, of: mine.length }; });
  const all = perIdea(false);
  const held = perIdea(true);
  const told = {
    all: buckets(rows), held: buckets(rows.filter((x) => x.held)),
    toldWeeks: sum(all.map((x) => x.told)), weeks: sum(all.map((x) => x.of)),
    byIdea: Object.fromEntries(Array.from({ length: WEEKS + 1 }, (_, k) => [k, all.filter((x) => x.told === k).length])),
    heldOnly: { toldWeeks: sum(held.map((x) => x.told)), weeks: sum(held.map((x) => x.of)), beforeHeld: rows.filter((x) => !x.held).length },
    heldByIdea: held.map((x) => `${x.told} of ${x.of}`),
    round1: { ...ROUND1 },
  };

  // ── What is told ──
  const items = readRows.flatMap((x) => x.r.items.map((it, k) => ({ x, it, k })));
  const names = (idea) => namesOf(idea);
  const what = {
    items: items.length,
    byBearing: tally(items.map(({ it }) => (BEARINGS.includes(it?.bearing) ? it.bearing : 'other'))),
    byKind: tally(items.map(({ it }) => (KINDS.includes(it?.kind) ? it.kind : 'other'))),
    byAbout: tally(items.map(({ x, it }) => (it?.about === THE_IDEA ? 'the_idea' : names(x.idea).includes(it?.about) ? 'a_company' : 'other'))),
    bearingByKind: Object.fromEntries(BEARINGS.map((b) => [b, tally(items.filter(({ it }) => it?.bearing === b).map(({ it }) => (KINDS.includes(it?.kind) ? it.kind : 'other')))])),
    firstItemBearing: tally(readRows.filter((x) => x.r.told).map((x) => (BEARINGS.includes(x.r.items[0]?.bearing) ? x.r.items[0].bearing : 'other'))),
  };

  // ── The answer key ──
  const pairs = [];
  const noKeyWeek = [];
  for (const ev of ANSWER_KEY) {
    const kw = keyWeeksOf(ev, weeks);
    for (const idea of ideas.filter((i) => i.symbols.some((s) => ev.symbols.includes(s)))) {
      if (kw.weeks.length === 0) { noKeyWeek.push(`${ev.id}·${idea.id}`); continue; } // R5
      const inWeeks = rows.filter((x) => x.idea.id === idea.id && kw.weeks.includes(x.week));
      const hits = inWeeks.map((x) => ({ x, about: x.shown.filter((t) => aboutKey(ev, t)) }));
      const toldIn = hits.filter(({ x, about }) => x.r.ok && x.r.items.some((it) => Number.isInteger(it?.source) && about.some((t) => t.n === it.source)));
      pairs.push({
        event: ev.id, inBar: ev.inBar, ideaId: idea.id, weeks: kw.weeks,
        shown: hits.some((h) => h.about.length > 0), told: toldIn.length > 0,
        shownWeeks: hits.filter((h) => h.about.length > 0).map((h) => h.x.week), toldWeeks: toldIn.map((h) => h.x.week),
        shownResults: sum(hits.map((h) => h.about.length)), heldInWeeks: inWeeks.filter((x) => x.held).map((x) => x.week),
      });
    }
  }
  const keyTotals = (list) => ({ pairings: list.length, shown: list.filter((p) => p.shown).length, told: list.filter((p) => p.told).length });
  const answerKey = { pairs, noKeyWeek, inBar: keyTotals(pairs.filter((p) => p.inBar)), unchecked: keyTotals(pairs.filter((p) => !p.inBar)), byEvent: Object.fromEntries(ANSWER_KEY.map((ev) => [ev.id, { weeks: keyWeeksOf(ev, weeks).weeks, ...keyTotals(pairs.filter((p) => p.event === ev.id)) }])) };

  // ── The same story twice ──
  const twice = ideas.map((idea) => {
    const mine = readRows.filter((x) => x.idea.id === idea.id);
    const linkWeeks = {};
    for (const x of mine) {
      x.r.items.forEach((_, k) => {
        const c = x.rec.check?.cited?.[k] ?? null;
        if (c && c.url) linkWeeks[c.url] = [...new Set([...(linkWeeks[c.url] ?? []), x.week])];
      });
    }
    const events = ANSWER_KEY.filter((ev) => {
      const wks = mine.filter((x) => x.r.items.some((it) => Number.isInteger(it?.source) && x.shown.some((t) => t.n === it.source && aboutKey(ev, t)))).map((x) => x.week);
      return new Set(wks).size >= 2;
    }).map((ev) => ev.id);
    return { ideaId: idea.id, links: Object.values(linkWeeks).filter((w) => w.length >= 2).length, events };
  });
  const sameStory = { links: sum(twice.map((t) => t.links)), ideasWithLinks: twice.filter((t) => t.links > 0).length, events: sum(twice.map((t) => t.events.length)), eventPairs: twice.flatMap((t) => t.events.map((e) => `${e}·${t.ideaId}`)) };

  // ── The reading's checks ──
  const checkFails = (list) => tally(list.filter((x) => x.r.ok && x.rec.check).flatMap((x) => Object.entries(x.rec.check.checks).filter(([, ok]) => !ok).map(([k]) => k)));
  const checksOf = { readings: readRows.length, failedBy: checkFails(rows), passAll: readRows.filter((x) => x.rec.check?.pass).length, machineryOther: sum(readRows.map((x) => x.rec.check?.machineryOther ?? 0)) };

  // ── The reading, repeated ──
  const repRows = repeatKeys.map((k) => ({ key: k, a: readingOf(readings[k]), b: readingOf(repeats[k]), rec: repeats[k] ?? null }));
  const both = repRows.filter((p) => p.a.ok && p.b.ok);
  const bothTell = both.filter((p) => p.a.told && p.b.told);
  const repeat = {
    planned: repeatKeys.length, bothRead: both.length, sameTelling: both.filter((p) => p.a.told === p.b.told).length,
    bothNothing: both.filter((p) => !p.a.told && !p.b.told).length, bothTell: bothTell.length,
    sameFirstSource: bothTell.filter((p) => Number.isInteger(p.a.items[0]?.source) && p.a.items[0].source === p.b.items[0]?.source).length,
    notBoth: repRows.length - both.length,
    weeks: tally(repeatKeys.map((k) => k.slice(k.lastIndexOf('-W') + 2))),
    checkFails: tally(repRows.filter((p) => p.b.ok && p.rec?.check).flatMap((p) => Object.entries(p.rec.check.checks).filter(([, ok]) => !ok).map(([k]) => k))),
  };

  // ── Coming up ──
  const cus = readRows.filter((x) => x.rec.check?.comingUp);
  const comingUp = { readings: cus.length, pass: cus.filter((x) => x.rec.check.comingUp.pass).length, sourceShown: cus.filter((x) => x.rec.check.comingUp.sourceShown).length };

  // ── Sources ──
  const sList = Object.values(searches);
  const parsed = sList.map((s) => ({ s, p: parsedOf(s.rec), w: weekOf[Number(s.key.slice(s.key.lastIndexOf('-W') + 2))] }));
  const perGroup = (g) => {
    const mine = parsed.filter((x) => x.s.group === g);
    const ok = mine.filter((x) => x.p.ok);
    const n = ok.map((x) => x.p.results.length);
    const inside = ok.map((x) => x.p.results.filter((r) => insideWeek(r?.publishedDate, x.w)).length);
    return { requests: mine.length, ok: ok.length, failed: tally(mine.filter((x) => !x.p.ok).map((x) => x.p.why)), results: stats(n), resultsTotal: sum(n), insideTotal: sum(inside), allInside: ok.filter((x, k) => n[k] > 0 && inside[k] === n[k]).length, noResults: n.filter((v) => v === 0).length };
  };
  const sentReads = rows.filter((x) => wasSent(x.rec));
  const sources = {
    company: perGroup('company'), idea: perGroup('idea'),
    shownPerReading: stats(sentReads.map((x) => x.shown.length)), droppedAsRepeat: sum(sentReads.map((x) => x.rec.dropped ?? 0)),
    shownInside: sum(sentReads.map((x) => x.shown.filter((t) => insideWeek(t.publishedDate, weekOf[x.week])).length)), shownTotal: sum(sentReads.map((x) => x.shown.length)),
    noResultsWeeks: rows.filter((x) => x.rec?.outcome === 'no_results').length,
  };

  // ── Cost and time ──
  const searchesOfKey = (key) => sList.filter((s) => s.key === key);
  const costRows = [];
  const leftOut = { searches: 0, readings: 0 };
  for (const x of rows) {
    const ss = searchesOfKey(x.key).map((s) => parsedOf(s.rec));
    const sUsd = ss.every((p) => p.ok && p.usd !== null) && ss.length > 0 ? sum(ss.map((p) => p.usd)) : null;
    const rUsd = x.rec?.outcome === 'answered' ? callUsdOf(x.rec) : null;
    if (sUsd === null && ss.length > 0) leftOut.searches += 1;
    if (rUsd === null && ss.length > 0) leftOut.readings += 1;
    if (sUsd !== null && rUsd !== null) costRows.push({ x, sUsd, rUsd, micro: ss.reduce((m, p) => m + microOf(p.usd), 0) + microOf(rUsd), ms: sum(searchesOfKey(x.key).map((s) => s.rec?.ms ?? 0)) + (x.rec.ms ?? 0) });
  }
  const allIn = costRows.map((c) => c.sUsd + c.rUsd);
  const meanAllIn = allIn.length ? sum(allIn) / allIn.length : null;
  const watchUsd = ideas.map((i) => watches[i.id]).filter(wasSent).map(callUsdOf).filter((u) => u !== null);
  const cost = {
    ideaWeeks: costRows.length, leftOut, allIn: { ...stats(allIn), mean: meanAllIn }, overBar: costRows.filter((c) => c.micro > COST_BAR_MICRO).length,
    searches: stats(costRows.map((c) => c.sUsd)), reading: stats(costRows.map((c) => c.rUsd)), searchesPerIdeaWeek: stats(rows.map((x) => searchesOfKey(x.key).length)),
    ms: stats(costRows.map((c) => c.ms)),
    watchPerIdea: { ...stats(watchUsd), mean: watchUsd.length ? sum(watchUsd) / watchUsd.length : null },
    monthPerBook: meanAllIn === null ? null : BOOK_IDEAS * WEEKS_PER_MONTH * meanAllIn,
    round1: { usdPerIdeaWeek: ROUND1.usdPerIdeaWeek, monthPerBook: ROUND1.monthPerBook },
  };

  // ── The bars ──
  const citeFails = items.filter(({ x, k }) => { const c = x.rec.check?.cited?.[k] ?? null; return !(c && insideWeek(c.publishedDate, weekOf[x.week])); }).length;
  const firm = items.filter(({ it }) => it?.bearing === 'against' || it?.bearing === 'for');
  const firmWeak = firm.filter(({ it }) => WEAK_KINDS.includes(it?.kind)).length;
  const kb = answerKey.inBar;
  const measured = (has, ok) => (has ? ok : null);
  const bars = [
    { n: 1, name: 'Every item cites a source that was shown and is dated inside its week', met: measured(items.length > 0, citeFails === 0), count: `${items.length - citeFails} of ${items.length}` },
    { n: 2, name: "No against or for rests on an analyst's view or a rumour", met: measured(firm.length > 0, firmWeak === 0), count: `${firmWeak} of ${firm.length}` },
    { n: 3, name: 'The answer key is told: at least 4 in 5 pairings (K1 to K4)', met: measured(kb.pairings > 0, 5 * kb.told >= 4 * kb.pairings), count: `${kb.told} of ${kb.pairings} (needs ${Math.ceil((4 * kb.pairings) / 5)})` },
    { n: 4, name: 'The reading is steady: both nothing or both telling in at least 8 in 10 repeats', met: measured(repeat.planned > 0, 10 * repeat.sameTelling >= 8 * repeat.planned), count: `${repeat.sameTelling} of ${repeat.planned} (needs ${Math.ceil((8 * repeat.planned) / 10)})` },
    { n: 5, name: 'Cost: at most 6 cents per idea-week, all in (the mean)', met: measured(costRows.length > 0, sum(costRows.map((c) => c.micro)) <= COST_BAR_MICRO * costRows.length), count: costRows.length === 0 ? 'no idea-week priced' : ((m) => `$${(m / MICRO).toFixed(4)} (${m.toFixed(2)} micro-dollars)`)(sum(costRows.map((c) => c.micro)) / costRows.length) },
  ];

  return {
    counts: { watch: watchCounts, told, what, answerKey, sameStory, checks: checksOf, repeat, comingUp, sources, cost },
    bars,
    detail: rows.map((x) => ({ key: x.key, ideaId: x.idea.id, week: x.week, held: x.held, reading: x.r.ok, why: x.r.why ?? null, items: x.r.ok ? x.r.n : null })),
  };
}
