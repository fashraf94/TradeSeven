import {
  toDecimal as D, addDecimal, subtractDecimal, multiplyDecimal, compareDecimal as cmp,
  divideByInteger, toNumber,
} from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import {
  PRACTICE_FIELD_SLOT_NAMES, PRACTICE_FIELD_SLOT_HORIZON, PRACTICE_FIELD_SLOTS,
} from '../../../src/data/practiceFieldSlots.js';
import { HORIZON_WINDOW_SESSIONS } from '../../../src/constants/hypothesisRecords.js';
import { factsOf, levelsOf, planAt, STOP_ATR_BUFFER } from '../base-cards-first-measurement/cards.mjs';

export const bands = PRACTICE_FIELD_SLOTS.B5_LINE_DISTANCE;
export const slots = PRACTICE_FIELD_SLOT_NAMES;
export const horizon = slot => HORIZON_WINDOW_SESSIONS[PRACTICE_FIELD_SLOT_HORIZON[slot]];
export const slotFor = days => slots.find(s => horizon(s) === days) ?? null;
export const scale = (a, b) => multiplyDecimal(D(a), D(b));
export const below = (p, atr, k = 1) => subtractDecimal(D(p), scale(atr, k));
export const plusTwo = (p, atr) => addDecimal(D(p), scale(atr, 2));
export const mid = (a, b) => divideByInteger(addDecimal(D(a), D(b)), 2);
export const atMost = (x, k, y) => cmp(D(x), scale(k, y)) <= 0;
export const within = (high, low, limit) => cmp(subtractDecimal(D(high), D(low)), scale(low, limit)) <= 0;

// Keep exact levels through all gates, including synthetic 2-ATR targets.
// Conversion for display happens only after the classifications.
export function levels(close, stop, target = null) {
  const c = D(close);
  const risk = subtractDecimal(c, stop);
  const valid = cmp(stop, D(0)) > 0 && cmp(risk, D(0)) > 0;
  const ordered = valid && target !== null && cmp(target, c) > 0;
  const test = {};
  for (const slot of slots) {
    const { min, max } = bands[slot];
    test[slot] = cmp(risk, scale(close, min)) < 0 ? 'tight'
      : cmp(risk, scale(close, max)) > 0 ? 'wide' : 'inside';
  }
  return {
    fire: true, valid, ordered, stop: toNumber(stop), target: target && toNumber(target),
    qualifies: ordered && cmp(subtractDecimal(target, c), risk) >= 0,
    distance: toNumber(risk) / close, test,
  };
}

export function pullbackLevels(entry) {
  const facts = factsOf(entry);
  const l = levelsOf(facts);
  if (l.status === 'unavailable') return { fire: true, valid: false, unavailable: l.why };
  const out = levels(l.C, l.exact?.s ?? below(facts.L, facts.A, STOP_ATR_BUFFER),
    l.status === 'measurable' ? D(l.T) : null);
  if (l.status === 'measurable') out.qualifies = planAt(l, l.C).cls === 'qualifies';
  return out;
}
