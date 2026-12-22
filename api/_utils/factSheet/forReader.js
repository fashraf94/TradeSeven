// api/_utils/factSheet/forReader.js
//
// THE FACT SHEET, CUT DOWN TO WHAT ONE READER MAY SEE (beta task 5.3, rule 8). Pure. The marks are model.js
// FACT_READERS: a fact marked for the reader is kept as it is, one that is not is left out whole (its name too), and a
// group left with nothing is left out. A fact with no mark, and a reader that is none of the three, throw: nothing is
// ever shown by default.

import { FACT_READERS, READERS, isFact } from './model.js';

/**
 * @param {object} sheet   build.js's sheet
 * @param {'research'|'archetype'|'player'} reader
 * @returns {object} the same sheet with only that reader's facts, and `reader`
 */
export function forReader(sheet, reader) {
  if (!READERS.includes(reader)) throw new TypeError(`factSheet: ${String(reader)} is not a reader`);
  const cut = (node, path) => {
    if (isFact(node)) {
      if (!Object.hasOwn(FACT_READERS, path)) throw new TypeError(`factSheet: ${path} is marked for no reader`);
      return FACT_READERS[path].includes(reader) ? node : undefined;
    }
    const kept = Object.entries(node).map(([k, v]) => [k, cut(v, `${path}.${k}`)]).filter(([, v]) => v !== undefined);
    return kept.length > 0 ? Object.freeze(Object.fromEntries(kept)) : undefined;
  };
  const { version, symbol, night, read, stock, plan } = sheet;
  return Object.freeze({ version, symbol, night, reader, read, stock: cut(stock, 'stock') ?? null, plan: plan === null ? null : cut(plan, 'plan') ?? null });
}
