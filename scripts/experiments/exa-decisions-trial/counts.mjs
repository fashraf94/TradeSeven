// scripts/experiments/exa-decisions-trial/counts.mjs
//
// The Exa Decisions trial: THE COUNTING (prompt §4–§6). Pure: it reads the tap's records and never sends anything.
// Fixed before the first Exa request (docs/audits/20261203_EXA_DECISIONS_TRIAL.md §2 restates these rules in words).
//
// One rule for every comparison: it needs TWO PROBABILITIES. A side that is a refusal, an answer type the client did
// not recognise, a response with no `decisions`, or a failed or refused request makes the pair FAIL the test, and the
// pair is counted apart by reason. Differences and sums are rounded to 4 decimals (Exa's precision) before comparing.

export const FLAG_AT = 0.9;
export const CLEAR_AT = 0.1;
export const STEADY_WITHIN = 0.15;
export const WIDER_SLACK = 0.05;
export const MIRROR_WITHIN = 0.2;
export const COST_BAR_USD = 0.02;
const WEAK_EVIDENCE = new Set(['analyst_view', 'rumour']);

export const round4 = (x) => Math.round(x * 1e4) / 1e4;

/** A true median (the mean of the two middle values for an even count), with min, max and n. */
export function stats(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (v.length === 0) return { n: 0, min: null, median: null, max: null };
  const mid = Math.floor(v.length / 2);
  const median = v.length % 2 === 1 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return { n: v.length, min: v[0], median, max: v[v.length - 1] };
}

/** A tap record → what the response says. */
export function parsedOf(rec) {
  if (!rec) return { ok: false, why: 'not_sent' };
  if (rec.outcome !== 'ok') return { ok: false, why: rec.outcome ?? 'not_sent' };
  let data;
  try { data = JSON.parse(rec.responseText); } catch { return { ok: false, why: 'unreadable' }; }
  return {
    ok: true,
    answers: data?.decisions ? (data.decisions.answers ?? {}) : null, // review N1: decisions without the question is "missing"
    warnings: (Array.isArray(data?.warnings) ? data.warnings : []).map((w) => w?.code).filter(Boolean),
    results: Array.isArray(data?.results) ? data.results : [],
    usd: Number.isFinite(data?.costDollars?.total) ? data.costDollars.total : null,
  };
}

/** One question's answer: probability · choice · refusal · unrecognised · no_decisions · missing · failed. */
export function answerOf(parsed, name, expect = 'noul') {
  if (!parsed.ok) return { kind: 'failed', why: parsed.why };
  if (!parsed.answers) return { kind: 'no_decisions' };
  const a = parsed.answers[name];
  if (!a) return { kind: 'missing' };
  if (a.type === 'refusal') return { kind: 'refusal', unavailable: parsed.warnings.includes('DECISIONS_UNAVAILABLE') };
  if (expect === 'noul' && a.type === 'noul' && Number.isFinite(a.noul) && a.noul >= 0 && a.noul <= 1) return { kind: 'probability', p: a.noul };
  if (expect === 'choice' && a.type === 'choice' && typeof a.choice === 'string') return { kind: 'choice', choice: a.choice, confidence: a.confidence ?? null };
  return { kind: 'unrecognised', type: a.type ?? null };
}

/** Prompt §4: 0.9 or more is Flag, 0.1 or less is Clear; anything between, or anything but a probability, Can't tell. */
export const wordOf = (ans) => (ans.kind !== 'probability' ? 'cant_tell' : ans.p >= FLAG_AT ? 'flag' : ans.p <= CLEAR_AT ? 'clear' : 'cant_tell');

const tally = (list, key) => list.reduce((acc, x) => { const k = key(x); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
const kindOf = (a) => (a.kind === 'refusal' && a.unavailable ? 'refusal_unavailable' : a.kind);
const whyOf = (a, b) => (a.kind !== 'probability' ? `first_${kindOf(a)}` : `second_${kindOf(b)}`);

/**
 * `exchanges`: [{ label, kind, eventId?, symbol?, body, rec }] — every planned request, sent or not.
 * `events`: eventsOf().events. `subsets`: subsetsOf().
 */
export function countsOf({ events, subsets, exchanges }) {
  const byLabel = new Map(exchanges.map((x) => [x.label, { ...x, parsed: parsedOf(x.rec) }]));
  const q = (label, name, expect) => { const x = byLabel.get(label); return x ? answerOf(x.parsed, name, expect) : { kind: 'failed', why: 'not_planned' }; };
  const p1 = (id) => q(`R1-${id}`, 'happened');

  // ── Answered: every `happened` question (requests 1, 2 and 3); the others beside it. ──
  const happenedLabels = exchanges.filter((x) => ['check', 'repeat', 'wider'].includes(x.kind)).map((x) => x.label);
  const kindsOf = (labels, name, expect) => tally(labels.map((l) => q(l, name, expect)), kindOf);
  const answered = {
    happened: { asked: happenedLabels.length, ...kindsOf(happenedLabels, 'happened') },
    notHappened: { asked: subsets.mirror.length, ...kindsOf(subsets.mirror.map((id) => `R4-${id}`), 'not_happened') },
    evidence: { asked: events.length + subsets.repeat.length, ...kindsOf([...events.map((e) => `R1-${e.id}`), ...subsets.repeat.map((id) => `R2-${id}`)], 'evidence', 'choice') },
    control: { asked: subsets.falseControls.length + subsets.trueControls.length, ...kindsOf([...subsets.falseControls.map((c) => `R5-F-${c.symbol}`), ...subsets.trueControls.map((c) => `R5-T-${c.symbol}`)], 'control') },
  };

  // ── Usable: request 1's word per event, and the spread of its probabilities. ──
  const perEvent = events.map((e) => { const a = p1(e.id); return { id: e.id, a, word: wordOf(a), namesACompany: e.namesACompany }; });
  const words = (list) => ({ flag: list.filter((x) => x.word === 'flag').length, clear: list.filter((x) => x.word === 'clear').length, cantTell: list.filter((x) => x.word === 'cant_tell').length, n: list.length });
  const probs = perEvent.filter((x) => x.a.kind === 'probability').map((x) => x.a.p);
  const buckets = Array.from({ length: 10 }, (_, i) => probs.filter((p) => Math.min(9, Math.floor(p * 10)) === i).length);
  const usable = {
    ...words(perEvent),
    cantTellWhy: tally(perEvent.filter((x) => x.word === 'cant_tell'), (x) => (x.a.kind === 'probability' ? 'between' : kindOf(x.a))),
    namesACompany: words(perEvent.filter((x) => x.namesACompany)),
    namesNoCompany: words(perEvent.filter((x) => !x.namesACompany)),
    spread: stats(probs), buckets,
  };

  // ── Steady: requests 1 and 2. ──
  const steadyPairs = subsets.repeat.map((id) => {
    const a = p1(id); const b = q(`R2-${id}`, 'happened');
    if (a.kind !== 'probability' || b.kind !== 'probability') return { id, two: false, why: whyOf(a, b), words: [wordOf(a), wordOf(b)] };
    const d = round4(Math.abs(a.p - b.p));
    return { id, two: true, d, within: d <= STEADY_WITHIN, words: [wordOf(a), wordOf(b)] };
  });
  const steady = {
    pairs: steadyPairs.length,
    within: steadyPairs.filter((x) => x.within).length,
    twoProbabilities: steadyPairs.filter((x) => x.two).length,
    notTwoWhy: tally(steadyPairs.filter((x) => !x.two), (x) => x.why),
    sameWord: steadyPairs.filter((x) => x.words[0] === x.words[1]).length,
    flagClear: steadyPairs.filter((x) => x.words.includes('flag') && x.words.includes('clear')).length,
    diff: stats(steadyPairs.filter((x) => x.two).map((x) => x.d)),
  };

  // ── The wider window: requests 1 and 3. Holds when the 365-day probability is not lower by more than 0.05. ──
  const widerPairs = subsets.wider.map((id) => {
    const a = p1(id); const b = q(`R3-${id}`, 'happened');
    if (a.kind !== 'probability' || b.kind !== 'probability') return { id, two: false, why: whyOf(a, b) };
    return { id, two: true, drop: round4(a.p - b.p), holds: round4(a.p - b.p) <= WIDER_SLACK };
  });
  const wider = { pairs: widerPairs.length, holds: widerPairs.filter((x) => x.holds).length, twoProbabilities: widerPairs.filter((x) => x.two).length, notTwoWhy: tally(widerPairs.filter((x) => !x.two), (x) => x.why), drop: stats(widerPairs.filter((x) => x.two).map((x) => x.drop)) };

  // ── The mirror: requests 1 and 4. How far the two probabilities are from adding to 1. ──
  const mirrorPairs = subsets.mirror.map((id) => {
    const a = p1(id); const b = q(`R4-${id}`, 'not_happened');
    if (a.kind !== 'probability' || b.kind !== 'probability') return { id, two: false, why: whyOf(a, b) };
    const off = round4(Math.abs(a.p + b.p - 1));
    return { id, two: true, off, within: off <= MIRROR_WITHIN };
  });
  const mirror = { pairs: mirrorPairs.length, within: mirrorPairs.filter((x) => x.within).length, twoProbabilities: mirrorPairs.filter((x) => x.two).length, notTwoWhy: tally(mirrorPairs.filter((x) => !x.two), (x) => x.why), off: stats(mirrorPairs.filter((x) => x.two).map((x) => x.off)) };

  // ── The two ends. ──
  const ends = (list, prefix, ok) => list.map((c) => { const a = q(`R5-${prefix}-${c.symbol}`, 'control'); return { symbol: c.symbol, a, ok: a.kind === 'probability' && ok(a.p) }; });
  const falseEnd = ends(subsets.falseControls, 'F', (p) => p <= CLEAR_AT);
  const trueEnd = ends(subsets.trueControls, 'T', (p) => p >= FLAG_AT);
  const twoEnds = {
    falseAsked: falseEnd.length, falseLow: falseEnd.filter((x) => x.ok).length, falseKinds: tally(falseEnd, (x) => x.a.kind),
    trueAsked: trueEnd.length, trueHigh: trueEnd.filter((x) => x.ok).length, trueKinds: tally(trueEnd, (x) => x.a.kind),
  };

  // ── Evidence kind: request 1's `evidence` choice, and what each Flag rests on. ──
  const ev = events.map((e) => ({ id: e.id, word: wordOf(p1(e.id)), e: q(`R1-${e.id}`, 'evidence', 'choice') }));
  const evKey = (x) => (x.e.kind === 'choice' ? x.e.choice : x.e.kind);
  const flags = ev.filter((x) => x.word === 'flag');
  const evidence = {
    all: tally(ev, evKey),
    byWord: { flag: tally(flags, evKey), clear: tally(ev.filter((x) => x.word === 'clear'), evKey), cantTell: tally(ev.filter((x) => x.word === 'cant_tell'), evKey) },
    flags: flags.length,
    flagsOnWeak: flags.filter((x) => x.e.kind === 'choice' && WEAK_EVIDENCE.has(x.e.choice)).length,
  };

  // ── Sources: per request, how many results, and how many published inside the window it asked for. ──
  const src = exchanges.map((x) => {
    const p = byLabel.get(x.label).parsed;
    if (!p.ok) return { kind: x.kind, ok: false };
    const lo = Date.parse(x.body.startPublishedDate); const hi = Date.parse(x.body.endPublishedDate);
    const dates = p.results.map((r) => Date.parse(r?.publishedDate ?? ''));
    return { kind: x.kind, ok: true, n: p.results.length, inside: dates.filter((d) => Number.isFinite(d) && d >= lo && d <= hi).length, undated: dates.filter((d) => !Number.isFinite(d)).length };
  }).filter((s) => s.ok);
  const sumOf = (list, k) => list.reduce((s, x) => s + x[k], 0);
  const sources = {
    requests: src.length, results: sumOf(src, 'n'), inside: sumOf(src, 'inside'), undated: sumOf(src, 'undated'),
    zeroResults: src.filter((s) => s.n === 0).length,
    perRequest: stats(src.map((s) => s.n)), insidePerRequest: stats(src.map((s) => s.inside)),
    byKind: Object.fromEntries([...new Set(src.map((s) => s.kind))].map((k) => { const l = src.filter((s) => s.kind === k); return [k, { requests: l.length, results: sumOf(l, 'n'), inside: sumOf(l, 'inside'), undated: sumOf(l, 'undated') }]; })),
  };

  // ── Cost and time: the cost each response reports (costDollars.total), and the tap's seconds. ──
  const sent = exchanges.filter((x) => x.rec && x.rec.ms !== null);
  const usdOf = (x) => byLabel.get(x.label).parsed.usd;
  const kinds = [...new Set(exchanges.map((x) => x.kind))];
  const checks = sent.filter((x) => x.kind === 'check');
  const totalReported = sent.map(usdOf).filter(Number.isFinite).reduce((s, v) => s + v, 0);
  const cost = {
    sent: sent.length, priced: sent.filter((x) => Number.isFinite(usdOf(x))).length, totalUsd: totalReported,
    perEventChecked: stats(checks.map(usdOf)), // request 1's reported cost: the bar reads its mean
    perEventCheckedMeanUsd: checks.map(usdOf).filter(Number.isFinite).length ? checks.map(usdOf).filter(Number.isFinite).reduce((s, v) => s + v, 0) / checks.map(usdOf).filter(Number.isFinite).length : null,
    allInPerEventUsd: events.length ? totalReported / events.length : null,
    byKind: Object.fromEntries(kinds.map((k) => { const l = sent.filter((x) => x.kind === k); return [k, { sent: l.length, usd: stats(l.map(usdOf)), seconds: stats(l.map((x) => x.rec.ms / 1000)) }]; })),
    seconds: stats(sent.map((x) => x.rec.ms / 1000)),
  };

  const counts = { events: events.length, answered, usable, steady, wider, mirror, twoEnds, evidence, sources, cost };
  return { counts, bars: barsOf(counts), detail: { perEvent, steadyPairs, widerPairs, mirrorPairs, falseEnd, trueEnd } };
}

/** Prompt §6, as committed. A bar whose count has no denominator is "not measured". */
export function barsOf(c) {
  // Shares compared in whole numbers (k × 10 ≥ 9 × n for "9 in 10"), so 27 of 30 is exactly 9 in 10.
  const met = (ok, measurable = true) => (measurable ? (ok ? 'met' : 'not met') : 'not measured');
  const costMean = c.cost.perEventCheckedMeanUsd;
  return [
    { n: 1, name: 'The two ends', count: `${c.twoEnds.falseLow} of ${c.twoEnds.falseAsked} false at 0.1 or less; ${c.twoEnds.trueHigh} of ${c.twoEnds.trueAsked} true at 0.9 or more`, verdict: met(c.twoEnds.falseLow >= 9 && c.twoEnds.trueHigh >= 9, c.twoEnds.falseAsked > 0 && c.twoEnds.trueAsked > 0) },
    { n: 2, name: 'Steady', count: `${c.steady.within} of ${c.steady.pairs} pairs within 0.15; ${c.steady.flagClear} Flag-and-Clear pairs`, verdict: met(c.steady.within * 10 >= 9 * c.steady.pairs && c.steady.flagClear === 0, c.steady.pairs > 0) },
    { n: 3, name: 'The wider window', count: `${c.wider.holds} of ${c.wider.pairs}`, verdict: met(c.wider.holds * 10 >= 9 * c.wider.pairs, c.wider.pairs > 0) },
    { n: 4, name: 'The mirror', count: `${c.mirror.within} of ${c.mirror.pairs} within 0.2 of adding to 1`, verdict: met(c.mirror.within * 10 >= 8 * c.mirror.pairs, c.mirror.pairs > 0) },
    { n: 5, name: 'Usable', count: `${c.usable.flag + c.usable.clear} of ${c.usable.n} events land Flag or Clear`, verdict: met((c.usable.flag + c.usable.clear) * 2 >= c.usable.n, c.usable.n > 0) },
    // Review C3: compared in whole micro-dollars, so sixty answers of exactly $0.02 are "at most $0.02".
    { n: 6, name: 'Cost', count: costMean === null ? 'no request-1 cost reported' : `$${costMean.toFixed(4)} mean per event checked`, verdict: met(costMean !== null && Math.round(costMean * 1e6) <= Math.round(COST_BAR_USD * 1e6), costMean !== null) },
  ];
}
