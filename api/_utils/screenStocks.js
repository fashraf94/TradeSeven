// api/_utils/screenStocks.js
//
// Research Engine — Phase 1: deterministic filter core.
//
// Deterministic screening over the daily `indexIntelligence/stockRankings` universe.
// The caller reads the `stocks[]` array from Firestore and passes it in; this module
// never touches the network, a model, or Firestore, so it is fully deterministic and
// unit-testable. Its one import is the static sector vocabulary (STOCK_UNIVERSE from
// rankingConfig.js, in api/_utils) — pure data, used to canonicalize sector filters.
//
// `screenStocks(stocks, screenSpec)` validates the spec against an inline allowlist
// (api/ cannot import from src/, and the calibration-fence scoring modules are off
// limits — so the allowlist, archetype keys and momentum-factor keys are defined here),
// applies AND-combined filters, sorts by one rank key, slices to a limit, and projects
// each survivor into a value-carrying result that mirrors the source stock shape. The
// result set is therefore a self-contained, serializable artifact — the seam that makes
// the later "save" (Phase 4) and "analyze" (Phase 5) rungs cheap to add.
//
// Honesty discipline: any predicate naming an absent field, an unsupported op, or a
// malformed value is DROPPED and reported in `rejectedFilters[]` — never silently
// applied, never silently ignored.

import { STOCK_UNIVERSE } from './rankingConfig.js';

// ── Allowlist (inline; mirrors the persisted stock shape) ────────────────────────────

// Top-level scalar / categorical / boolean fields written per stock in the rankings
// entry (`stockEntry`, api/cron/compute-index-intelligence.js:1380-1443; baggerBombRank is
// added afterwards by assignGameModeRanks at :1449). `trend` and `recentAction` are NOT
// here: the job writes them as objects, so they are namespaces below.
export const SCALAR_FIELDS = Object.freeze(new Set([
  'symbol', 'sectorId', 'sectorName', 'industryName',
  'fundamentalScore', 'fundamentalRank',
  'technicalScore', 'technicalRank', 'sectorTechnicalRank', 'sectorTechnicalTotal',
  'compositeScore', 'baggerBombFit', 'baggerBombRank',
  'atrPercentile', 'dailyRange', 'nr7Flag', 'bBandwidthPercentile',
  'momentumScore', 'momentumRank', 'sma200_position',
  // Conversational Performance — realized period returns (signed percent; null on thin history)
  'return1W', 'return1M', 'return3M', 'returnYTD', 'return12M',
]));

// The 6 archetype keys under `arch_scores` (compute-index-intelligence.js:47).
export const ARCH_KEYS = Object.freeze([
  'momentum_chaser', 'contrarian', 'diversifier', 'degen', 'analyst', 'guardian',
]);

// The 12 keys under `momentumFactors` (momentumScoring.js:553-566).
export const MOMENTUM_KEYS = Object.freeze([
  'residualMomentum', 'intermediateRS', 'acceleration', 'turnoverMom', 'fip', 'ker',
  'stability', 'heat', 'quality', 'overextensionPenalty', 'momentumBreakPenalty',
  'peadAdjustment',
]);

// The three readings under `trend`, each the price against one average:
//   trend = { shortTerm (20-day), intermediate (50-day), longTerm (200-day) }
// (compute-index-intelligence.js:1071-1075, carried onto the entry at :1428). Each is
// 'up' (price above the average), 'down' (at or below), or null (too little history) —
// classifyTrend, technicalCalculations.js:477-482.
export const TREND_KEYS = Object.freeze(['shortTerm', 'intermediate', 'longTerm']);
export const TREND_VALUES = Object.freeze(['up', 'down']);

// The one reading under `recentAction`: the last daily candle's pattern
// (compute-index-intelligence.js:1097-1099, carried at :1434), one of detectCandlePattern's
// labels (analyticalPrimitives.js:297-347) or null when no pattern shows.
export const RECENT_ACTION_KEYS = Object.freeze(['lastCandlePattern']);
export const CANDLE_PATTERNS = Object.freeze([
  'bullish_engulfing', 'bearish_engulfing', 'hammer', 'shooting_star', 'doji',
]);

// Namespaces addressable via dot-path (`arch_scores.degen`, `momentumFactors.heat`,
// `trend.intermediate`, `recentAction.lastCandlePattern`).
export const NESTED_NAMESPACES = Object.freeze({
  arch_scores: Object.freeze(new Set(ARCH_KEYS)),
  momentumFactors: Object.freeze(new Set(MOMENTUM_KEYS)),
  trend: Object.freeze(new Set(TREND_KEYS)),
  recentAction: Object.freeze(new Set(RECENT_ACTION_KEYS)),
});

// Word fields: the four readings that hold a word from a closed list, not a number. They
// take eq / neq / in only, with a value from their list (trimmed and lower-cased before
// the check, so 'UP' compares as 'up' — a rejected filter would widen the screen), and
// they can never be a rankBy field.
const WORD_FIELD_OPS = Object.freeze(new Set(['eq', 'neq', 'in']));
export const WORD_FIELD_VALUES = Object.freeze({
  'trend.shortTerm': TREND_VALUES,
  'trend.intermediate': TREND_VALUES,
  'trend.longTerm': TREND_VALUES,
  'recentAction.lastCandlePattern': CANDLE_PATTERNS,
});

function wordFieldValues(field) {
  return typeof field === 'string' && Object.prototype.hasOwnProperty.call(WORD_FIELD_VALUES, field)
    ? WORD_FIELD_VALUES[field]
    : null;
}

// Trim + lower-case a word-field value (a string, or each string in an `in` list).
// Anything else passes through untouched and then fails the list check.
function normalizeWordValue(value) {
  const one = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v);
  return Array.isArray(value) ? value.map(one) : one(value);
}

export const SUPPORTED_OPS = Object.freeze(new Set([
  'gt', 'gte', 'lt', 'lte', 'eq', 'neq', 'in', 'between', 'isTrue', 'isFalse',
]));

// Always carried on every result so the artifact is self-describing even when a query
// references none of them (spec §5 baseline). All flat scalars.
export const BASELINE_FIELDS = Object.freeze([
  'symbol', 'sectorName', 'industryName', 'compositeScore', 'baggerBombFit', 'momentumScore',
]);

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 25;
// Defensive bounds on an untrusted (model-emitted) spec — the caller never
// hand-validates it, so cap the work it can request. Extra filters are
// truncated (with a report); an `in` list longer than this is rejected.
export const MAX_FILTERS = 50;
export const MAX_IN_VALUES = 100;

// ── Pure helpers (exported for direct unit testing) ──────────────────────────────────

/**
 * True only for an allowlisted field. Scalars match directly; a single-dot path matches
 * only when the namespace is known AND the sub-key is in that namespace's set.
 *   compositeScore ✓ · arch_scores.degen ✓ · momentumFactors.heat ✓ · trend.intermediate ✓
 *   arch_scores ✗ (bare) · trend ✗ (bare) · arch_scores.bogus ✗ · pe_ratio ✗ · a.b.c ✗
 */
export function isAllowedField(field) {
  if (typeof field !== 'string' || field.length === 0) return false;
  const dot = field.indexOf('.');
  if (dot === -1) return SCALAR_FIELDS.has(field);
  const ns = field.slice(0, dot);
  const key = field.slice(dot + 1);
  if (!ns || !key || key.includes('.')) return false;
  // hasOwnProperty guard so inherited names (constructor, __proto__, …) never resolve.
  const allowed = Object.prototype.hasOwnProperty.call(NESTED_NAMESPACES, ns)
    ? NESTED_NAMESPACES[ns]
    : null;
  return allowed instanceof Set ? allowed.has(key) : false;
}

/**
 * Dot-path-aware value read. Returns `undefined` on any missing hop (including the empty
 * `arch_scores: {}` and `momentumFactors: null` cases the source doc produces).
 */
export function resolveField(stock, field) {
  if (stock == null || typeof field !== 'string') return undefined;
  const dot = field.indexOf('.');
  if (dot === -1) return stock[field];
  const ns = field.slice(0, dot);
  const key = field.slice(dot + 1);
  const parent = stock[ns];
  if (parent == null || typeof parent !== 'object') return undefined;
  return parent[key];
}

/**
 * Evaluate one predicate. A null/undefined field value fails EVERY op — a stock missing
 * the referenced field cannot satisfy a filter on it (mirrors RankingsView.jsx:93).
 * Numeric ops never throw: a non-numeric operand simply yields no match.
 */
export function evaluateOp(op, fieldValue, specValue) {
  if (fieldValue == null) return false;

  switch (op) {
    case 'isTrue':  return fieldValue === true;
    case 'isFalse': return fieldValue === false;
    case 'eq':      return looseEquals(fieldValue, specValue);
    case 'neq':     return !looseEquals(fieldValue, specValue);
    case 'in':      return Array.isArray(specValue) && specValue.some(v => looseEquals(fieldValue, v));
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const a = Number(fieldValue);
      const b = Number(specValue);
      if (Number.isNaN(a) || Number.isNaN(b)) return false;
      if (op === 'gt') return a > b;
      if (op === 'gte') return a >= b;
      if (op === 'lt') return a < b;
      return a <= b;
    }
    case 'between': {
      if (!Array.isArray(specValue) || specValue.length !== 2) return false;
      const a = Number(fieldValue);
      const lo = Number(specValue[0]);
      const hi = Number(specValue[1]);
      if (Number.isNaN(a) || Number.isNaN(lo) || Number.isNaN(hi)) return false;
      return a >= lo && a <= hi;
    }
    default:
      return false; // unsupported ops are rejected at validation time; this is belt-and-braces
  }
}

// Numeric comparison when BOTH operands are finite-numeric (and non-empty, non-boolean,
// non-null); otherwise strict equality. Lets `fundamentalRank eq 1` match value `'1'` or
// `1` while keeping `sectorName eq 'Technology'` a plain string compare.
function looseEquals(a, b) {
  if (a === b) return true;
  if (typeof a === 'boolean' || typeof b === 'boolean') return false;
  if (a == null || b == null) return false;
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb)
      && String(a).trim() !== '' && String(b).trim() !== '') {
    return na === nb;
  }
  return false;
}

// ── Sector value canonicalization (scoped to sectorName / sectorId) ───────────────────
//
// The model emits a sector string from the research prompt; the stored value comes from
// STOCK_UNIVERSE[sectorId].name — the same source compute-index-intelligence.js writes.
// A free-form variant ("Health Care", "HEALTHCARE", "Information Technology") is not ===
// the stored form ("Healthcare", "Technology"), so a strict compare matched nothing. We
// canonicalize BOTH sides of a sector comparison so casing/spacing drift and a fixed set
// of GICS-official / data-provider synonyms resolve to the stored name. Applied ONLY to
// sector fields — every other string field stays an exact compare.

const SECTOR_FIELDS = Object.freeze(new Set(['sectorName', 'sectorId']));

// Lowercase + strip all whitespace → a normalized lookup key.
function normalizeSectorKey(value) {
  return String(value).toLowerCase().replace(/\s+/g, '');
}

// normalized key → canonical stored sectorName. Seeded from STOCK_UNIVERSE (the stored
// vocabulary), then a fixed alias set for synonyms that are NOT mere spacing differences.
// Exact equivalences only — no fuzzy/partial matching.
const CANONICAL_SECTOR_BY_KEY = (() => {
  const byKey = new Map();
  for (const sector of Object.values(STOCK_UNIVERSE)) {
    if (sector && typeof sector.name === 'string') {
      byKey.set(normalizeSectorKey(sector.name), sector.name);
    }
  }
  const ALIASES = {
    'Health Care': 'Healthcare',
    'Information Technology': 'Technology',
    'Consumer Cyclical': 'Consumer Discretionary',
    'Consumer Defensive': 'Consumer Staples',
    'Financial Services': 'Financials',
    'Basic Materials': 'Materials',
  };
  for (const [alias, canonical] of Object.entries(ALIASES)) {
    byKey.set(normalizeSectorKey(alias), canonical);
  }
  return byKey;
})();

/**
 * Canonicalize one sector value for comparison. A known stored name or alias resolves to
 * the canonical stored name; any other string falls back to its normalized (case/space-
 * insensitive) form so unknown values still compare tolerantly. Non-strings pass through
 * untouched (so numeric coercion / null handling in evaluateOp stays unaffected).
 */
export function canonicalizeSector(value) {
  if (typeof value !== 'string') return value;
  const key = normalizeSectorKey(value);
  return CANONICAL_SECTOR_BY_KEY.get(key) ?? key;
}

// Canonicalize a spec value, which may be a scalar (eq / neq) or an array (in / between).
function canonicalizeSectorSpec(value) {
  return Array.isArray(value) ? value.map(canonicalizeSector) : canonicalizeSector(value);
}

// ── Industry value canonicalization (scoped to industryName) ──────────────────────────
//
// Mirrors the sector treatment for case/whitespace drift, but with NO alias table: the
// industry vocabulary has a single canonical source — the GICS strings in our own
// STOCK_INDUSTRIES map — so there are no data-provider synonyms to remap. Reuses
// normalizeSectorKey (lowercase + strip whitespace); a value that isn't a known industry
// simply stays its normalized self and won't spuriously match. Scoped to industryName only.

const INDUSTRY_FIELDS = Object.freeze(new Set(['industryName']));

/**
 * Canonicalize one industry value for comparison: case/whitespace-insensitive, no aliasing.
 * Non-strings pass through untouched (numeric coercion / null handling stays unaffected).
 */
export function canonicalizeIndustry(value) {
  return typeof value === 'string' ? normalizeSectorKey(value) : value;
}

// Canonicalize a spec value (scalar for eq / neq, array for in / between).
function canonicalizeIndustrySpec(value) {
  return Array.isArray(value) ? value.map(canonicalizeIndustry) : canonicalizeIndustry(value);
}

// ── Internal validation / sort / projection ──────────────────────────────────────────

// `*Rank` fields are 1 = best, so they sort ascending by default; every other numeric
// field sorts descending (higher score = better).
const RANK_SUFFIX = /Rank$/;
function inferDirection(field) {
  return RANK_SUFFIX.test(field) ? 'asc' : 'desc';
}

function clampLimit(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  const truncated = Math.trunc(n);
  if (truncated < 1) return DEFAULT_LIMIT;
  return Math.min(truncated, MAX_LIMIT);
}

// Returns a machine-readable reason if the predicate is invalid, else null.
function predicateRejectionReason(pred) {
  if (pred == null || typeof pred !== 'object' || Array.isArray(pred)) return 'malformed_predicate';
  if (typeof pred.field !== 'string' || pred.field.length === 0) return 'malformed_predicate';
  if (!isAllowedField(pred.field)) return 'field_not_allowed';
  if (typeof pred.op !== 'string' || !SUPPORTED_OPS.has(pred.op)) return 'unsupported_op';
  const wordValues = wordFieldValues(pred.field);
  if (wordValues && !WORD_FIELD_OPS.has(pred.op)) return 'unsupported_op';
  if (pred.op === 'in' && !Array.isArray(pred.value)) return 'malformed_value';
  if (pred.op === 'in' && pred.value.length > MAX_IN_VALUES) return 'value_too_large';
  if (pred.op === 'between' && (!Array.isArray(pred.value) || pred.value.length !== 2)) return 'malformed_value';
  if (wordValues) {
    // Every value must be on the field's list; an empty `in` list (which could match
    // nothing) is refused too.
    const value = normalizeWordValue(pred.value);
    const values = pred.op === 'in' ? value : [value];
    if (values.length === 0 || !values.every(v => wordValues.includes(v))) return 'malformed_value';
  }
  return null;
}

// A plain-words detail for the trend and candle fields, or null for every other field
// (which keeps its generic detail below). Covers the bare names and unknown readings
// (`trend`, `trend.weekly`), a wrong op, a value off the list, and a rankBy attempt.
function wordFieldDetail(reason, field) {
  if (typeof field !== 'string') return null;
  if (reason === 'field_not_allowed' || reason === 'invalid_rank_field') {
    if (field === 'trend' || field.startsWith('trend.')) {
      if (!wordFieldValues(field)) {
        return `Trend has three readings: ${TREND_KEYS.map(k => `trend.${k}`).join(', ')}`;
      }
    }
    if (field === 'recentAction' || field.startsWith('recentAction.')) {
      if (!wordFieldValues(field)) {
        return `Recent action has one reading: ${RECENT_ACTION_KEYS.map(k => `recentAction.${k}`).join(', ')}`;
      }
    }
  }
  const values = wordFieldValues(field);
  if (!values) return null;
  const isTrend = values === TREND_VALUES;
  switch (reason) {
    case 'unsupported_op': return `${field} takes eq, neq or in`;
    case 'malformed_value': return isTrend
      ? `${field} is 'up' or 'down'`
      : `${field} is one of: ${values.join(', ')}`;
    case 'invalid_rank_field': return isTrend
      ? `${field} is a word ('up' or 'down'), not a number, so it can't rank stocks`
      : `${field} is a word (a candle name), not a number, so it can't rank stocks`;
    default: return null;
  }
}

function rejectionDetail(reason, field, op) {
  const wordDetail = wordFieldDetail(reason, field);
  if (wordDetail) return wordDetail;
  switch (reason) {
    case 'field_not_allowed': return `Field '${field}' is not in the screening allowlist`;
    case 'unsupported_op': return `Op '${op}' is not supported`;
    case 'malformed_value': return `Value for op '${op}' is malformed`;
    case 'value_too_large': return `Value array for op '${op}' exceeds ${MAX_IN_VALUES} entries`;
    case 'too_many_filters': return `Only the first ${MAX_FILTERS} filters were applied`;
    case 'malformed_predicate': return 'Predicate must be an object with a non-empty string field';
    case 'invalid_rank_field': return `rankBy.field '${field}' is not in the screening allowlist`;
    case 'unsupported_rank_direction': return "rankBy.direction must be 'asc' or 'desc'";
    case 'unsupported_in_rollup': return field
      ? `Filter on '${field}' isn't applied to an industry rollup — rollups rank all qualifying industries`
      : "Filters aren't applied to an industry rollup — rollups rank all qualifying industries";
    default: return 'Rejected';
  }
}

// Compare two resolved values for sorting. Missing values always sort LAST, in either
// direction. Numeric when both are finite-numeric; otherwise a deterministic, locale-
// independent string compare.
function compareValues(va, vb, asc) {
  const aMissing = va == null;
  const bMissing = vb == null;
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;

  const na = Number(va);
  const nb = Number(vb);
  const bothNumeric = typeof va !== 'boolean' && typeof vb !== 'boolean'
    && Number.isFinite(na) && Number.isFinite(nb)
    && String(va).trim() !== '' && String(vb).trim() !== '';

  if (bothNumeric) {
    return asc ? na - nb : nb - na;
  }
  const sa = String(va);
  const sb = String(vb);
  if (sa === sb) return 0;
  const lt = sa < sb;
  return asc ? (lt ? -1 : 1) : (lt ? 1 : -1);
}

// Code-unit symbol compare — fully deterministic regardless of host locale.
function tieBreakSymbol(a, b) {
  const sa = a && a.symbol != null ? String(a.symbol) : '';
  const sb = b && b.symbol != null ? String(b.symbol) : '';
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

function sortStocks(stocks, rankBy) {
  const asc = rankBy.direction === 'asc';
  const copy = [...stocks];
  copy.sort((a, b) => {
    const primary = compareValues(resolveField(a, rankBy.field), resolveField(b, rankBy.field), asc);
    if (primary !== 0) return primary;
    return tieBreakSymbol(a, b);
  });
  return copy;
}

function collectReferencedFields(validFilters, rankBy) {
  const fields = new Set();
  for (const f of validFilters) fields.add(f.field);
  if (rankBy && rankBy.field) fields.add(rankBy.field);
  return fields;
}

// Project a stock into a value-carrying result that mirrors the source shape: scalars
// flat, nested namespaces (arch_scores / momentumFactors / trend / recentAction) keep their parent object and
// MERGE when multiple sub-keys are referenced. Resolved-but-absent values become `null`
// (never `undefined`) so the object is cleanly serializable.
function projectResult(stock, referencedFields) {
  const result = {};

  for (const f of BASELINE_FIELDS) {
    const v = stock ? stock[f] : undefined;
    result[f] = v === undefined ? null : v;
  }

  for (const field of referencedFields) {
    const dot = field.indexOf('.');
    if (dot === -1) {
      if (BASELINE_FIELDS.includes(field)) continue; // already carried — no duplicate key
      const v = resolveField(stock, field);
      result[field] = v === undefined ? null : v;
    } else {
      const ns = field.slice(0, dot);
      const key = field.slice(dot + 1);
      const v = resolveField(stock, field);
      if (result[ns] == null || typeof result[ns] !== 'object') {
        result[ns] = {};
      }
      result[ns][key] = v === undefined ? null : v;
    }
  }

  return result;
}

// ── Public API ───────────────────────────────────────────────────────────────────────

/**
 * Deterministically screen a stock universe against a screen spec.
 *
 * @param {Array<object>} stocks - the `.stocks` array from indexIntelligence/stockRankings
 * @param {{filters?: Array, rankBy?: object, limit?: number}} screenSpec
 * @returns {{
 *   results: Array<object>,        // projected, sorted, limited, value-carrying
 *   appliedSpec: object,           // the effective (cleaned) spec actually run
 *   rejectedFilters: Array<object>,// honest report of dropped predicates / rankBy issues
 *   matchCount: number,            // count after filtering, BEFORE the limit slice
 *   universeSize: number,          // input length
 *   computedAt: string,            // ISO timestamp — when THIS screen ran
 * }}
 */
export function screenStocks(stocks, screenSpec) {
  const universe = Array.isArray(stocks) ? stocks : [];
  const universeSize = universe.length;
  const spec = (screenSpec && typeof screenSpec === 'object') ? screenSpec : {};
  const computedAt = new Date().toISOString();

  const rejectedFilters = [];

  // 1. Validate filters (in order; first failing check rejects the predicate).
  const allFilters = Array.isArray(spec.filters) ? spec.filters : [];
  const rawFilters = allFilters.slice(0, MAX_FILTERS);
  if (allFilters.length > MAX_FILTERS) {
    rejectedFilters.push({
      scope: 'filters',
      field: null,
      op: null,
      value: null,
      reason: 'too_many_filters',
      detail: rejectionDetail('too_many_filters'),
    });
  }
  const validFilters = [];
  for (const pred of rawFilters) {
    const reason = predicateRejectionReason(pred);
    if (reason) {
      const isObj = pred != null && typeof pred === 'object';
      rejectedFilters.push({
        scope: 'filter',
        field: isObj ? (pred.field ?? null) : null,
        op: isObj ? (pred.op ?? null) : null,
        value: isObj ? (pred.value ?? null) : null,
        reason,
        detail: rejectionDetail(reason, isObj ? pred.field : undefined, isObj ? pred.op : undefined),
      });
    } else {
      // A word field carries the trimmed, lower-cased word it is compared with, so the
      // applied spec (and the spec line drawn from it) shows the word that was matched.
      const value = wordFieldValues(pred.field) ? normalizeWordValue(pred.value) : pred.value;
      validFilters.push({ field: pred.field, op: pred.op, value });
    }
  }

  // 2. Validate rankBy — field and direction independently.
  const rawRank = (spec.rankBy && typeof spec.rankBy === 'object') ? spec.rankBy : null;
  let rankByFallback = false;
  let rankField;
  let rankDirection;

  // A word field (trend reading, candle) is allowlisted for filters but holds a word, not
  // a number, so it is refused as a rank key like any non-allowlisted field.
  if (!rawRank || typeof rawRank.field !== 'string' || !isAllowedField(rawRank.field)
      || wordFieldValues(rawRank.field)) {
    // Bad or absent field → fall back to the doc's native composite-desc sort.
    if (rawRank && rawRank.field !== undefined) {
      rejectedFilters.push({
        scope: 'rankBy',
        field: rawRank.field ?? null,
        op: null,
        value: null,
        reason: 'invalid_rank_field',
        detail: rejectionDetail('invalid_rank_field', rawRank.field),
      });
      rankByFallback = true;
    }
    rankField = 'compositeScore';
    rankDirection = 'desc';
  } else {
    // Valid field. Explicit asc/desc wins; an invalid (but present) direction is reported
    // and the direction inferred — the requested FIELD still stands (no composite fallback).
    rankField = rawRank.field;
    if (rawRank.direction === 'asc' || rawRank.direction === 'desc') {
      rankDirection = rawRank.direction;
    } else {
      rankDirection = inferDirection(rankField);
      if (rawRank.direction !== undefined && rawRank.direction !== null) {
        rejectedFilters.push({
          scope: 'rankBy',
          field: rankField,
          op: null,
          value: rawRank.direction,
          reason: 'unsupported_rank_direction',
          detail: rejectionDetail('unsupported_rank_direction'),
        });
      }
    }
  }
  const rankBy = { field: rankField, direction: rankDirection };

  // 3. Filter (AND). Zero valid filters ⇒ every stock passes (rank-only).
  const matched = universe.filter(stock =>
    validFilters.every((f) => {
      const fieldValue = resolveField(stock, f.field);
      // Sector fields compare on canonicalized values (both sides) so a model-emitted
      // variant resolves to the stored form; every other field stays an exact compare.
      if (SECTOR_FIELDS.has(f.field)) {
        return evaluateOp(f.op, canonicalizeSector(fieldValue), canonicalizeSectorSpec(f.value));
      }
      // industryName: same case/whitespace-insensitive matching as sector, no alias table.
      if (INDUSTRY_FIELDS.has(f.field)) {
        return evaluateOp(f.op, canonicalizeIndustry(fieldValue), canonicalizeIndustrySpec(f.value));
      }
      return evaluateOp(f.op, fieldValue, f.value);
    }),
  );
  const matchCount = matched.length;

  // 4. Sort, then 5. limit.
  const sorted = sortStocks(matched, rankBy);
  const limit = clampLimit(spec.limit);
  const limited = sorted.slice(0, limit);

  // 6. Project to value-carrying, source-shaped results.
  const referencedFields = collectReferencedFields(validFilters, rankBy);
  const results = limited.map(stock => projectResult(stock, referencedFields));

  // 7. appliedSpec echoes the effective spec actually run.
  const appliedSpec = { filters: validFilters, rankBy, limit, rankByFallback };

  return { results, appliedSpec, rejectedFilters, matchCount, universeSize, computedAt };
}

// ── Industry rollup query (Phase 2) ───────────────────────────────────────────────────
//
// Ranks the industries THEMSELVES ("top performing industries last month"). The rollup is
// precomputed in the daily doc (compute-index-intelligence.js buildIndustriesRollup), so
// this just validates rankBy, sorts (nulls last), slices, and projects industry rows.
// There are NO per-stock filters in a rollup (V1). It returns the same envelope shape as
// screenStocks so the endpoint payload stays uniform.

// The only fields an industry rollup can rank by — the aggregated return horizons +
// momentumScore (compute-index-intelligence.js ROLLUP_METRICS). No string / per-stock fields.
export const ROLLUP_RANK_FIELDS = Object.freeze(new Set([
  'return1W', 'return1M', 'return3M', 'returnYTD', 'return12M', 'momentumScore',
]));

const DEFAULT_ROLLUP_RANK_FIELD = 'return1M';

/**
 * Deterministically rank the precomputed industry rollup.
 *
 * @param {Object<string, object>} industries - the `.industries` map from stockRankings
 * @param {{rankBy?: object, limit?: number, screenType?: string}} screenSpec
 * @returns {{ results, appliedSpec, rejectedFilters, matchCount, universeSize, computedAt }}
 *   results: [{ name, totalStocks, stocks, field, value }] (sorted, limited)
 */
export function screenIndustries(industries, screenSpec) {
  const all = (industries && typeof industries === 'object' && !Array.isArray(industries))
    ? Object.values(industries)
    : [];
  const universeSize = all.length;
  const spec = (screenSpec && typeof screenSpec === 'object') ? screenSpec : {};
  const computedAt = new Date().toISOString();
  const rejectedFilters = [];

  // Validate rankBy — must be one of the aggregated rollup fields. Bad/absent → return1M desc.
  const rawRank = (spec.rankBy && typeof spec.rankBy === 'object') ? spec.rankBy : null;
  let rankField;
  let rankDirection;
  let rankByFallback = false;

  if (!rawRank || typeof rawRank.field !== 'string' || !ROLLUP_RANK_FIELDS.has(rawRank.field)) {
    if (rawRank && rawRank.field !== undefined) {
      rejectedFilters.push({
        scope: 'rankBy',
        field: rawRank.field ?? null,
        op: null,
        value: null,
        reason: 'invalid_rank_field',
        detail: `rankBy.field '${rawRank.field}' can't rank industries — use a return horizon (return1W/1M/3M/YTD/12M) or momentumScore`,
      });
      rankByFallback = true;
    }
    rankField = DEFAULT_ROLLUP_RANK_FIELD;
    rankDirection = 'desc';
  } else {
    rankField = rawRank.field;
    if (rawRank.direction === 'asc' || rawRank.direction === 'desc') {
      rankDirection = rawRank.direction;
    } else {
      rankDirection = 'desc';
      if (rawRank.direction !== undefined && rawRank.direction !== null) {
        rejectedFilters.push({
          scope: 'rankBy',
          field: rankField,
          op: null,
          value: rawRank.direction,
          reason: 'unsupported_rank_direction',
          detail: rejectionDetail('unsupported_rank_direction'),
        });
      }
    }
  }
  const rankBy = { field: rankField, direction: rankDirection };

  // Industry rollups rank ALL qualifying industries — per-stock filters are NOT applied in
  // V1. Report any the model emitted so a dropped filter is never silent (mirrors the
  // screenStocks "never silently ignored" contract). Capped like the stock path.
  const specFilters = Array.isArray(spec.filters) ? spec.filters.slice(0, MAX_FILTERS) : [];
  for (const pred of specFilters) {
    const isObj = pred != null && typeof pred === 'object';
    rejectedFilters.push({
      scope: 'filter',
      field: isObj ? (pred.field ?? null) : null,
      op: isObj ? (pred.op ?? null) : null,
      value: isObj ? (pred.value ?? null) : null,
      reason: 'unsupported_in_rollup',
      detail: rejectionDetail('unsupported_in_rollup', isObj ? pred.field : undefined),
    });
  }

  // Sort (nulls last via compareValues), deterministic name tiebreak; then slice.
  const asc = rankDirection === 'asc';
  const sorted = [...all].sort((a, b) => {
    const primary = compareValues(a ? a[rankField] : undefined, b ? b[rankField] : undefined, asc);
    if (primary !== 0) return primary;
    const na = a && a.name != null ? String(a.name) : '';
    const nb = b && b.name != null ? String(b.name) : '';
    return na < nb ? -1 : na > nb ? 1 : 0;
  });
  const limit = clampLimit(spec.limit);
  const limited = sorted.slice(0, limit);

  // Project industry rows: identity + the ranked value (+ its field for the renderer).
  const results = limited.map((ind) => ({
    name: ind.name,
    totalStocks: ind.totalStocks ?? (Array.isArray(ind.stocks) ? ind.stocks.length : null),
    stocks: Array.isArray(ind.stocks) ? ind.stocks : [],
    field: rankField,
    value: ind && ind[rankField] != null ? ind[rankField] : null,
  }));

  // screenType echoed on appliedSpec so the endpoint persists it (refinement continuity).
  // filters: [] makes explicit that a rollup applies no per-stock filters (any the model
  // emitted are surfaced in rejectedFilters above).
  const appliedSpec = { screenType: 'industries', filters: [], rankBy, limit, rankByFallback };

  return { results, appliedSpec, rejectedFilters, matchCount: universeSize, universeSize, computedAt };
}

export default screenStocks;
