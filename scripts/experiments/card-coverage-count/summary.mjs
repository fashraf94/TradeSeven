// Aggregate as we visit each closing date once. Bit sets retain only
// whether a base card was readable / fired, never a subsequent price.
import { baseIds, idsFor, isQuality, keyOf } from './cards.mjs';
import { slots } from './levels.mjs';

export const regimes = ['uptrend', 'no_trend', 'downtrend', 'unknown'];
export const bump = (obj, k, n = 1) => { obj[k] = (obj[k] ?? 0) + n; };
const keyed = (ids, fn) => Object.fromEntries(ids.map(id => [id, fn(id)]));
const bit = id => 1 << baseIds.indexOf(id);
const all = (1 << baseIds.length) - 1;
const seed = bit('1') | bit('2');
const distributions = n => keyed(regimes, () => ({
  read: new Uint32Array(n), hits: new Uint32Array(n),
}));

function row(ids, n) {
  return {
    read: new Uint32Array(n), hits: new Uint32Array(n), total: 0, fires: 0,
    own: distributions(n), spy: distributions(n), missing: {}, short: 0, tied: 0,
    matrix: keyed(ids, () => 0), alone: 0, possiblyAlone: 0,
    completed: {}, left: {}, right: {}, both: {},
    valid: 0, targets: 0, ordered: 0, qualified: 0, unavailable: {}, distances: [],
    bands: keyed(slots, () => ({ inside: 0, tight: 0, wide: 0 })),
  };
}

export function book(symbols, sessions, gameOnly) {
  const ids = idsFor(gameOnly);
  const cells = symbols.length * sessions.length;
  return {
    ids, symbols, sessions, rows: keyed(ids, () => row(ids, sessions.length)),
    runs: keyed(symbols, () => keyed(ids, () => ({ prior: 'gap', length: 0 }))),
    fired: new Uint32Array(cells), read: new Uint32Array(cells),
    ownState: new Uint8Array(cells), stockIndex: keyed(symbols, k => symbols.indexOf(k)),
    regimeMissing: {}, spyMissing: {}, stockStates: keyed(regimes, () => new Uint32Array(sessions.length)),
  };
}

// A gap on either side censors that end, exactly like a sample boundary.
// Never glue two runs across it or treat a missing observation as a miss.
function observe(r, state, value) {
  if (value === 'fire') {
    if (state.length === 0) state.left = state.prior === 'gap';
    state.length++;
  } else if (state.length) {
    const right = value === 'gap';
    const key = state.left ? (right ? 'both' : 'left') : (right ? 'right' : 'completed');
    bump(r[key], state.length);
    state.length = 0;
  }
  state.prior = value;
}

export function addObservation(b, symbol, i, stock, market) {
  const { out, regime } = stock;
  const pos = b.stockIndex[symbol] * b.sessions.length + i;
  const runs = b.runs[symbol];
  const hits = [];
  if (regime === 'unknown') bump(b.regimeMissing, stock.regimeGap ?? 'missing_fact');
  if (market.regime === 'unknown') bump(b.spyMissing, market.regimeGap ?? 'missing_fact');
  b.stockStates[regime][i]++;
  b.ownState[pos] = regimes.indexOf(regime);
  let readable = 0;
  let fired = 0;
  for (const id of baseIds) {
    if (!out[id].missing) readable |= bit(id);
    if (out[id].fire) fired |= bit(id);
  }
  b.read[pos] = readable;
  b.fired[pos] = fired;
  for (const id of b.ids) {
    const x = out[id];
    const r = b.rows[id];
    if (x.missing) {
      bump(r.missing, x.missing);
      observe(r, runs[id], 'gap');
      continue;
    }
    if (typeof x.fire !== 'boolean') throw new Error('Unclassified reading');
    r.total++;
    r.read[i]++;
    r.own[regime].read[i]++;
    r.spy[market.regime].read[i]++;
    observe(r, runs[id], x.fire ? 'fire' : 'miss');
    if (!x.fire) continue;
    hits.push(id);
    r.fires++;
    r.hits[i]++;
    r.own[regime].hits[i]++;
    r.spy[market.regime].hits[i]++;
    if (x.short) r.short++;
    if (x.tied) r.tied++;
    if (x.valid) r.valid++;
    if (x.target != null) r.targets++;
    if (x.ordered) r.ordered++;
    if (x.qualifies) r.qualified++;
    if (x.unavailable) bump(r.unavailable, x.unavailable);
    if (Number.isFinite(x.distance)) {
      r.distances.push(x.distance);
      for (const slot of slots) r.bands[slot][x.test[slot]]++;
    }
    // A control is compared with the bases of the other 16 cards.
    const others = all ^ bit(keyOf(id));
    if (!(fired & others)) {
      if ((readable & others) === others) r.alone++;
      else r.possiblyAlone++;
    }
  }
  for (const id of hits) for (const other of hits) b.rows[id].matrix[other]++;
}

const week = d => {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7);
  return t.toISOString().slice(0, 10);
};

function coverage() {
  return { n: 0, observed: 0, hits: 0, complete: 0, completeHits: 0, unknown: 0, misses: 0 };
}
function record(c, any, full, hit) {
  c.n++;
  if (any) c.observed++;
  if (full) c.complete++;
  if (hit) {
    c.hits++;
    if (full) c.completeHits++;
  } else if (full) c.misses++;
  else c.unknown++;
}

// Confirmed hits survive a partial panel. A negative needs every card,
// and for a week every held session, to be readable.
export function union(b, mask = all) {
  const nights = coverage();
  const weeks = coverage();
  const states = keyed(regimes, coverage);
  const dates = b.sessions.map(week);
  for (let s = 0; s < b.symbols.length; s++) {
    let any = false, full = true, hit = false;
    for (let i = 0; i < dates.length; i++) {
      const j = s * dates.length + i;
      const read = b.read[j] & mask;
      const yes = Boolean(b.fired[j] & mask);
      record(nights, read, read === mask, yes);
      record(states[regimes[b.ownState[j]]], read, read === mask, yes);
      any ||= Boolean(read);
      full &&= read === mask;
      hit ||= yes;
      if (dates[i] !== dates[i + 1]) {
        record(weeks, any, full, hit);
        any = hit = false;
        full = true;
      }
    }
  }
  return { nights, weeks, states };
}

// Every addition must be a fire against *known* misses on every selected
// base. A second pass holds opportunity constant across all 17 candidates.
export function greedy(b, common = false) {
  let selected = seed;
  const order = [];
  for (let round = 0; round < 3; round++) {
    const gains = keyed(baseIds, () => ({ n: 0, hits: 0, outside: 0 }));
    for (let i = 0; i < b.read.length; i++) {
      if ((common && b.read[i] !== all) || (b.read[i] & selected) !== selected || b.fired[i] & selected) continue;
      for (let k = 0; k < baseIds.length; k++) {
        const flag = 1 << k;
        if (!(b.read[i] & flag) || selected & flag) continue;
        const g = gains[baseIds[k]];
        g.n++;
        if (b.fired[i] & flag) {
          g.hits++;
          if (b.ownState[i] === 1 || b.ownState[i] === 2) g.outside++;
        }
      }
    }
    const id = baseIds.filter(k => !(selected & bit(k)))
      .sort((a, z) => gains[z].hits - gains[a].hits || Number(a) - Number(z))[0];
    if (!gains[id].hits) break;
    const ties = baseIds.filter(k => k !== id && gains[k].hits === gains[id].hits);
    order.push({ id, ...gains[id], ties });
    selected |= bit(id);
  }
  return order;
}

export function finish(b) {
  for (const symbol of b.symbols) for (const id of b.ids) observe(b.rows[id], b.runs[symbol][id], 'gap');
  for (const id of b.ids) {
    const r = b.rows[id];
    const missing = Object.values(r.missing).reduce((a, x) => a + x, 0);
    if (r.total + missing !== b.read.length || r.fires !== r.matrix[id]) throw new Error('Incomplete count');
  }
  return {
    ...b, baseline: union(b, seed), coverage: union(b), order: greedy(b), common: greedy(b, true),
  };
}

export const matrixIds = b => b.ids.filter(k => !isQuality(k));
