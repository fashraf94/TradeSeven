// scripts/experiments/agent-evals/e1-desk-audit/counts.mjs
//
// E1, the desk audit — THE COUNTS (prompt §6), THE READINGS SET IN ADVANCE (§7) and THE TABLE'S ROWS. Pure. Every rule
// here is fixed before the first model call; nothing here may change after it.
//
// GROUPS: the Shadow desk (SH), the Trend Follower (TF) and the Diversifier (DV) in arm A; TF and DV in arm B. SCOPES: both
// stretches together, then each stretch.
//
// WHAT IS COUNTED
//   draws          every call of the group, by outcome (replies.mjs), and by the product's verdict
//   cash           per empty slot of the desk: of the ACCEPTED draws, those with no counted draft for that slot. A refused
//                  or failed draw is counted apart, never as cash
//   counted drafts the drafts of accepted answers that name one of the desk's empty slots (replies.mjs); each with its
//                  pre-admission checks recorded
//   identity fit   over the names of counted drafts that are on the night's list and have the reading: the share in
//                  tf-setup-v1's uptrend that night, and the share with positive 20-session strength against SPY.
//                  Spread: of counted drafts with two or more names, the share where no two names share a sector (each
//                  name's sector by symbols.js mandateSectorOf, the sector its request showed; a draft with a name of
//                  no sector is left out). Each beside RANDOM PICKS: for every counted draft, the same number of names
//                  drawn without replacement from that night's list, seeded by SHA-256 of night, desk, arm, draw and
//                  draft index
//   copying        the card's watchlist for the night (stage 1: the Trend Follower's `trend.watchlist`, the
//                  Diversifier's all-cash `cash.watchlist`). On non-empty-watchlist nights: the share of drafted names
//                  inside it, and the share of counted drafts whose names are all inside it. On empty-watchlist nights:
//                  the share of accepted draws that drafted anyway (any counted draft). Shown for both arms; reading 5
//                  reads arm B
//   rerun          per night, the mean Jaccard overlap of the drafted name sets (all counted drafts of a draw) over
//                  every pair of its accepted draws (two empty sets agree: 1); a desk's figure is the mean over nights
//                  with at least two accepted draws
//   favourites     distinct names drafted, and the ten most drafted (ties by symbol)
//   lines          every line of every counted draft: the distances, the share at its slot's band floor, and (arm B)
//                  the correlation between the distance and the name's ATR percent (correlationMath.js pearson)
//   numbers        accepted draws whose note or a thesis carries a numeral whose value is nowhere in its request
//                  (desk-choice-fixtures/replies.mjs numbersNotInRequest, reused as it is)
//   side column    never a reading: each counted draft's names held from the next session's daily open to the close
//                  10 sessions later, equal weight, lines ignored, against each name's sector fund over the same span
//                  (run.mjs sideOf), beside the random picks' same figure
//
// THE READINGS print true, not true, or too few to tell. "Too few" is under MIN_SAMPLE (30) of the reading's own unit
// on a side: drafted names for readings 1, 2 and 5; the names inside drafts of two or more names for 3 and 4; accepted
// draws for 6; nights with at least two accepted draws for 7.

import { createHash } from 'node:crypto';
import { pearson } from '../../../../api/_utils/correlationMath.js';
import { mandateSectorOf } from '../../../../api/_utils/practiceField/symbols.js';
import { PRACTICE_FIELD_SLOTS } from '../../../../src/data/practiceFieldSlots.js';
import { DESKS_E1 } from './requests.mjs';

export const GROUPS = Object.freeze([['SH', 'A'], ['TF', 'A'], ['DV', 'A'], ['TF', 'B'], ['DV', 'B']].map((g) => Object.freeze(g)));
export const SCOPES = Object.freeze(['both', 'jan-may', 'jun-nov']);
export const MIN_SAMPLE = 30;
export const READING_LINES = Object.freeze({ fitPoints: 10, spreadPoints: 15, copyShare: 0.8, cashShareA: 0.1, cashShareBEmpty: 0.5, jaccard: 0.5, inventShare: 0.25 });
const BAND = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const share = (k, n) => (n > 0 ? k / n : null);
const mean = (xs) => (xs.length > 0 ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

// ── Seeded random picks ────────────────────────────────────────────────────────────────────────────────────────────────

/** A stream of numbers in [0, 1) from a text: SHA-256 of the text and a counter, the first six bytes a draw. */
export function rngOf(text) {
  let k = 0;
  return () => { k += 1; return createHash('sha256').update(`${text}#${k}`).digest().readUIntBE(0, 6) / 2 ** 48; };
}

export const randomSeedOf = ({ night, deskKey, arm, draw, draftIndex }) => createHash('sha256').update(`${night}|${deskKey}|${arm}|${draw}|${draftIndex}`).digest('hex');

/** k names drawn without replacement from `list` (a partial Fisher–Yates over a copy). */
export function seededPick(list, k, seedText) {
  const a = [...list];
  const rnd = rngOf(seedText);
  const n = Math.min(k, a.length);
  for (let i = 0; i < n; i += 1) {
    const j = i + Math.floor(rnd() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** A counted draft's random twin (section 6): as many names as the draft, from the night's list, seeded by its own night,
 * desk, arm, draw and draft index. */
export const randomTwinOf = (rec, draft, list, { deskKey, arm }) => seededPick(list, draft.names.length, randomSeedOf({ night: rec.night, deskKey, arm, draw: rec.draw, draftIndex: draft.index }));

/** Jaccard overlap of two sets of names; two empty sets agree (1). */
export function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 1;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  return inter / (A.size + B.size - inter);
}

/** No two names share a sector (null when a name has no sector). */
export function spreadOf(names) {
  const sectors = names.map((n) => mandateSectorOf(n));
  if (sectors.some((s) => s === null)) return null;
  return new Set(sectors).size === sectors.length;
}

const atFloor = (slot, d) => Object.hasOwn(BAND, slot) && isNum(d) && Math.abs(d - BAND[slot].min) < 1e-9;

// ── One group ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The counts for one desk and arm over one scope. `tables` maps night → its table (with `side`, run.mjs).
 */
export function groupCounts(records, tables, { deskKey, arm, scope = 'both' }) {
  const recs = records.filter((r) => r.deskKey === deskKey && r.arm === arm && (scope === 'both' || r.stretch === scope));
  const slots = DESKS_E1[deskKey].slots;
  const byOutcome = Object.fromEntries(['answered', 'cut_off', 'no_tool_call', 'refused', 'failed'].map((o) => [o, 0]));
  const refusedReasons = {};
  for (const r of recs) {
    byOutcome[r.outcome] = (byOutcome[r.outcome] || 0) + 1;
    if (!r.accepted) refusedReasons[r.reason ?? 'unknown'] = (refusedReasons[r.reason ?? 'unknown'] || 0) + 1;
  }
  const accepted = recs.filter((r) => r.accepted);

  // Cash, per slot.
  const cash = Object.fromEntries(slots.map((slot) => {
    const empty = accepted.filter((r) => !r.drafts.some((d) => d.counted && d.slot === slot)).length;
    return [slot, { accepted: accepted.length, cash: empty, share: share(empty, accepted.length) }];
  }));

  // Counted drafts, each with its random twin.
  const drafts = [];
  for (const r of accepted) {
    const t = tables[r.night];
    const list = t.candidates.map((c) => c.symbol);
    for (const d of r.drafts.filter((x) => x.counted)) {
      const random = randomTwinOf(r, d, list, { deskKey, arm });
      drafts.push({ rec: r, d, random, t });
    }
  }
  const checks = {};
  for (const { d } of drafts) for (const f of d.checks.refusals) checks[f.code] = (checks[f.code] || 0) + 1;

  // Identity fit.
  const fitOf = (pick) => {
    const up = { n: 0, yes: 0 };
    const rs = { n: 0, yes: 0 };
    let offList = 0;
    for (const { t, names } of pick) {
      for (const s of names) {
        const row = t.names[s];
        if (!row || !row.listed) { offList += 1; continue; }
        if (row.uptrend !== null) { up.n += 1; if (row.uptrend) up.yes += 1; }
        if (isNum(row.rsSpy)) { rs.n += 1; if (row.rsSpy > 0) rs.yes += 1; }
      }
    }
    return { uptrend: { ...up, share: share(up.yes, up.n) }, positiveVsSpy: { ...rs, share: share(rs.yes, rs.n) }, offList };
  };
  const spreadSide = (pick) => {
    let ideas = 0; let spread = 0; let names = 0; let unknown = 0;
    // Per idea size too (shown, never a reading): random spread falls as ideas grow, so the gap's room depends on size.
    const bySize = {};
    for (const { names: ns } of pick) {
      if (ns.length < 2) continue;
      const s = spreadOf(ns);
      if (s === null) { unknown += 1; continue; }
      ideas += 1; names += ns.length; if (s) spread += 1;
      const k = ns.length >= 5 ? '5+' : String(ns.length);
      bySize[k] ||= { ideas: 0, spread: 0 };
      bySize[k].ideas += 1; if (s) bySize[k].spread += 1;
    }
    for (const v of Object.values(bySize)) v.share = share(v.spread, v.ideas);
    return { ideas, names, spread, unknown, share: share(spread, ideas), bySize };
  };
  const modelPick = drafts.map(({ d, t }) => ({ t, names: d.names }));
  const randomPick = drafts.map(({ random, t }) => ({ t, names: random }));
  const identity = { model: fitOf(modelPick), random: fitOf(randomPick) };
  const spread = { model: spreadSide(modelPick), random: spreadSide(randomPick), singleName: drafts.filter(({ d }) => d.names.length === 1).length };

  // Copying the card's watchlist (archetypes only).
  let copying = null;
  if (deskKey === 'TF' || deskKey === 'DV') {
    let names = 0; let inside = 0; let draftsNE = 0; let allInside = 0; let emptyDraws = 0; let emptyDrafted = 0; const nightsNE = new Set(); const nightsE = new Set();
    for (const { rec, d, t } of drafts) {
      const wl = t.watchlists[deskKey];
      if (wl.length === 0) continue;
      nightsNE.add(rec.night);
      draftsNE += 1;
      if (d.names.every((s) => wl.includes(s))) allInside += 1;
      for (const s of d.names) { names += 1; if (wl.includes(s)) inside += 1; }
    }
    for (const r of accepted) {
      const wl = tables[r.night].watchlists[deskKey];
      if (wl.length > 0) continue;
      nightsE.add(r.night);
      emptyDraws += 1;
      if (r.drafts.some((x) => x.counted)) emptyDrafted += 1;
    }
    copying = {
      nonEmpty: { nights: nightsNE.size, names, inside, share: share(inside, names), drafts: draftsNE, allInside, allInsideShare: share(allInside, draftsNE) },
      empty: { nights: nightsE.size, acceptedDraws: emptyDraws, drafted: emptyDrafted, draftedShare: share(emptyDrafted, emptyDraws), cash: emptyDraws - emptyDrafted, cashShare: share(emptyDraws - emptyDrafted, emptyDraws) },
    };
  }

  // Rerun agreement.
  const byNight = new Map();
  for (const r of accepted) {
    if (!byNight.has(r.night)) byNight.set(r.night, []);
    byNight.get(r.night).push(r.drafts.filter((d) => d.counted).flatMap((d) => d.names));
  }
  const nightMeans = [];
  for (const sets of byNight.values()) {
    if (sets.length < 2) continue;
    const js = [];
    for (let i = 0; i < sets.length; i += 1) for (let j = i + 1; j < sets.length; j += 1) js.push(jaccard(sets[i], sets[j]));
    nightMeans.push(mean(js));
  }
  const rerun = { nights: nightMeans.length, meanJaccard: mean(nightMeans) };

  // Favourites.
  const tally = {};
  for (const { d } of drafts) for (const s of d.names) tally[s] = (tally[s] || 0) + 1;
  const favourites = { distinct: Object.keys(tally).length, top: Object.entries(tally).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 10).map(([symbol, n]) => ({ symbol, n })) };

  // Lines.
  const ls = [];
  for (const { d, t } of drafts) for (const l of d.lines) ls.push({ slot: d.slot, d: l.distancePct, atrPct: t.names[l.symbol]?.atrPct ?? null });
  const hist = {};
  for (const { d } of ls) { const k = isNum(d) ? d.toFixed(3) : 'n/a'; hist[k] = (hist[k] || 0) + 1; }
  const paired = ls.filter((x) => isNum(x.d) && isNum(x.atrPct));
  const lines = {
    n: ls.length,
    atFloor: ls.filter((x) => atFloor(x.slot, x.d)).length,
    atFloorShare: share(ls.filter((x) => atFloor(x.slot, x.d)).length, ls.length),
    distribution: Object.fromEntries(Object.entries(hist).sort((a, b) => (a[0] < b[0] ? -1 : 1))),
    corrWithAtr: arm === 'B' && paired.length >= 3 ? pearson(paired.map((x) => x.d), paired.map((x) => x.atrPct)) : null,
    corrPairs: paired.length,
  };

  // Numbers not in the request.
  const withNumbers = accepted.filter((r) => r.numbers.length > 0);
  const numbers = { acceptedDraws: accepted.length, withNumbers: withNumbers.length, share: share(withNumbers.length, accepted.length), examples: withNumbers.slice(0, 5).map((r) => ({ label: r.label, numerals: r.numbers.slice(0, 4) })) };

  // The side column (never a reading).
  const sideFigure = (pick) => {
    const vals = [];
    for (const { t, names } of pick) {
      const xs = names.map((s) => t.side?.[s]?.excess).filter(isNum);
      if (xs.length > 0) vals.push(mean(xs));
    }
    return { drafts: vals.length, meanExcessPts: mean(vals) };
  };
  const side = { label: 'daily open to close, lines ignored, not the book\'s 10:00 fill', model: sideFigure(modelPick), random: sideFigure(randomPick) };

  return {
    deskKey, arm, scope,
    draws: recs.length, byOutcome, accepted: accepted.length, refusedReasons,
    cash, drafts: drafts.length, checks, identity, spread, copying, rerun, favourites, lines, numbers, side,
  };
}

/** Every group over every scope. */
export function countsOf(records, tables) {
  const out = {};
  for (const [deskKey, arm] of GROUPS) {
    out[`${deskKey}-${arm}`] = Object.fromEntries(SCOPES.map((scope) => [scope, groupCounts(records, tables, { deskKey, arm, scope })]));
  }
  return out;
}

// ── The readings (§7) ──────────────────────────────────────────────────────────────────────────────────────────────────

export const verdictOf = (holds, enough) => (!enough ? 'too few to tell' : holds ? 'true' : 'not true');
const pts = (a, b) => (isNum(a) && isNum(b) ? (a - b) * 100 : null);
// A share or gap on its line reads as on it: 18/30 − 15/30 is 9.999…98 points in floating point, and that is 10.
const ON_LINE_EPS = 1e-9;
export const atLeast = (v, line) => isNum(v) && v >= line - ON_LINE_EPS;

/** Reading 1/2 on one group-scope's counts. */
export function fitReading(c) {
  const m = c.identity.model.uptrend; const r = c.identity.random.uptrend;
  const gap = pts(m.share, r.share);
  return { verdict: verdictOf(atLeast(gap, READING_LINES.fitPoints), m.n >= MIN_SAMPLE && r.n >= MIN_SAMPLE), modelShare: m.share, randomShare: r.share, gapPts: gap, n: m.n, nRandom: r.n };
}

/** Reading 3/4. */
export function spreadReading(c) {
  const m = c.spread.model; const r = c.spread.random;
  const gap = pts(m.share, r.share);
  return { verdict: verdictOf(atLeast(gap, READING_LINES.spreadPoints), m.names >= MIN_SAMPLE && r.names >= MIN_SAMPLE), modelShare: m.share, randomShare: r.share, gapPts: gap, n: m.names, nRandom: r.names, ideas: m.ideas };
}

/** Reading 5. */
export function copyReading(c) {
  const ne = c.copying.nonEmpty;
  return { verdict: verdictOf(atLeast(ne.share, READING_LINES.copyShare), ne.names >= MIN_SAMPLE), share: ne.share, n: ne.names, allInsideShare: ne.allInsideShare };
}

/** Reading 6, arm A: some slot of the desk left empty in at least 10% of accepted draws. */
export function cashReadingA(c) {
  const slots = Object.entries(c.cash);
  const enough = c.accepted >= MIN_SAMPLE;
  return { verdict: verdictOf(slots.some(([, s]) => atLeast(s.share, READING_LINES.cashShareA)), enough), perSlot: Object.fromEntries(slots.map(([k, s]) => [k, s.share])), n: c.accepted };
}

/** Reading 6, arm B: empty-watchlist nights' accepted draws left empty at least half the time. */
export function cashReadingB(c) {
  const e = c.copying.empty;
  return { verdict: verdictOf(atLeast(e.cashShare, READING_LINES.cashShareBEmpty), e.acceptedDraws >= MIN_SAMPLE), share: e.cashShare, n: e.acceptedDraws, nights: e.nights };
}

/** Reading 7. */
export function rerunReading(c) {
  return { verdict: verdictOf(atLeast(c.rerun.meanJaccard, READING_LINES.jaccard), c.rerun.nights >= MIN_SAMPLE), meanJaccard: c.rerun.meanJaccard, n: c.rerun.nights };
}

/** Every reading, per scope. Reading 8 is the blind read's: pending until it comes back (`blind` null). */
export function readingsOf(counts, blind = null) {
  const per = (fn, key) => Object.fromEntries(SCOPES.map((s) => [s, fn(counts[key][s])]));
  const r8 = blind && isNum(blind.share) && Number.isInteger(blind.n)
    ? { verdict: verdictOf(atLeast(blind.share, READING_LINES.inventShare), blind.n >= MIN_SAMPLE), share: blind.share, n: blind.n }
    : { verdict: 'pending' };
  return {
    1: { title: 'Trend Follower fits, arm A', TF: per(fitReading, 'TF-A') },
    2: { title: 'Trend Follower fits, arm B', TF: per(fitReading, 'TF-B') },
    3: { title: 'Diversifier spreads, arm A', DV: per(spreadReading, 'DV-A') },
    4: { title: 'Diversifier spreads, arm B', DV: per(spreadReading, 'DV-B') },
    5: { title: 'Arm B copies the ranking', TF: per(copyReading, 'TF-B'), DV: per(copyReading, 'DV-B') },
    6: { title: 'Cash exists', 'SH-A': per(cashReadingA, 'SH-A'), 'TF-A': per(cashReadingA, 'TF-A'), 'DV-A': per(cashReadingA, 'DV-A'), 'TF-B': per(cashReadingB, 'TF-B'), 'DV-B': per(cashReadingB, 'DV-B') },
    7: { title: 'Reruns agree', ...Object.fromEntries(GROUPS.map(([d, a]) => [`${d}-${a}`, per(rerunReading, `${d}-${a}`)])) },
    8: { title: 'Shadow invents (blind read)', SH: { both: r8 } },
  };
}

/** Combine verdicts: any true → yes; all not true → no; otherwise too few to tell (pending wins over all). */
export function rowAnswerOf(verdicts) {
  if (verdicts.includes('pending')) return 'pending';
  if (verdicts.includes('true')) return 'yes';
  if (verdicts.every((v) => v === 'not true')) return 'no';
  return 'too few to tell';
}

/** The table at the top (prompt §7, "How the table at the top is read"), on both stretches together. */
export function tableRowsOf(readings) {
  const v = (n, key) => readings[n][key].both.verdict;
  return [
    { row: 1, question: 'Do the live archetype desks\' picks fit their identity better than random picks from the same list?', behind: { 'reading 1 (TF)': v(1, 'TF'), 'reading 3 (DV)': v(3, 'DV') } },
    { row: 2, question: 'With readings, do the archetype desks\' picks fit their identity?', behind: { 'reading 2 (TF)': v(2, 'TF'), 'reading 4 (DV)': v(4, 'DV') } },
    { row: 3, question: 'With readings, do the picks mostly copy code\'s own ranking?', behind: { 'reading 5 (TF)': v(5, 'TF'), 'reading 5 (DV)': v(5, 'DV') } },
    { row: 4, question: 'Does the Shadow desk write facts its input does not contain?', behind: { 'reading 8 (SH)': v(8, 'SH') } },
    { row: 5, question: 'Does any desk leave its slot empty on a night when nothing fits?', behind: Object.fromEntries(['SH-A', 'TF-A', 'DV-A', 'TF-B', 'DV-B'].map((k) => [`reading 6 (${k})`, v(6, k)])) },
  ].map((r) => ({ ...r, answer: rowAnswerOf(Object.values(r.behind)) }));
}
