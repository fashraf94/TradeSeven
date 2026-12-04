// scripts/experiments/base-cards-first-measurement/counts.mjs
//
// The two base cards, first measurement — WHAT IS COUNTED (prompt §6) AND THE THREE READINGS (prompt §7), committed
// before the first production read or provider request (rule 9). PURE: stage 1's night records and stage 2's checks
// in, counts out. No stock name, holding, uid or book id reaches the counts; the readable file reads names from the
// records themselves.
//
// THE UNITS. The Trend Follower and the Diversifier's all-cash start (population B) count one unit per night. The
// Diversifier's real books (population A) count one unit per book-night. The two Diversifier populations are never
// added together.
//
// THE THREE READINGS (prompt §7), the Practice Field chat's own thresholds, stated before the run:
//   R1  a card's watchlist is empty on more than half its units          → the card is too quiet as written
//   R2  fewer than 1 in 4 measurable close plans are at least 1 to 1    → the prior high is the wrong target
//   R3  a single gate, alone, removes more than 8 in 10 valid pullbacks → that gate is making the choice
// R2 is read on the watchlist's measurable close plans; the same share across all valid pullbacks is shown beside it.

export const READINGS = Object.freeze([
  { id: 'R1', text: "A card's watchlist is empty on more than half the nights", means: 'The card is too quiet as written', test: (x) => x.units > 0 && x.emptyUnits * 2 > x.units },
  { id: 'R2', text: 'Fewer than 1 in 4 measurable close plans are at least 1 to 1', means: 'The prior high is the wrong target for this shape', test: (x) => x.measurable > 0 && x.closeQualifies * 4 < x.measurable },
  { id: 'R3', text: 'A single gate removes more than 8 in 10 valid pullbacks', means: 'That gate, not the card, is making the choice', test: (x) => x.gates.some((g) => x.valid > 0 && g.aloneFails * 10 > x.valid * 8) },
]);

const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
export function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (v.length === 0) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
const spreadOf = (values) => {
  const v = values.filter(Number.isFinite);
  return { n: v.length, min: v.length ? Math.min(...v) : null, median: median(v), max: v.length ? Math.max(...v) : null };
};

/**
 * Each valid pullback's setup-input label (prompt §2: the label belongs to each input, not to the night):
 * 'stored' (read from a record written at the time), 'stored_late' (the same, captured after 6:00 pm Eastern on its
 * session's day, counted apart), or 'rebuilt' (computed today from bars dated on or before the night).
 */
export function inputLabelOf(rec) {
  if (!rec || rec.src !== 'stored') return 'rebuilt';
  if (rec.late === null || rec.late === undefined) return 'stored_capture_time_unknown';
  return rec.late ? 'stored_late' : 'stored';
}
const labelsOf = (n, syms) => Object.fromEntries(syms.map((s) => [s, inputLabelOf(n.names?.[s])]));

/** The units of one view: per night, or per book-night. Each unit carries its night's labels and its walk. */
export function unitsOf(nights, view) {
  if (view === 'trend') return nights.map((n) => ({ night: n.night, setupSource: n.setupSource, listSource: n.listSource, listSize: n.listSize, walk: n.trend, valid: Object.keys(n.trend.outcomes), srcOf: labelsOf(n, Object.keys(n.trend.outcomes)) }));
  if (view === 'cash') return nights.map((n) => ({ night: n.night, setupSource: n.setupSource, listSource: n.listSource, listSize: n.listSize, walk: n.cash, valid: Object.keys(n.cash.outcomes), srcOf: labelsOf(n, Object.keys(n.cash.outcomes)) }));
  if (view === 'books') {
    return nights.flatMap((n) => n.popA.map((b) => {
      const taken = new Set(b.taken || []);
      const onList = n.names ? Object.keys(n.names).filter((s) => !taken.has(s)).length : n.listSize;
      return { night: n.night, book: b.label, setupSource: n.setupSource, listSource: n.listSource, listSize: onList, walk: b, valid: Object.keys(b.outcomes), srcOf: labelsOf(n, Object.keys(b.outcomes)), known: b.known, invested: b.invested };
    }));
  }
  throw new Error(`unitsOf: unknown view ${view}`);
}

/** The plan counts over a set of (night, symbol) pairs. */
function planCounts(pairs, checks) {
  const out = { names: pairs.length, levels: {}, measurable: 0, closeQualifies: 0, firstWindow: {}, open: {}, fwUsable: 0, fwStill: 0, openUsable: 0, openStill: 0, stopDistances: [] };
  for (const [night, sym] of pairs) {
    const c = checks[night]?.[sym];
    if (!c) { bump(out.levels, 'not_checked'); continue; }
    bump(out.levels, c.levels === 'unavailable' ? `unavailable:${c.why}` : c.levels);
    if (c.levels !== 'measurable') continue;
    out.measurable += 1;
    out.stopDistances.push(c.stopDistance);
    if (c.close.cls !== 'qualifies') continue;
    out.closeQualifies += 1;
    bump(out.firstWindow, c.firstWindow.cls);
    bump(out.open, c.open.cls);
    const usable = (cls) => ['qualifies', 'under_1_to_1', 'at_or_below_stop', 'at_or_above_target'].includes(cls);
    if (usable(c.firstWindow.cls)) { out.fwUsable += 1; if (c.firstWindow.cls === 'qualifies') out.fwStill += 1; }
    if (usable(c.open.cls)) { out.openUsable += 1; if (c.open.cls === 'qualifies') out.openStill += 1; }
  }
  out.stopDistance = { ...spreadOf(out.stopDistances), under3pct: out.stopDistances.filter((d) => d < 0.03).length };
  delete out.stopDistances;
  return out;
}

/**
 * One view's counts over a set of units (prompt §6): the funnel, each gate alone and in order, the close and the
 * first window on the watchlist and across all valid pullbacks, the nights, and the stop's distance.
 */
export function countUnits(units, checks, gateIds) {
  const funnel = { units: units.length, list: sum(units.map((u) => u.listSize)), valid: 0, usable: 0, pass: 0, watchlist: 0 };
  const gates = gateIds.map((id) => ({ id, aloneFails: 0, aloneUnknown: 0, inOrderFails: 0, inOrderUnknown: 0 }));
  const watchPairs = [];
  const validPairs = [];
  const sizes = [];
  for (const u of units) {
    funnel.valid += u.valid.length;
    funnel.usable += u.walk.usable.length;
    funnel.watchlist += u.walk.watchlist.length;
    sizes.push(u.walk.watchlist.length);
    for (const g of gates) {
      g.aloneFails += u.walk.alone[g.id].fails;
      g.aloneUnknown += u.walk.alone[g.id].unknown;
    }
    for (const sym of u.valid) {
      const o = u.walk.outcomes[sym];
      if (o === 'pass') funnel.pass += 1;
      else {
        const [kind, gid] = o.split(':');
        const g = gates.find((x) => x.id === gid);
        if (kind === 'fail') g.inOrderFails += 1; else g.inOrderUnknown += 1;
      }
      validPairs.push([u.night, sym]);
    }
    for (const sym of u.walk.watchlist) watchPairs.push([u.night, sym]);
  }
  const watch = planCounts(watchPairs, checks);
  const all = planCounts(validPairs, checks);
  const emptyUnits = sizes.filter((s) => s === 0).length;
  // Per input label (prompt §2, §6: stored and rebuilt apart; captured late apart): the valid pullbacks, how many pass
  // every gate, how many reach a watchlist, and their plans at the close and the first window.
  const labelOf = new Map(units.flatMap((u) => u.valid.map((s) => [`${u.night}|${u.book ?? ''}|${s}`, u.srcOf?.[s] ?? 'unlabelled'])));
  const keyOf = (u, s) => `${u.night}|${u.book ?? ''}|${s}`;
  const byInput = {};
  for (const u of units) {
    for (const s of u.valid) {
      const lab = labelOf.get(keyOf(u, s));
      const b = (byInput[lab] ||= { valid: 0, pass: 0, watchlist: 0, validPairs: [], watchPairs: [] });
      b.valid += 1;
      if (u.walk.outcomes[s] === 'pass') b.pass += 1;
      b.validPairs.push([u.night, s]);
    }
    for (const s of u.walk.watchlist) {
      const b = byInput[labelOf.get(keyOf(u, s))];
      b.watchlist += 1;
      b.watchPairs.push([u.night, s]);
    }
  }
  for (const b of Object.values(byInput)) {
    const w = planCounts(b.watchPairs, checks);
    const a = planCounts(b.validPairs, checks);
    Object.assign(b, { watchMeasurable: w.measurable, watchCloseQualifies: w.closeQualifies, watchFwUsable: w.fwUsable, watchFwStill: w.fwStill, allMeasurable: a.measurable, allCloseQualifies: a.closeQualifies });
    delete b.validPairs; delete b.watchPairs;
  }
  return {
    funnel, gates, watch, all, byInput,
    nights: { units: units.length, emptyUnits, perUnit: spreadOf(sizes) },
    readings: READINGS.map((r) => ({ id: r.id, text: r.text, means: r.means, holds: r.test({ units: units.length, emptyUnits, measurable: watch.measurable, closeQualifies: watch.closeQualifies, valid: funnel.valid, gates }) })),
  };
}

/** Units split by their setup input's label: rebuilt nights, stored or mixed nights, then all (prompt §6). */
export function bySource(units, checks, gateIds) {
  return {
    rebuilt: countUnits(units.filter((u) => u.setupSource === 'rebuilt'), checks, gateIds),
    storedOrMixed: countUnits(units.filter((u) => u.setupSource !== 'rebuilt'), checks, gateIds),
    all: countUnits(units, checks, gateIds),
  };
}

/**
 * Population A (prompt §3.3): only book-nights whose holdings are known are counted. A book-night with unknown holdings
 * has book fit unknown for every candidate, so its empty watchlist is missing evidence, not a quiet card (review
 * finding 1); those book-nights are counted beside, never inside R1 or R3.
 */
export function populationA(units, checks, gateIds, labels) {
  const known = units.filter((u) => u.known);
  return {
    unknownBookNights: { all: units.length - known.length, perBook: Object.fromEntries(labels.map((l) => [l, units.filter((u) => u.book === l && !u.known).length])) },
    all: countUnits(known, checks, gateIds),
    perBook: Object.fromEntries(labels.map((l) => [l, countUnits(known.filter((u) => u.book === l), checks, gateIds)])),
    investedOnly: countUnits(units.filter((u) => u.invested), checks, gateIds),
  };
}

/** The overlap test, population A's invested book-nights only (prompt §3.3, §6). */
export function overlapTest(units) {
  const invested = units.filter((u) => u.invested);
  const out = { bookNights: units.length, knownBookNights: units.filter((u) => u.known).length, investedBookNights: invested.length, candidates: 0, withHistory: 0, without: {}, excluded: 0 };
  for (const u of invested) {
    for (const sym of u.valid) {
      out.candidates += 1;
      const fit = u.walk.fits[sym];
      if (fit.unknown) { bump(out.without, fit.unknown); continue; }
      out.withHistory += 1;
      if (fit.overlap >= 0.75) out.excluded += 1;
    }
  }
  return out;
}

/** Stored against rebuilt, on (night, symbol) pairs where both exist (prompt §6). Exact agreement. */
export function storedVsRebuilt(nights) {
  const out = { pairs: 0, noRebuilt: 0, verdict: 0, patterns: 0, C: 0, L: 0, A: 0, H: 0, late: 0, storedNames: 0 };
  for (const n of nights) {
    for (const rec of Object.values(n.names)) {
      if (rec.src !== 'stored') continue;
      out.storedNames += 1;
      if (rec.late) out.late += 1;
      const { stored: s, rebuilt: r } = rec.vsRebuilt;
      if (!s || !r) { out.noRebuilt += 1; continue; }
      out.pairs += 1;
      if (s.v === r.v) out.verdict += 1;
      if (s.ps.length === r.ps.length && s.ps.every((x, i) => x === r.ps[i])) out.patterns += 1;
      for (const k of ['C', 'L', 'A', 'H']) if (s[k] === r[k]) out[k] += 1;
    }
  }
  return out;
}

/**
 * The cross-check against the setup count (prompt §6): valid pullbacks per session, on the sessions and stocks both
 * cover, from this run's REBUILT verdict and the setup count's replay (its run folder's replay.json, the data behind
 * docs/audits/20261117_SETUP_FREQUENCY_COUNT.md). `theirs` is symbol → session → compact record.
 */
export function crossCheck(nights, theirs) {
  const perSession = [];
  const differ = [];
  for (const n of nights) {
    let ours = 0; let them = 0; let both = 0;
    for (const [sym, rec] of Object.entries(n.names)) {
      const t = theirs?.[sym]?.[n.night];
      if (!t || rec.rebuiltValid === null) continue;
      both += 1;
      const tv = t.v === 'valid' && Array.isArray(t.ps) && t.ps.includes('pullback_resume');
      if (rec.rebuiltValid) ours += 1;
      if (tv) them += 1;
      if (tv !== rec.rebuiltValid) differ.push({ night: n.night, symbol: sym, ours: rec.rebuiltValid, theirs: tv });
    }
    if (both > 0) perSession.push({ night: n.night, names: both, ours, theirs: them });
  }
  return { sessions: perSession.length, names: sum(perSession.map((p) => p.names)), ours: sum(perSession.map((p) => p.ours)), theirs: sum(perSession.map((p) => p.theirs)), differ, perSession };
}

/** Every kind of missing input, with its count (prompt §6). */
export function missingInputs(nights, checks) {
  const out = {};
  for (const n of nights) {
    for (const [why, k] of Object.entries(n.gaps)) bump(out, `setup record: ${why}`, k);
    for (const sym of n.valid) {
      const r = n.names[sym].trend;
      for (const g of ['market', 'sector', 'trend']) if (!r[g].known) bump(out, `Trend Follower reading ${g}: ${r[g].why}`);
      const fitB = n.cash.fits[sym];
      if (fitB?.unknown) bump(out, `Diversifier all-cash book fit: ${fitB.unknown}`);
      const c = checks[n.night]?.[sym];
      if (c?.levels === 'unavailable') bump(out, `levels unavailable: ${c.why}`);
      if (c?.levels === 'measurable') {
        if (c.firstWindow.cls === 'no_price') bump(out, 'first window: no 9:55 bar (valid pullbacks)');
        if (c.firstWindow.cls === 'not_fetched') bump(out, 'first window: 5-minute bars not fetched (the symbol reached no watchlist)');
        if (c.firstWindow.cls === 'fetch_failed') bump(out, 'first window: the one 5-minute request for the symbol failed (not retried)');
        if (c.firstWindow.cls === 'basis_changed') bump(out, 'price basis changed between the night and the next session');
        if (c.firstWindow.cls === 'basis_unknown') bump(out, 'price basis unknown (the split check could not be run)');
        if (c.open.cls === 'no_price') bump(out, 'official open: no next-session row');
      }
    }
    for (const b of n.popA) {
      if (!b.known) bump(out, 'Diversifier book-night: holdings unknown');
      for (const f of Object.values(b.fits)) if (f.unknown) bump(out, `Diversifier real book fit: ${f.unknown}`);
    }
  }
  return out;
}

/** Per-session rows for the report (counts only). */
export function perSession(nights, checks) {
  return nights.map((n) => {
    const plans = (syms) => {
      let measurable = 0; let closeQ = 0; let fwUsable = 0; let fwStill = 0;
      for (const s of syms) {
        const c = checks[n.night]?.[s];
        if (c?.levels !== 'measurable') continue;
        measurable += 1;
        if (c.close.cls !== 'qualifies') continue;
        closeQ += 1;
        if (['qualifies', 'under_1_to_1', 'at_or_below_stop', 'at_or_above_target'].includes(c.firstWindow.cls)) { fwUsable += 1; if (c.firstWindow.cls === 'qualifies') fwStill += 1; }
      }
      return { measurable, closeQ, fwUsable, fwStill };
    };
    return {
      night: n.night, setupSource: n.setupSource, listSource: n.listSource, list: n.listSize, valid: n.valid.length,
      trend: { usable: n.trend.usable.length, pass: Object.values(n.trend.outcomes).filter((o) => o === 'pass').length, watch: n.trend.watchlist.length, ...plans(n.trend.watchlist) },
      cash: { usable: n.cash.usable.length, pass: Object.values(n.cash.outcomes).filter((o) => o === 'pass').length, watch: n.cash.watchlist.length, ...plans(n.cash.watchlist) },
      books: n.popA.map((b) => ({ book: b.label, known: b.known, invested: b.invested, valid: Object.keys(b.outcomes).length, usable: b.usable.length, pass: Object.values(b.outcomes).filter((o) => o === 'pass').length, watch: b.watchlist.length, ...plans(b.watchlist) })),
    };
  });
}

/** The check of the reconstructed price: the gaps' spread and the decisions that would change (prompt §5). */
export function fillSummary(fillChecks) {
  const at10 = fillChecks.filter((f) => f.slot === 'open30');
  const gaps = (list, k) => spreadOf(list.map((f) => f[k]?.pct).filter(Number.isFinite));
  return {
    fills: fillChecks.length,
    bySlot: fillChecks.reduce((o, f) => { bump(o, f.slot ?? 'unknown'); return o; }, {}),
    withRebuilt: fillChecks.filter((f) => Number.isFinite(f.rebuilt)).length,
    executedVsRebuiltPct: gaps(fillChecks, 'gapExecutedVsRebuilt'),
    markVsRebuiltPct: gaps(fillChecks, 'gapMarkVsRebuilt'),
    executedVsOpenPct: gaps(fillChecks, 'gapExecutedVsOpen'),
    firstWindowFills: at10.length,
    decisions: fillChecks.filter((f) => f.decision).length,
    decisionsChanged: fillChecks.filter((f) => f.decision?.changes).length,
    levels: fillChecks.reduce((o, f) => { bump(o, f.levels); return o; }, {}),
  };
}
