// scripts/idea-page/build-sample-views.mjs
//
// THE IDEA'S PAGE, slice I1 — THE TWELVE SAMPLE VIEWS (spec V1.1 §7, with Amendments A and B). It writes them to
// src/components/IdeaPage/__fixtures__/ideaView.NN.short-name.json, or checks the files on disk against what it would write.
//
//   node scripts/idea-page/build-sample-views.mjs --check    compare; exit 1 on any difference
//   node scripts/idea-page/build-sample-views.mjs --write    write the twelve files
//
// Any other argument prints the usage line and stops. It reads no credential and touches no network: every value below is
// invented here (RP-20), and the book's code it calls only formats.
//
// THE ONE CANONICAL FORM (so the Practice Field's view tests can reproduce each file byte for byte): JSON.stringify(view,
// null, 2) and one line feed, UTF-8, keys in the order of Appendix A.
//
// WHOSE WORDS (RP-4). A line the book has today is made by the book's own exported code: its formatters (bookView.js
// dayLabel, pctText, signedAmount, moneyText, deskNamesOf, deskOwnWords) and its written lines (bookViewCopy.js). Where
// the book makes a line in code it does not export, the line is written here in exactly the form that code gives, and
// marked "Form copied" below; the build report lists every one. A line the book does not have yet takes the spec's §5
// wording (NEW_LINES).
//
// This is the only file of the slice that imports from api/. Nothing at run time imports it.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  dayLabel, pctText, signedAmount, moneyText, deskNamesOf, deskOwnWords, NEAR_LINE_PCT,
} from '../../api/_utils/practiceField/bookView.js';
import {
  BUYS_NEXT_WINDOW, SLOT_NAMES, SOURCE_CHIPS, COMPARISON_NAMES, NAME_SENTENCES, GROUP_LINES,
  QUALITY_REASONS, THESIS_BY_FOUNDER, EXIT_NOT_CARRIED, SELLING_WORDS, SELLS_NEXT_WINDOW,
} from '../../api/_utils/practiceField/bookViewCopy.js';
import { sessionAfter, slotSessions } from '../../api/_utils/practiceField/windows.js';
import { deskOfSlot } from '../../api/_utils/practiceField/agentConfig.js';
import { ALL_TICKERS } from '../../api/_utils/rankingConfig.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
/** Where the samples live. */
export const FIXTURES_DIR = path.join(REPO, 'src', 'components', 'IdeaPage', '__fixtures__');
/** The usage line. */
export const USAGE = 'Usage: node scripts/idea-page/build-sample-views.mjs --check | --write';

/** The house universe's symbols (rankingConfig.js ALL_TICKERS): no sample's name may be one (RP-20). */
export function houseSymbols() {
  return new Set(ALL_TICKERS);
}

// ── THE BOOK'S FORMS THAT ARE NOT EXPORTED (Form copied) ─────────────────────────────────────────────────────────────

/** Form copied: bookView.js PRICE and priceText (:274, :326), a price with two decimals, or null. */
const PRICE = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const priceText = (p) => (Number.isFinite(p) ? PRICE.format(p) : null);
/** Form copied: bookView.js SHARES (:283). */
const SHARES = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 6 });
/** Form copied: bookView.js GAUGE_FULL_PCT (:121). */
const GAUGE_FULL_PCT = 20;
/** Form copied: bookView.js dirOfText (:382): a percent that rounded to zero carries no sign, and so no colour. */
const MINUS = '−';
const dirOfText = (text, n) => (text.startsWith('+') || text.startsWith(MINUS) ? Math.sign(n) : 0);
/** Form copied: bookView.js groupOf (:638), the slot's label. */
const slotLabelOf = (slot, sessions) => `${SLOT_NAMES[slot]} · ${sessions} sessions`;
/** Form copied: bookView.js groupOf (:683), the names joined. */
const namesTextOf = (names) => names.map((n) => n.symbol).join(' · ');
/** Form copied: bookView.js comparisonName (:563): a sector fund by its symbol, else the plain name. */
const comparisonNameOf = (comparison) => COMPARISON_NAMES[comparison] ?? comparison;
/** Form copied: bookView.js nameView's distance text (:550-552), a percent with one decimal and no sign. */
const unsignedPct1 = (n) => pctText(n, 1).replace(/^\+/, '');

// ── THE NEW LINES (spec §5, the design's wording) ───────────────────────────────────────────────────────────────────

export const NEW_LINES = Object.freeze({
  soFar: 'So far',
  gainOrLoss: 'Gain or loss',
  /** Amendment D IE-2 (Astra AS-4): the first mark's second label, "Gap to {fund}", where the design's was "Against". */
  against: (comparison) => `Gap to ${comparison}`,
  held: (n) => (n === 0 ? 'Not shaken yet' : n === 1 ? 'Held through 1 shake' : `Held through ${n} shakes`),
  legend: Object.freeze({ shake: 'Shook it', sold_at_line: 'Sold at its line', delisted: 'Removed by a delisting' }),
  shakeFact: (range, fell, symbol, move) => `${range} · fell ${unsignedPct1(fell)} · ${symbol} ${move < 0 ? 'fell' : 'rose'} ${unsignedPct1(Math.abs(move))}`,
  fellAlone: 'Fell alone',
  fellWith: (name) => `Fell with ${name}`,
  morePins: (n) => `${n} more shakes`,
  noPins: 'Nothing has shaken it yet.',
  nightCall: 'Said that night',
  noCall: 'No call that night',
  lastNight: 'Last night',
  /** Amendment E IF-2: every apostrophe of the builder's own lines is the curly ’, as the desk names the view sends. */
  thesisParts: Object.freeze({
    observation: 'What it saw', question: 'The question', wrongIf: 'Wrong if',
    ifItWorks: 'If it works', ifItDoesnt: 'If it doesn’t', riskLimit: 'Risk limit',
  }),
  review: (date) => `Review date · ${date}`,
  itsLine: 'Its line',
  /** Amendment B IB-5: the chart key's name for the idea's own line. */
  thisIdea: 'This idea',
  /** Amendment B IB-6: the thesis's heading. */
  thesisLabel: 'The thesis, as written',
  /** Amendment B IB-4: a sale's and a delisting's pin facts, the date of the pin's `to` close first. */
  soldAtLinePin: (date, symbol) => `${date} · ${symbol} sold at its line by code`,
  delistedWaitingPin: (date, symbol) => `${date} · ${symbol} delisted · code sells it when a price comes`,
  closedByDelistingPin: (date, symbol) => `${date} · ${symbol} closed by its delisting`,
  /** Amendment D IE-1 (Astra AS-1): the chart key's date, when the last close is not final; after the book's MARKS_AS_OF. */
  asOf: (date) => `As of ${date}`,
  /**
   * Amendment D IE-3 (Astra AS-6): a held name's distance above its line, the twin of the book's NAME_SENTENCES.belowLine,
   * in place of the book's "{pct} away". For the idea's view only: the hub keeps the book's line.
   */
  aboveLine: (pct) => `${pct} above its line`,
  /**
   * Amendment D IE-4 (Astra AS-5): a failed night, in place of the book's FAILED_CHECK.sentence, for the idea's view's
   * nights only. The book's CODE_FALLBACK_NOTE, the hub's sentence and the stored note keep theirs. Its apostrophe is the
   * curly ’ (Amendment E IF-2).
   */
  failedNight: (desk) => `${desk} could not complete that night’s check.`,
});

/** "5 to 6 Nov" (§5): one month named once; "28 Nov to 1 Dec" across two. */
function rangeOf(fromDate, toDate) {
  const a = dayLabel(fromDate);
  const b = dayLabel(toDate);
  if (fromDate === toDate) return a;
  return a.split(' ')[1] === b.split(' ')[1] ? `${a.split(' ')[0]} to ${b}` : `${a} to ${b}`;
}

// ── THE INVENTED BOOK ───────────────────────────────────────────────────────────────────────────────────────────────

/** The invented agent's given name: its desk reads "Pellow’s desk" (deskNamesOf). */
const AGENT_NAME = 'Pellow';
const DESK_NAMES = deskNamesOf({ agentName: AGENT_NAME });
/** The most pins a view sends (RP-8). */
const MAX_PINS = 5;
const round2 = (n) => Math.round(n * 100) / 100;
const cents = (shares, price) => Math.round(shares * price * 100);
/** Every chart value a sample states must be the one its names give: a difference stops the build, naming both. */
const DISAGREEMENTS = [];
function agree(spec, stated, given, where) {
  if (stated !== given) DISAGREEMENTS.push(`${spec.file}: ${where} is ${stated}, its names give ${given}`);
}

// ── ONE VIEW ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A figure of the first mark: { label, text, sub, dir }: the percent, and the amount in whole cents. */
function figureOf(label, pct, amountCents) {
  const text = pctText(pct);
  return { label, text, sub: signedAmount(amountCents).text, dir: dirOfText(text, pct) };
}

// THE IDEA'S VALUE, FROM ITS NAMES (so the first mark, the chart's last two closes and the name tiles agree, as a real
// book's would). The starting amount is what the names cost: each sample's book invests its whole reserve. At a close,
// a held name counts at its mark (`mark` at the last close, `prevMark` at the one before), a sold name at the price it
// sold for, and a waiting or delisted name at its carried mark. The sale price and the carried mark are invented here
// and never shown: the book's view does not send them.
const startCentsOf = (names) => names.reduce((sum, n) => sum + cents(n.shares, n.avgCost ?? n.fill), 0);
function valueCentsOf(names, field) {
  return names.reduce((sum, n) => {
    if (n.state === 'held' || n.state === 'line_hit') return sum + cents(n.shares, n[field]);
    if (n.state === 'sold_line' || n.state === 'sold') return sum + cents(n.shares, n.salePrice);
    return sum + cents(n.shares, n.carried);
  }, 0);
}
/** Percent from the starting amount, as the book measures a row's gap (bookViewScenes: gap * 100 / capital). */
const pctFrom = (amountCents, startCents) => (amountCents * 100) / startCents;

/** A figure of the chart's key: { label, text, dir }. */
function keyOf(label, pct) {
  const text = pctText(pct);
  return { label, text, dir: dirOfText(text, pct) };
}

/** One name, every field the book sends for its state (Amendment A IA-11; bookView.js nameView :503-559, groupOf :648). */
function nameOf(n, dateOf, dayBase) {
  const entry = priceText(n.avgCost ?? null);
  const line = priceText(n.level ?? null);
  const shares = n.shares === undefined ? undefined : SHARES.format(n.shares);
  switch (n.state) {
    case 'entering':
      return { symbol: n.symbol, state: 'entering', text: BUYS_NEXT_WINDOW, isNew: false };
    case 'bought_today':
      return { symbol: n.symbol, isNew: true, state: 'bought_today', text: NAME_SENTENCES.boughtToday, mark: null, entry, line, shares };
    case 'waiting':
      return {
        symbol: n.symbol, isNew: false, state: 'waiting', text: NAME_SENTENCES.waiting,
        waitingReason: QUALITY_REASONS[n.quality](n.symbol, dayLabel(dateOf(n.at))), mark: null, entry, line, shares,
      };
    case 'delisted':
      return { symbol: n.symbol, isNew: false, state: 'delisted', text: NAME_SENTENCES.delistedWaiting, mark: null, entry, line, shares };
    case 'sold_line':
      return { symbol: n.symbol, isNew: false, state: 'sold_line', text: NAME_SENTENCES.soldAtLine(dayLabel(dateOf(n.soldAt))), mark: null, entry: priceText(n.fill), line };
    case 'sold':
      return { symbol: n.symbol, isNew: false, state: 'sold', text: NAME_SENTENCES.closedByDelisting(dayLabel(dateOf(n.soldAt))), mark: null, entry: priceText(n.fill), line };
    case 'held':
    case 'line_hit': {
      const valueCents = cents(n.shares, n.mark);
      const costCents = cents(n.shares, n.avgCost);
      const distancePct = Number.isFinite(n.level) && n.mark > 0 ? ((n.mark - n.level) * 100) / n.mark : null;
      const out = {
        symbol: n.symbol,
        isNew: false,
        state: 'held',
        mark: priceText(n.mark),
        plOpen: signedAmount(valueCents - costCents),
        plDay: dayBase ? signedAmount(valueCents - cents(n.shares, n.prevMark)) : null,
        shares,
        positionValue: moneyText(valueCents),
        entry,
        line,
        distance: distancePct === null ? null : {
          text: distancePct < 0 ? NAME_SENTENCES.belowLine(unsignedPct1(-distancePct)) : NEW_LINES.aboveLine(unsignedPct1(distancePct)),
          near: distancePct < NEAR_LINE_PCT,
          gauge: Math.max(0, 1 - Math.min(1, Math.max(0, distancePct) / GAUGE_FULL_PCT)),
        },
      };
      return n.state === 'line_hit' ? { ...out, state: 'line_hit', text: NAME_SENTENCES.lineHit } : out;
    }
    default:
      throw new Error(`no name state ${n.state}`);
  }
}

/** The book's call object (bookView.js callOf :620-630). */
function callOf(night, dateOf) {
  const call = {
    kind: night.call,
    text: deskOwnWords(night.reason, { names: DESK_NAMES }),
    deskName: DESK_NAMES.shadow.name,
    date: dayLabel(dateOf(night.i)),
  };
  if (night.call === 'Exit' && night.outcome !== 'exit_settled') call.notCarriedOut = EXIT_NOT_CARRIED(night.outcome);
  return call;
}

/** The view's night: { i, label, kind, call } or { i, label, kind, text }. */
function nightOf(night, dateOf) {
  const head = { i: night.i, label: dayLabel(dateOf(night.i)), kind: night.kind };
  if (night.kind === 'call') return { ...head, call: callOf(night, dateOf) };
  if (night.kind === 'failed') return { ...head, text: NEW_LINES.failedNight(DESK_NAMES.shadow.name) };
  return { ...head, text: NEW_LINES.noCall };
}

/** A sale's or a delisting's pin fact (Amendment B IB-4). Its pin starts and ends at `at`, so this is the `to` close's date. */
function eventFact(event, dateOf) {
  const date = dayLabel(dateOf(event.at));
  if (event.kind === 'sold_at_line') return NEW_LINES.soldAtLinePin(date, event.symbol);
  if (event.waiting) return NEW_LINES.delistedWaitingPin(date, event.symbol);
  return NEW_LINES.closedByDelistingPin(date, event.symbol);
}

/**
 * Amendment B IB-1: a line's percent change from one close to another. A point's value is 1 + its percent / 100, so the
 * change is the ratio of the two values, less one, in percent. Written in the amendment's own order, so a reader that
 * computes it the same way gets the same number to the last bit.
 */
const changePct = (a, b) => ((1 + b / 100) / (1 + a / 100) - 1) * 100;

/**
 * The view's pins (RP-8): every sale and delisting, then the newest shakes, at most five, oldest first. A shake's fall
 * and its comparison's move are each line's percent change between the chart's own two closes (both final; IB-1).
 */
function pinsOf(spec, dateOf, nights, points) {
  const at = (i) => {
    const p = points.find((q) => q.i === i);
    if (!p?.final) throw new Error(`${spec.file}: a shake ends on session ${i}, which is not a final close`);
    return p;
  };
  const comparison = comparisonNameOf(spec.comparison);
  const events = (spec.events || []).map((e) => ({ kind: e.kind, from: e.at, to: e.at, fact: eventFact(e, dateOf) }));
  const shakes = spec.shakesLive ? [...(spec.shakes || [])].sort((a, b) => a.to - b.to) : [];
  const shown = shakes.slice(Math.max(0, shakes.length - (MAX_PINS - events.length)));
  const shakePins = shown.map((s) => ({
    kind: 'shake',
    from: s.from,
    to: s.to,
    fact: NEW_LINES.shakeFact(
      rangeOf(dateOf(s.from), dateOf(s.to)),
      -changePct(at(s.from).idea, at(s.to).idea),
      comparison,
      changePct(at(s.from).context, at(s.to).context),
    ),
    tag: s.with ? NEW_LINES.fellWith(s.with) : NEW_LINES.fellAlone,
  }));
  const pins = [...events, ...shakePins].sort((a, b) => (a.from - b.from) || (a.to - b.to)).map((p) => {
    const night = nights.findIndex((n) => n.i === p.to);
    return night >= 0 ? { ...p, night } : p;
  });
  return { pins, notShown: shakes.length - shown.length, shakeCount: shakes.length };
}

/** The view of one invented idea, keys in the order of Appendix A. */
function viewOf(spec) {
  const sessions = slotSessions(spec.slot);
  // Session i's date. The book's sessionAfter walks one session at a time (windows.js:48), so session i is one
  // session after session i − 1: the walk is made once per sample, not once per date.
  const dates = [sessionAfter(spec.entry, 0)];
  const dateOf = (i) => {
    while (dates.length <= i) dates.push(sessionAfter(dates[dates.length - 1], 1));
    return dates[i];
  };
  const desk = deskOfSlot(spec.slot);
  const running = spec.state === 'holding' || spec.state === 'selling';
  // A held name's P/L Day takes the close before as its base: when that close is not final, the book sends no figure
  // (bookView.js nameView: prevOk, with ledgerHeld of the row before).
  const beforeLast = spec.points ? spec.points[spec.points.length - 2] : undefined;
  const names = spec.names.map((n) => nameOf(n, dateOf, beforeLast !== null));
  const thesis = {
    label: NEW_LINES.thesisLabel,
    text: spec.thesis.author === 'agent' ? deskOwnWords(spec.thesis.text, { names: DESK_NAMES }) : spec.thesis.text,
    byline: spec.thesis.author === 'agent' ? DESK_NAMES[desk].name : THESIS_BY_FOUNDER,
    date: dayLabel(spec.thesis.admitted),
  };
  for (const [key, text] of Object.entries(spec.thesis.parts || {})) thesis[key] = { label: NEW_LINES.thesisParts[key], text };

  const view = {
    version: 1,
    state: spec.state,
    slot: spec.slot,
    place: 1,
    slotLabel: slotLabelOf(spec.slot, sessions),
    desk,
    deskName: DESK_NAMES[desk].name,
    kind: spec.kind,
    subject: spec.subject,
    namesText: namesTextOf(names),
    source: SOURCE_CHIPS[spec.source],
  };
  // Amendment B IB-6: the selling line, exactly as the book sends it (bookView.js groupOf :685-688), and only then.
  if (spec.state === 'selling') view.selling = { word: SELLING_WORDS[spec.endpointKind] ?? SELLING_WORDS.due_session, rest: SELLS_NEXT_WINDOW };
  view.thesis = thesis;
  const nights = (spec.nights || []).map((n) => nightOf(n, dateOf));
  if (!running) {
    Object.assign(view, { shakesLive: spec.shakesLive, held: null, chart: null, pins: [], pinsLegend: [] });
    Object.assign(view, { nights, nightLabels: { call: NEW_LINES.nightCall, last: NEW_LINES.lastNight }, names });
    return view;
  }

  // The chart: points as given; the key and the first mark from the last final close.
  const points = spec.points.map((p, i) => (p === null
    ? { i, idea: null, context: null, final: false }
    : { i, idea: p[0], context: p[1], final: true }));
  const lastFinal = [...points].reverse().find((p) => p.final);
  const last = points[points.length - 1];
  const comparison = comparisonNameOf(spec.comparison);
  if (last.final) {
    // The last close is final: the first mark's two figures, from the names. The chart's last two closes must say the
    // same (checked here, so a sample cannot drift from its own names).
    const startCents = startCentsOf(spec.names);
    const nowCents = valueCentsOf(spec.names, 'mark');
    const before = points[points.length - 2];
    agree(spec, last.idea, round2(pctFrom(nowCents - startCents, startCents)), `point ${last.i}`);
    if (before?.final) agree(spec, before.idea, round2(pctFrom(valueCentsOf(spec.names, 'prevMark') - startCents, startCents)), `point ${before.i}`);
    // A sold name counts at its sale price at both closes, so its sale must come before the earlier of the two.
    for (const n of spec.names) if (Number.isInteger(n.soldAt) && before && n.soldAt >= before.i) agree(spec, n.soldAt, `before ${before.i}`, `${n.symbol}'s sale`);
    const comparisonCents = Math.round((startCents * (100 + last.context)) / 100);
    view.soFar = {
      label: NEW_LINES.soFar,
      gainOrLoss: figureOf(NEW_LINES.gainOrLoss, last.idea, nowCents - startCents),
      against: figureOf(NEW_LINES.against(comparison), pctFrom(nowCents - comparisonCents, startCents), nowCents - comparisonCents),
    };
  } else {
    view.soFar = { label: NEW_LINES.soFar, waiting: QUALITY_REASONS[spec.waiting.quality](spec.waiting.symbol, dayLabel(dateOf(last.i))) };
  }
  const { pins, notShown, shakeCount } = pinsOf(spec, dateOf, nights, points);
  view.shakesLive = spec.shakesLive;
  view.held = spec.shakesLive ? { text: NEW_LINES.held(shakeCount), form: shakeCount === 0 ? 'none' : 'shaken' } : null;
  // Amendment D IE-1: the key's figures are the last final close's, so when the last close is not final the key says
  // which close they are from, in the book's date form.
  const key = { idea: keyOf(NEW_LINES.thisIdea, lastFinal.idea), context: keyOf(comparison, lastFinal.context) };
  if (!last.final) key.asOf = NEW_LINES.asOf(dayLabel(dateOf(lastFinal.i)));
  const chart = {
    points,
    sessions,
    key,
    labels: { entry: dayLabel(dateOf(0)), today: dayLabel(dateOf(last.i)), review: NEW_LINES.review(dayLabel(dateOf(sessions))) },
  };
  if (spec.names.length === 1) {
    const [only] = spec.names;
    chart.line = { label: NEW_LINES.itsLine, at: round2(((only.level - only.avgCost) * 100) / only.avgCost) };
  }
  view.chart = chart;
  view.pins = pins;
  view.pinsLegend = ['shake', 'sold_at_line', 'delisted']
    .filter((kind) => pins.some((p) => p.kind === kind))
    .map((kind) => ({ kind, text: NEW_LINES.legend[kind] }));
  if (notShown > 0) view.morePins = NEW_LINES.morePins(notShown);
  if (spec.shakesLive && pins.length === 0) view.noPins = NEW_LINES.noPins;
  view.nights = nights;
  view.nightLabels = { call: NEW_LINES.nightCall, last: NEW_LINES.lastNight };
  view.names = names;
  const day = last.i;
  view.foot = { day, of: sessions, progress: sessions > 0 ? day / sessions : 0, text: GROUP_LINES.sessionsLeft(sessions - day) };
  return view;
}

// ── THE TWELVE (spec §7). Every company, symbol, agent and word is invented (RP-20). ───────────────────────────────────

const hold = (i, reason) => ({ i, kind: 'call', call: 'Hold', reason });

const SAMPLES = Object.freeze([
  {
    file: 'ideaView.01.full-page.json',
    state: 'holding', slot: 'medium', entry: '2026-11-02', source: 'market_scan',
    kind: 'Turnaround', subject: 'Corvane Systems after its plant reopens',
    thesis: {
      author: 'agent', admitted: '2026-10-30',
      text: 'Corvane’s Delford plant restarted in October after 4 months shut. Orders it turned away over the summer should return within 6 weeks, and the price still treats the plant as closed.',
    },
    comparison: 'XLI',
    points: [[0.42, 0.18], [1.10, 0.35], [1.73, 0.61], [2.05, 0.90], [2.61, 1.02], [2.48, 1.14], [-2.62, 1.54], [-1.20, 1.40], [0.35, 1.62], [1.88, 1.71], [2.95, 1.79], [3.40, 1.85]],
    shakesLive: true,
    shakes: [{ from: 5, to: 6 }],
    nights: [
      hold(0, 'Bought at the open. Nothing to do yet but watch the new orders.'),
      hold(1, 'Freight records show the plant shipping again. Holding.'),
      hold(2, 'Up again, and the line is far below. Holding.'),
      hold(3, 'No news today. Holding.'),
      hold(4, 'A supplier confirmed new orders this week. Holding.'),
      hold(5, 'A quiet day. The line is 9% away.'),
      hold(6, 'The fall came with a rival’s recall, not with any news from Corvane. Holding; the line is still 4% away.'),
      hold(7, 'Part of yesterday’s fall came back. Holding.'),
      hold(8, 'Back above the entry. Holding.'),
      hold(9, 'Orders are tracking the plan. Holding.'),
      hold(10, 'Nothing in the thesis has changed. Holding.'),
      hold(11, 'Holding into Friday’s order count.'),
    ],
    names: [{ symbol: 'QZRV', state: 'held', shares: 250, avgCost: 40.00, mark: 41.36, prevMark: 41.18, level: 37.40 }],
  },
  {
    file: 'ideaView.02.no-shakes-yet.json',
    state: 'holding', slot: 'medium', entry: '2026-11-04', source: 'founder_fixture',
    kind: 'Basket', subject: '3 grocers on thin margins',
    thesis: {
      author: 'founder', admitted: '2026-11-03',
      text: 'Food costs fell for 3 months while shelf prices held. The grocers with the thinnest margins gain the most from that gap.',
    },
    comparison: 'frozen_basket',
    points: [[0.12, 0.05], [0.40, 0.22], [0.31, 0.30], [0.66, 0.41], [0.90, 0.38], [1.12, 0.52], [1.05, 0.60], [1.34, 0.71], [1.21, 0.77], [1.47, 0.80]],
    shakesLive: true,
    shakes: [],
    nights: [
      hold(8, 'A dip today, but all 3 names are still above their entry. Holding.'),
      hold(9, 'Margins reported so far match the thesis. Holding.'),
    ],
    names: [
      { symbol: 'ZXLM', state: 'held', shares: 300, avgCost: 18.20, mark: 18.55, prevMark: 18.49, level: 16.90 },
      { symbol: 'JQVA', state: 'held', shares: 200, avgCost: 25.40, mark: 25.71, prevMark: 25.66, level: 23.60 },
      { symbol: 'VQKD', state: 'held', shares: 150, avgCost: 31.00, mark: 31.38, prevMark: 31.30, level: 28.75 },
    ],
  },
  {
    file: 'ideaView.03.name-tiles.json',
    state: 'holding', slot: 'medium', entry: '2026-11-02', source: 'research',
    kind: 'Sector', subject: 'Building materials before the spring season',
    thesis: {
      author: 'agent', admitted: '2026-10-30',
      text: 'Builders order brick, ore and lime 3 months before spring. All 4 names trade below last year’s prices while their order books are fuller.',
    },
    comparison: 'XLB',
    points: [[0.20, 0.10], [0.55, 0.32], [0.81, 0.45], [0.62, 0.51], [1.15, 0.66], [1.40, 0.72], [1.22, 0.80], [1.30, 0.85], [-2.10, 0.65], [-1.45, 0.70], [-1.31, 0.76], [-1.28, 0.81]],
    shakesLive: true,
    shakes: [{ from: 7, to: 8, with: 'XLB' }],
    events: [{ kind: 'sold_at_line', symbol: 'KQZT', at: 8 }],
    nights: [
      hold(8, 'KQZT sold at its line this morning. The other 3 hold; WQXE is close to its own line.'),
      hold(11, 'WQXE is still near its line. Holding the 3 that remain.'),
    ],
    names: [
      { symbol: 'QJWB', state: 'held', shares: 100, avgCost: 44.00, mark: 46.10, prevMark: 45.80, level: 40.10 },
      { symbol: 'WQXE', state: 'held', shares: 200, avgCost: 31.50, mark: 30.20, prevMark: 30.40, level: 30.00 },
      { symbol: 'YQZL', state: 'held', shares: 150, avgCost: 22.80, mark: 23.05, prevMark: 22.95 },
      { symbol: 'KQZT', state: 'sold_line', shares: 120, fill: 22.10, level: 20.50, soldAt: 8, salePrice: 20.42 },
    ],
  },
  {
    file: 'ideaView.04.shakes-not-live.json',
    state: 'holding', slot: 'long', entry: '2026-10-26', source: 'agent_prior_ideas',
    kind: 'Energy', subject: 'Pipelines after the rate cut',
    thesis: {
      author: 'agent', admitted: '2026-10-23',
      text: 'Pipeline owners carry long debt. A lower rate cuts their costs before it shows in their earnings.',
    },
    comparison: 'XLE',
    points: [[0.30, 0.25], [0.52, 0.41], [0.47, 0.60], [0.95, 0.72], [1.31, 0.95], [1.08, 1.10], [0.74, 1.02], [0.55, 0.98], [-0.62, 1.05], [-1.80, 1.12], [-1.15, 1.30], [-0.70, 1.41], [-0.21, 1.38], [0.36, 1.52], [0.88, 1.60], [1.24, 1.71]],
    shakesLive: false,
    events: [{ kind: 'sold_at_line', symbol: 'QWPL', at: 9 }],
    nights: [
      hold(9, 'QWPL sold at its line. XQDN holds; its own line is 13% away.'),
      hold(15, 'XQDN has recovered the fall. Holding.'),
    ],
    names: [
      { symbol: 'XQDN', state: 'held', shares: 120, avgCost: 52.30, mark: 57.14, prevMark: 56.77, level: 47.20 },
      { symbol: 'QWPL', state: 'sold_line', shares: 160, fill: 36.40, level: 33.80, soldAt: 9, salePrice: 33.71 },
    ],
  },
  {
    file: 'ideaView.05.last-close-not-final.json',
    state: 'holding', slot: 'medium', entry: '2026-11-03', source: 'market_scan',
    kind: 'Stock', subject: 'Ravenquist Rail',
    thesis: {
      author: 'agent', admitted: '2026-11-02',
      text: 'Ravenquist moves grain for 3 of the largest farm co-ops. The harvest ran late, so its busiest weeks are still ahead.',
    },
    comparison: 'XLI',
    points: [[0.25, 0.12], [0.61, 0.30], [1.02, 0.44], [1.30, 0.51], [-2.90, 0.81], [-2.10, 0.90], [-1.32, 0.95], [-0.48, 1.01], [0.20, 1.10], [0.77, 1.16], null],
    shakesLive: true,
    shakes: [{ from: 3, to: 4 }],
    waiting: { symbol: 'QRVN', quality: 'carried_forward' },
    nights: [
      hold(4, 'The fall followed a weather report, not the company. Holding.'),
      hold(9, 'Loadings are rising as the harvest moves. Holding.'),
      hold(10, 'No closing price came in today. Nothing changes until it does.'),
    ],
    names: [{ symbol: 'QRVN', state: 'waiting', quality: 'carried_forward', at: 10, shares: 180, avgCost: 33.20, level: 30.10 }],
  },
  {
    file: 'ideaView.06.entering.json',
    state: 'entering', slot: 'medium', source: 'market_scan',
    kind: 'Stock', subject: 'Quarrabel Mills',
    thesis: {
      author: 'agent', admitted: '2026-11-17',
      text: 'Quarrabel signed a 5-year supply deal last week. The price moved less than the deal is worth.',
    },
    shakesLive: true,
    names: [{ symbol: 'QXRB', state: 'entering' }],
  },
  {
    file: 'ideaView.07.bought-today.json',
    state: 'bought_today', slot: 'medium', source: 'conversation',
    kind: 'Supplies', subject: '2 clinic suppliers after the tender',
    thesis: {
      author: 'agent', admitted: '2026-11-16',
      text: 'Both suppliers won places on the regional tender in November. Their shares have not moved since the award.',
    },
    shakesLive: true,
    names: [
      { symbol: 'ZJRK', state: 'bought_today', shares: 150, avgCost: 31.40, level: 28.90 },
      { symbol: 'XZPH', state: 'bought_today', shares: 90, avgCost: 52.75, level: 48.60 },
    ],
  },
  {
    file: 'ideaView.08.selling-and-waiting.json',
    state: 'selling', slot: 'medium', entry: '2026-10-27', source: 'research',
    kind: 'Autos', subject: 'Truck makers before the new emissions rule',
    thesis: {
      author: 'agent', admitted: '2026-10-26',
      text: 'The new emissions rule starts in March. Fleets will pull their truck orders forward into the winter.',
    },
    comparison: 'same_stock_held',
    // The desk's Exit of night 13 settled the idea early: the book's endpoint kind for that (settlement.js ENDPOINT_KIND).
    endpointKind: 'manager_exit',
    points: [[0.15, 0.10], [0.42, 0.28], [0.20, 0.35], [-0.31, 0.22], [-0.66, 0.18], [-0.40, 0.25], null, [-1.05, 0.12], [-1.62, 0.05], [-2.10, -0.08], [-1.85, -0.02], [-2.40, -0.15], [-2.95, -0.21], null],
    shakesLive: false,
    waiting: { symbol: 'ZQMT', quality: 'carried_forward' },
    nights: [
      { i: 9, kind: 'call', call: 'Exit', reason: 'Truck orders are slowing faster than planned. Exit.', outcome: 'refused' },
      hold(12, 'Orders fell again. Waiting for the next count before deciding.'),
      { i: 13, kind: 'call', call: 'Exit', reason: 'The order count missed again, 2 months running. Exit.', outcome: 'exit_settled' },
    ],
    names: [
      { symbol: 'ZQMT', state: 'waiting', quality: 'carried_forward', at: 13, shares: 110, avgCost: 46.20, level: 42.40 },
      { symbol: 'JXWQ', state: 'held', shares: 140, avgCost: 37.80, mark: 36.65, prevMark: 36.90, level: 34.70 },
    ],
  },
  {
    file: 'ideaView.09.thesis-in-full.json',
    state: 'holding', slot: 'long', entry: '2026-10-19', source: 'film_room_card',
    kind: 'Health', subject: 'Clinic chains as patient visits recover',
    thesis: {
      author: 'agent', admitted: '2026-10-16',
      text: 'Patient visits are recovering faster at small clinic chains than at hospitals, and the shares of the chains have not caught up.',
      parts: {
        observation: 'Visits at 3 clinic chains rose for 2 straight months after a flat year.',
        question: 'Will visits keep rising once the winter season ends?',
        wrongIf: 'Visits fall for 2 months in a row before the review date.',
        ifItWorks: 'Hold to the review date, then look again at the next season’s visits.',
        ifItDoesnt: 'Exit after a month of falling visits, before either line is reached.',
        riskLimit: 'Each name sells at its line, about 8% below its entry.',
      },
    },
    comparison: 'XLV',
    // ZVQN's delisting came with no cash at close 10: from then on it has no close of its own, so no close is final
    // (ledger.js marks it carried forward) and the first mark waits (bookView.js gapOf).
    points: [[0.18, 0.08], [0.35, 0.20], [0.62, 0.26], [0.70, 0.41], [0.95, 0.47], [1.21, 0.52], [1.10, 0.61], [1.42, 0.66], [1.66, 0.70], [1.58, 0.79], null, null, null, null],
    shakesLive: true,
    shakes: [],
    waiting: { symbol: 'ZVQN', quality: 'carried_forward' },
    events: [{ kind: 'delisted', symbol: 'ZVQN', at: 10, waiting: true }],
    nights: [
      hold(10, 'ZVQN was delisted when its merger closed; code sells it when a price comes. QBLV holds.'),
      hold(13, 'Visits rose again this month. Holding.'),
    ],
    names: [
      { symbol: 'QBLV', state: 'held', shares: 220, avgCost: 27.30, mark: 28.48, level: 25.10 },
      { symbol: 'ZVQN', state: 'delisted', shares: 75, avgCost: 61.40, level: 56.50 },
    ],
  },
  {
    file: 'ideaView.10.five-of-eight-pins.json',
    state: 'holding', slot: 'long', entry: '2026-10-19', source: 'signaldrop',
    kind: 'Software', subject: 'Small software firms after the sell-off',
    thesis: {
      author: 'agent', admitted: '2026-10-16',
      text: 'Small software firms fell further than their earnings did in the autumn sell-off. Their prices swing hard, so the lines sit wide.',
    },
    comparison: 'XLK',
    points: [[0.50, 0.21], [1.42, 0.40], [-1.88, 0.12], [0.80, 0.35], [-2.30, 0.25], [0.60, 0.52], [1.10, 0.61], [-3.00, 0.44], [-0.40, 0.70], [-3.70, 0.60], [-1.10, 0.80], [0.25, 0.92], [-2.85, 0.75], [-1.50, 0.98], [0.90, 1.12], [1.45, 1.20], [-2.15, 1.10], [-0.60, 1.30], [-3.80, 1.10], [-1.25, 1.36]],
    shakesLive: true,
    shakes: [
      { from: 1, to: 2, with: 'XLK' },
      { from: 3, to: 4, with: 'XLK' },
      { from: 6, to: 7, with: 'XLK' },
      { from: 8, to: 9, with: 'XLK' },
      { from: 11, to: 12, with: 'XLK' },
      { from: 15, to: 16, with: 'XLK' },
      { from: 17, to: 18, with: 'XLK' },
    ],
    events: [{ kind: 'sold_at_line', symbol: 'WZQJ', at: 13 }],
    nights: [
      hold(9, 'Another fall, the whole group with it. Holding.'),
      hold(12, 'Another fall with the group. QPXW is getting close to its line.'),
      hold(13, 'WZQJ sold at its line this morning. Holding the other 2.'),
      hold(16, 'The group fell again. Holding.'),
      // Amendment B IB-27: QPXW closes at 19.70 on night 18, above its line of 19.40, and first closes below it on night 19.
      hold(18, 'Another fall with the group. QPXW closed just above its line. Holding.'),
      hold(19, 'QPXW closed below its line; code sells it at the next window. KZVQ holds.'),
    ],
    names: [
      { symbol: 'KZVQ', state: 'held', shares: 220, avgCost: 64.00, mark: 65.37, prevMark: 62.81, level: 57.60 },
      { symbol: 'QPXW', state: 'line_hit', shares: 120, avgCost: 21.30, mark: 19.12, prevMark: 19.70, level: 19.40 },
      { symbol: 'WZQJ', state: 'sold_line', shares: 80, fill: 33.90, level: 30.50, soldAt: 13, salePrice: 30.38 },
    ],
  },
  {
    file: 'ideaView.11.three-night-kinds.json',
    state: 'holding', slot: 'medium', entry: '2026-11-02', source: 'game_moment',
    kind: 'Staples', subject: 'Household brands after the price rise',
    thesis: {
      author: 'agent', admitted: '2026-10-30',
      text: 'The 3 brands raised prices in September and lost fewer buyers than they planned for. The next sales report should show it.',
    },
    comparison: 'XLP',
    points: [[0.10, 0.05], [0.44, 0.18], [0.71, 0.25], [0.95, 0.31], [-1.35, 0.41], [-0.85, 0.46], [-1.95, 0.42], [-1.20, 0.50], [-0.40, 0.58], [-2.70, 0.68], [-1.67, 0.70], [-1.33, 0.74]],
    shakesLive: true,
    shakes: [
      { from: 3, to: 4 },
      { from: 8, to: 9 },
    ],
    events: [{ kind: 'delisted', symbol: 'XQJL', at: 6 }],
    nights: [
      hold(4, 'The fall came on a rival’s discount, not on our 3. Holding.'),
      { i: 6, kind: 'failed' },
      { i: 9, kind: 'unchecked' },
      hold(11, 'XQJL’s cash came in after its delisting. The other 2 hold.'),
    ],
    names: [
      { symbol: 'VZQR', state: 'held', shares: 160, avgCost: 29.50, mark: 29.18, prevMark: 29.02, level: 27.10 },
      { symbol: 'QKWZ', state: 'held', shares: 80, avgCost: 58.20, mark: 57.66, prevMark: 57.40, level: 53.50 },
      { symbol: 'XQJL', state: 'sold', shares: 100, fill: 41.10, level: 37.80, soldAt: 6, salePrice: 40.25 },
    ],
  },
  {
    file: 'ideaView.12.unknown-field-and-bad-part.json',
    state: 'holding', slot: 'medium', entry: '2026-11-02', source: 'market_scan',
    kind: 'Stock', subject: 'Wexquam Tools',
    thesis: {
      author: 'agent', admitted: '2026-10-30',
      text: 'Wexquam’s new cordless line sold out in 4 weeks. The price has not moved since the launch.',
    },
    comparison: 'XLI',
    points: [[0.22, 0.18], [0.48, 0.35], [0.91, 0.61], [1.15, 0.90], [1.06, 1.02], [1.52, 1.14], [1.88, 1.25], [2.10, 1.40], [2.34, 1.62]],
    shakesLive: true,
    shakes: [],
    nights: [
      hold(7, 'Restock orders came in above plan. Holding.'),
      hold(8, 'Holding. The line is 9% away.'),
    ],
    names: [{ symbol: 'WQZM', state: 'held', shares: 200, avgCost: 50.00, mark: 51.17, prevMark: 51.05, level: 46.56 }],
    /** RP-10: a field the page does not know, and one part in a form it does not expect (the first mark's colour). */
    finish: (view) => {
      view.soFar.gainOrLoss.dir = 2;
      view.reviewDoor = { text: 'Its review opens in the Film Room when it ends.' };
      return view;
    },
  },
]);

/**
 * THE TWELVE SAMPLES, each { file, view, text }: `text` is the one canonical form. Throws when a sample names a symbol of
 * the house universe (RP-20), or when a sample's chart disagrees with its own names.
 */
export function buildSampleViews() {
  const house = houseSymbols();
  DISAGREEMENTS.length = 0;
  const samples = SAMPLES.map((spec) => {
    for (const n of spec.names) if (house.has(n.symbol)) throw new Error(`${spec.file}: ${n.symbol} is a real symbol`);
    const view = spec.finish ? spec.finish(viewOf(spec)) : viewOf(spec);
    return { file: spec.file, view, text: `${JSON.stringify(view, null, 2)}\n` };
  });
  if (DISAGREEMENTS.length > 0) throw new Error(`A sample's chart disagrees with its names:\n${DISAGREEMENTS.join('\n')}`);
  return samples;
}

// ── THE COMMAND ─────────────────────────────────────────────────────────────────────────────────────────────────────

const SAMPLE_FILE = /^ideaView\.\d{2}\..+\.json$/;
const DISK = Object.freeze({
  list: (dir) => readdirSync(dir),
  read: (file) => readFileSync(file),
  write: (file, text) => writeFileSync(file, text, 'utf8'),
  log: (line) => console.log(line),
  error: (line) => console.error(line),
});

/**
 * Run the command: `--check` (0 when every file matches, 1 on any difference: a file missing, changed, or not made here)
 * or `--write` (0). Anything else: the usage line, and 2. `io` is the disk unless a test hands in its own.
 */
export function main(argv, io = DISK) {
  if (argv.length !== 1 || (argv[0] !== '--check' && argv[0] !== '--write')) { io.error(USAGE); return 2; }
  const samples = buildSampleViews();
  if (argv[0] === '--write') {
    for (const s of samples) io.write(path.join(FIXTURES_DIR, s.file), s.text);
    io.log(`Wrote ${samples.length} sample views.`);
    return 0;
  }
  const differences = [];
  for (const s of samples) {
    let bytes = null;
    try { bytes = io.read(path.join(FIXTURES_DIR, s.file)); } catch { bytes = null; }
    if (bytes === null) differences.push(`missing: ${s.file}`);
    else if (!Buffer.from(s.text, 'utf8').equals(Buffer.from(bytes))) differences.push(`differs: ${s.file}`);
  }
  const made = new Set(samples.map((s) => s.file));
  for (const f of io.list(FIXTURES_DIR)) if (SAMPLE_FILE.test(f) && !made.has(f)) differences.push(`not made here: ${f}`);
  for (const d of differences) io.error(d);
  if (differences.length > 0) return 1;
  io.log(`All ${samples.length} sample views match.`);
  return 0;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  process.exitCode = main(process.argv.slice(2));
}
