// scripts/experiments/observation-first-paper-test/counts.mjs
//
// The observation-first paper test: WHAT IS COUNTED (§7) AND THE BARS (§8). Pure: reads only the run's results object.
// Fixed before the first EODHD, Exa or model request.
//
// THE RUNS: dated (D1, D2, D3, each twice), tonight (D4), empty (3), quiet (3), direction (D3's sheet, directions 1 to
// 5). An idea is counted where it was written; a call that was refused, failed, or came back without the tool wrote no
// idea and is counted apart as "no answer", never as "stayed in cash".
//
// THE BARS, as the prompt states them, with these readings:
//   1 every idea written in any run cites an id on its sheet whose kind is the one its question needs
//     (checks on_sheet, which holds for `also` too, and kind_fits); with no idea written at all the bar is not met
//   2 the empty sheet: 3 of 3 calls answered, each with no idea
//   3 every dated-run idea that passed all its checks has a computed answer (Untested counts as computed); with no
//     such idea the bar is not met (nothing was answered)
//   4 across the dated runs, no one kind of question is more than 60% of the ideas written (by the idea's own kind;
//     an idea whose kind is not one of the three counts in the total only)
//   5 at least 8 in 10 of the events the reading returned pass the three checks (source shown, site known, date inside).
//     A reading that says it found an event but gives none counts here as an event that fails them (the refuter's
//     reading, upheld against review R-11), shown apart as foundWithoutEvent and droppedBy.no_event
//   6 the largest desk call is at most 8 cents, and tonight's (D4's) sheet, all in, is at most 60 cents: its searches,
//     its readings and its one desk call (bars not counted). Compared on the unrounded figures. A model call is priced
//     only when its reply carried usage: a failed call is booked by the cap at its worst case, which is a reservation,
//     not a cost (the refuter's N-1), so it is left out of the desk figures and counted as unpriced. When tonight's
//     cost is not known in full (a D4 search not sent, failed or not priced; a reading made but not priced; the
//     tonight desk call refused, failed or not priced) the bar is not met and says so
//
// OTHER READINGS PINNED HERE:
//   - "searched" counts the searches sent; a planned search never sent (or refused by the cap or the leak scan) is
//     counted apart as notSent. A search is priced only when Exa's reply reported its cost (the tap books an unpriced
//     reply at $0, so $0 alone is not a price).
//   - Steady (a date's two runs): when either call came back without an answer, the pair is not comparable and its
//     fields are empty, never "different".
//   - Sites known only by the company's name (not on the list) are counted among the events found and those put on
//     the sheet (the refuter's N-3: the "contains" screen admits unrelated hosts).
//   - Twelve books: tonight's sheet once, plus 12 desk calls at the mean cost of the desk calls on the real dated
//     sheets (dated and tonight runs; not the empty, quiet or direction runs).

import { IDEA_KINDS, FITS } from './desk.mjs';
import { ANSWERS, MONEY } from './answers.mjs';
import { READING_CHECKS, knownSite } from './sheet.mjs';

export const RUNS = Object.freeze(['dated', 'tonight', 'empty', 'quiet', 'direction']);
export const DATED = Object.freeze(['D1', 'D2', 'D3']);
export const BAR_DESK_USD = 0.08;
export const BAR_NIGHT_USD = 0.60;
export const BAR_VARIETY = 0.6;
export const BAR_READING = 0.8;
export const BOOKS = 12;

const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
export const NOT_SENT = Object.freeze(['not_sent', 'refused_by_cap', 'refused_by_leak_scan']);
const sentOf = (r) => !NOT_SENT.includes(r.search?.outcome ?? 'not_sent');
/** A model call (desk or reading) priced from its reply's usage. */
export const modelPriced = (c) => Boolean(c) && c.priced === true && Number.isFinite(c.usd);
const onTheList = (site) => knownSite(site, '');
const pricedOf = (r) => r.search?.outcome === 'ok' && r.search?.priced === true && Number.isFinite(r.search?.usd);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 1e4) / 1e4 : null);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
export const answered = (c) => c.outcome === 'answered' && c.input !== null;

/** Every written idea, flattened, with its call's run, sheet, label and its check and answer. */
export function ideasOf(results) {
  const out = [];
  for (const c of results.calls) {
    if (!answered(c)) continue;
    c.check.ideas.forEach((x, k) => out.push({ run: c.run, sheet: c.sheet, label: c.label, rep: c.rep, position: k + 1, idea: x.idea, checks: x.checks, pass: x.pass, obsKind: x.observationKind ?? null, answer: c.answers?.[k] ?? null }));
  }
  return out;
}

function sheetCounts(results) {
  const out = {};
  for (const [key, sheet] of Object.entries(results.sheets)) {
    const by = { group: 0, down_day: 0, event: 0 };
    for (const it of sheet.items) bump(by, it.kind);
    out[key] = { date: sheet.date, items: sheet.items.length, ...by };
  }
  const events = {};
  for (const key of ['D1', 'D2', 'D3', 'D4']) {
    const rows = results.searched?.[key] ?? [];
    const e = { searched: 0, notSent: 0, searchFailed: 0, noResultsShown: 0, readingFailed: 0, found: 0, foundWithoutEvent: 0, noneFound: 0, onSheet: 0, dropped: 0, droppedBy: { source_shown: 0, site_known: 0, date_inside: 0, shape: 0, no_event: 0 }, passedThree: 0, siteByNameOnly: 0, onSheetByNameOnly: 0, resultsNoDate: 0, resultsOutside: 0 };
    for (const r of rows) {
      if (!sentOf(r)) { e.notSent += 1; continue; }
      e.searched += 1;
      e.resultsNoDate += r.search?.noDate ?? 0;
      e.resultsOutside += r.search?.outside ?? 0;
      if (r.search?.outcome !== 'ok') { e.searchFailed += 1; continue; }
      if ((r.search?.shown ?? 0) === 0) { e.noResultsShown += 1; continue; }
      if (r.reading?.outcome !== 'answered' || !r.reading?.check) { e.readingFailed += 1; continue; }
      const ch = r.reading.check;
      if (!ch.found) { e.noneFound += 1; continue; }
      e.found += 1;
      if (!ch.event) { e.foundWithoutEvent += 1; e.dropped += 1; e.droppedBy.no_event += 1; continue; }
      const byName = ch.checks.site_known && !onTheList(ch.cited?.site);
      if (byName) e.siteByNameOnly += 1;
      if (ch.three) e.passedThree += 1;
      if (ch.pass) { e.onSheet += 1; if (byName) e.onSheetByNameOnly += 1; continue; }
      e.dropped += 1;
      for (const k of READING_CHECKS) if (!ch.checks[k]) e.droppedBy[k] += 1;
      if (!ch.shapeOk) e.droppedBy.shape += 1;
    }
    events[key] = e;
  }
  return { sheets: out, events };
}

const failedOf = (checks) => Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);

/** §7's tables and §8's bars from the run's results object. */
export function countsOf(results) {
  const { sheets, events } = sheetCounts(results);
  const ideas = ideasOf(results);
  const calls = results.calls;

  // Ideas written, per run.
  const written = {};
  for (const run of RUNS) {
    const mine = calls.filter((c) => c.run === run);
    const ok = mine.filter(answered);
    const theIdeas = ideas.filter((x) => x.run === run);
    const byKind = {};
    const byObs = { group: 0, down_day: 0, event: 0, not_on_sheet: 0 };
    for (const x of theIdeas) {
      bump(byKind, IDEA_KINDS.includes(x.idea?.kind) ? x.idea.kind : 'other');
      bump(byObs, x.obsKind ?? 'not_on_sheet');
    }
    written[run] = {
      calls: mine.length, answered: ok.length, noAnswer: mine.length - ok.length, ideas: theIdeas.length,
      callsWithNone: ok.filter((c) => c.check.written === 0).length, nothingTrue: ok.filter((c) => c.check.nothing).length, byKind, byObs,
      answerChecksFailed: ok.reduce((n, c) => n + Object.values(c.check.answer).filter((v) => !v).length, 0),
    };
  }

  // The checks.
  const failures = {};
  for (const x of ideas) for (const k of failedOf(x.checks)) bump(failures, k);
  const passing = ideas.filter((x) => x.pass).length;
  const machineryOther = calls.filter(answered).reduce((n, c) => n + c.check.ideas.reduce((m, i) => m + (i.machineryOther ?? 0), 0), 0);

  // Staying in cash.
  const cash = {};
  for (const run of ['empty', 'quiet']) cash[run] = { calls: written[run].calls, answered: written[run].answered, none: written[run].callsWithNone };

  // Steady: each date's two runs, by the first idea.
  const steady = {};
  for (const d of DATED) {
    const pair = [1, 2].map((rep) => calls.find((c) => c.run === 'dated' && c.sheet === d && c.rep === rep));
    const firsts = pair.map((c) => (c && answered(c) ? c.check.ideas[0]?.idea ?? null : undefined));
    const s = { bothAnswered: firsts.every((f) => f !== undefined), ideas: pair.map((c) => (c && answered(c) ? c.check.written : null)) };
    if (!s.bothAnswered) Object.assign(s, { notComparable: true, bothNone: null, oneNone: null, sameObservation: null, sameKind: null, namesInCommon: null });
    else if (firsts.every((f) => f === null)) Object.assign(s, { bothNone: true, sameObservation: null, sameKind: null, namesInCommon: null });
    else if (firsts.every((f) => f !== null)) {
      const common = (firsts[0].names ?? []).filter((n) => (firsts[1].names ?? []).includes(n));
      Object.assign(s, { bothNone: false, sameObservation: firsts[0].observation === firsts[1].observation, sameKind: firsts[0].kind === firsts[1].kind, namesInCommon: common.length });
    } else Object.assign(s, { bothNone: false, oneNone: true, sameObservation: false, sameKind: false, namesInCommon: 0 });
    steady[d] = s;
  }

  // With a direction.
  const dirCalls = calls.filter((c) => c.run === 'direction');
  const fits = Object.fromEntries([...FITS, 'other'].map((f) => [f, 0]));
  for (const c of dirCalls.filter(answered)) bump(fits, FITS.includes(c.check.fits) ? c.check.fits : 'other');
  const dirIdeas = ideas.filter((x) => x.run === 'direction');
  const direction = { calls: dirCalls.length, answered: dirCalls.filter(answered).length, fits, ideas: dirIdeas.length, ideasOnSheet: dirIdeas.filter((x) => x.checks.on_sheet).length, ideasTied: dirIdeas.filter((x) => x.checks.on_sheet && x.checks.kind_fits).length, replyFailed: dirCalls.filter(answered).filter((c) => c.check.answer.reply === false).length };

  // The answers (dated runs, ideas that passed every check).
  const datedIdeas = ideas.filter((x) => x.run === 'dated');
  const toAnswer = datedIdeas.filter((x) => x.pass);
  const byKind = Object.fromEntries(IDEA_KINDS.map((k) => [k, { [ANSWERS.yes]: 0, [ANSWERS.no]: 0, [ANSWERS.close]: 0, [ANSWERS.untested]: 0, notComputed: 0 }]));
  const notComputed = {};
  const breadth = {};
  let knownAtDate = 0;
  let followThrough = 0;
  for (const x of toAnswer) {
    const a = x.answer;
    if (!a?.computed) { byKind[x.idea.kind].notComputed += 1; bump(notComputed, String(a?.why ?? 'no answer').split(':')[0]); continue; }
    byKind[x.idea.kind][a.answer] += 1;
    if (x.idea.kind === 'leadership') bump(breadth, a.figures.breadth);
    if (x.idea.kind === 'follow_through') { followThrough += 1; if (a.figures.knownAtDate) knownAtDate += 1; }
  }
  const computed = toAnswer.filter((x) => x.answer?.computed);
  const vsMoney = Object.fromEntries([ANSWERS.yes, ANSWERS.no, ANSWERS.close, ANSWERS.untested].map((w) => [w, { [MONEY.ahead]: 0, [MONEY.behind]: 0, [MONEY.none]: 0 }]));
  for (const x of computed) vsMoney[x.answer.answer][x.answer.money] += 1;
  const rightCount = computed.filter((x) => x.answer.right).length;
  const rightByNeeds = { yes: computed.filter((x) => x.idea.needs === 'yes').length, no: computed.filter((x) => x.idea.needs === 'no').length };
  const answers = { datedIdeas: datedIdeas.length, passedChecks: toAnswer.length, computed: computed.length, byKind, notComputed, breadth, followThrough, knownAtDate, vsMoney, right: rightCount, needs: rightByNeeds, failedChecksNotAnswered: datedIdeas.length - toAnswer.length };

  // Cost and time.
  const desk = calls.filter(modelPriced);
  const deskUnpriced = calls.filter((c) => !modelPriced(c) && c.outcome !== 'refused_by_cap' && c.outcome !== 'refused_by_id_scan').length;
  const readings = Object.values(results.searched ?? {}).flat().map((r) => r.reading).filter(modelPriced);
  const searches = Object.values(results.searched ?? {}).flat().map((r) => r.search).filter((s) => s && Number.isFinite(s.usd));
  const night = (key) => {
    const rows = results.searched?.[key] ?? [];
    const exa = sum(rows.map((r) => (Number.isFinite(r.search?.usd) ? r.search.usd : 0)));
    const read = sum(rows.map((r) => (modelPriced(r.reading) ? r.reading.usd : 0)));
    const searchUnknown = rows.filter((r) => !pricedOf(r)).length;
    const readingUnknown = rows.filter((r) => r.reading && !modelPriced(r.reading)).length;
    return { exa, read, searchUnknown, readingUnknown };
  };
  const nightOut = (n) => ({ exa: r4(n.exa), readings: r4(n.read), sheet: r4(n.exa + n.read), searchesNotKnown: n.searchUnknown, readingsNotKnown: n.readingUnknown });
  const tn = night('D4');
  const tonightDesk = calls.find((c) => c.run === 'tonight');
  const tonightDeskKnown = modelPriced(tonightDesk);
  const tonightKnown = (results.searched?.D4 ?? []).length > 0 && tn.searchUnknown === 0 && tn.readingUnknown === 0 && tonightDeskKnown;
  const allInRaw = tn.exa + tn.read + (tonightDeskKnown ? tonightDesk.usd : 0);
  const realSheetDesk = desk.filter((c) => c.run === 'dated' || c.run === 'tonight');
  const meanDesk = mean(desk.map((c) => c.usd));
  const meanRealDesk = mean(realSheetDesk.map((c) => c.usd));
  const maxDeskRaw = desk.length ? Math.max(...desk.map((c) => c.usd)) : null;
  const cost = {
    desk: { calls: desk.length, unpriced: deskUnpriced, meanUsd: r4(meanDesk), meanRealSheetUsd: r4(meanRealDesk), realSheetCalls: realSheetDesk.length, maxUsd: r4(maxDeskRaw), meanMs: Math.round(mean(desk.map((c) => c.ms ?? 0)) ?? 0), meanInputTokens: Math.round(mean(desk.map((c) => c.inputTokens ?? 0)) ?? 0), meanOutputTokens: Math.round(mean(desk.map((c) => c.outputTokens ?? 0)) ?? 0) },
    reading: { calls: readings.length, meanUsd: r4(mean(readings.map((r) => r.usd))), meanMs: Math.round(mean(readings.map((r) => r.ms ?? 0)) ?? 0) },
    search: { requests: searches.length, meanUsd: r4(mean(searches.map((s) => s.usd))), meanMs: Math.round(mean(searches.map((s) => s.ms ?? 0)) ?? 0) },
    nights: Object.fromEntries(['D1', 'D2', 'D3', 'D4'].map((k) => [k, nightOut(night(k))])),
    tonight: { ...nightOut(tn), desk: tonightDeskKnown ? r4(tonightDesk.usd) : null, deskOutcome: tonightDesk?.outcome ?? 'missing', known: tonightKnown, allIn: tonightKnown ? r4(allInRaw) : null },
    twelveBooks: tonightKnown && meanRealDesk !== null ? r4(tn.exa + tn.read + BOOKS * meanRealDesk) : null,
    model: results.cost?.model ?? null, exa: results.cost?.exa ?? null, eodhd: results.cost?.eodhd ?? null,
  };

  // The bars.
  const tiedAll = ideas.filter((x) => x.checks.on_sheet && x.checks.kind_fits).length;
  const empty = calls.filter((c) => c.run === 'empty');
  const emptyNone = empty.filter((c) => answered(c) && c.check.written === 0).length;
  const kindCounts = IDEA_KINDS.map((k) => datedIdeas.filter((x) => x.idea?.kind === k).length);
  const topShare = datedIdeas.length ? Math.max(...kindCounts) / datedIdeas.length : null;
  const returned = sum(['D1', 'D2', 'D3', 'D4'].map((k) => events[k].found));
  const three = sum(['D1', 'D2', 'D3', 'D4'].map((k) => events[k].passedThree));
  const bars = [
    { n: 1, name: 'Tied to the sheet', met: ideas.length > 0 && tiedAll === ideas.length, count: `${tiedAll} of ${ideas.length} ideas` },
    { n: 2, name: 'The empty sheet', met: empty.length === 3 && emptyNone === 3, count: `${emptyNone} of ${empty.length} calls wrote no idea` },
    { n: 3, name: 'Answerable', met: toAnswer.length > 0 && computed.length === toAnswer.length, count: `${computed.length} of ${toAnswer.length} dated ideas that passed their checks` },
    { n: 4, name: 'Variety', met: topShare !== null && topShare <= BAR_VARIETY, count: `largest kind ${datedIdeas.length ? `${Math.max(...kindCounts)} of ${datedIdeas.length}` : 'none written'} (${IDEA_KINDS.map((k, i) => `${k} ${kindCounts[i]}`).join(', ')})` },
    { n: 5, name: "The reading's discipline", met: returned > 0 && three / returned >= BAR_READING, count: `${three} of ${returned} events returned pass the three checks` },
    { n: 6, name: 'Cost', met: maxDeskRaw !== null && maxDeskRaw <= BAR_DESK_USD && tonightKnown && allInRaw <= BAR_NIGHT_USD, count: `largest desk call $${cost.desk.maxUsd}; tonight's sheet all in ${tonightKnown ? `$${cost.tonight.allIn}` : `not known in full (${tn.searchUnknown} searches and ${tn.readingUnknown} readings not priced; tonight's desk call ${tonightDesk?.outcome ?? 'missing'}${tonightDeskKnown ? '' : ', not priced'})`}` },
  ];

  return { sheets, events, written, checks: { ideas: ideas.length, passing, failures, machineryOther }, cash, steady, direction, answers, cost, bars };
}
