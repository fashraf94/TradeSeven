// scripts/experiments/setup-scan-2026/formatters.mjs
//
// Beta task 5.2, session 2, ONE DATE FORMATTER OF EACH KIND. The calendar of record makes a new Intl.DateTimeFormat for every
// date it is asked about (0.2 ms each), and the evaluator asks it about each of a row's 55 sessions: nine tenths of the
// time of a run. The calendar and the evaluator stay as they are. Here, for this process only, a formatter asked for again with
// the same locale and options is the one already made; a formatter holds no state, so what it says is the same.
//
// A test holds that: the same nights computed with this and without it, to the same bytes.

/** Reuse formatters in this process from here on. Returns the function that puts the real maker back. */
export function reuseFormatters() {
  const real = Intl.DateTimeFormat;
  const kept = new Map();
  const make = (_target, args) => {
    const key = JSON.stringify(args);
    if (!kept.has(key)) kept.set(key, new real(...args));
    return kept.get(key);
  };
  Intl.DateTimeFormat = new Proxy(real, { construct: make, apply: (target, _self, args) => make(target, args) });
  return () => { Intl.DateTimeFormat = real; };
}
