// api/_utils/factSheet/forReader.js
//
// THE FACT SHEET, CUT DOWN TO WHAT ONE READER MAY SEE (beta task 5.3, rule 8). Pure. The marks are model.js
// FACT_READERS: a fact marked for the reader is kept as it is, one that is not is left out whole (its name too), and a
// group left with nothing is left out. Nothing is ever shown by default:
//
//   - a fact with no ruling on its readers reaches no reader;
//   - an empty slot is on no cut sheet, whatever its path is marked by now: a sheet stored while the slot was empty can be
//     cut after the slot has its ruling;
//   - the liquidity tier is for code, so the limits that spell its words are left out of `read` with it;
//   - a reader that is none of the three is an error.

import { FACT_READERS, READERS, isFact } from './model.js';

/** What was read, without the limits of the liquidity tiers: beside the dollar volume they give the tier's word away. */
function readOf(read) {
  const riskFacts = read.stock.riskFacts;
  if (riskFacts === null || riskFacts.cutoffs === null) return read;
  const { liquidityTiers: _tiers, ...cutoffs } = riskFacts.cutoffs;
  return Object.freeze({ ...read, stock: Object.freeze({ ...read.stock, riskFacts: Object.freeze({ ...riskFacts, cutoffs: Object.freeze(cutoffs) }) }) });
}

/**
 * @param {object} sheet   build.js's sheet
 * @param {'research'|'archetype'|'player'} reader
 * @returns {object} the same sheet with only that reader's facts, and `reader`
 */
export function forReader(sheet, reader) {
  if (!READERS.includes(reader)) throw new TypeError(`factSheet: ${String(reader)} is not a reader`);
  const mayRead = (path) => Object.hasOwn(FACT_READERS, path) && FACT_READERS[path].includes(reader);
  const cut = (node, path) => {
    if (isFact(node)) return mayRead(path) && node.why !== 'not_built_yet' ? node : undefined;
    const kept = Object.entries(node).map(([k, v]) => [k, cut(v, `${path}.${k}`)]).filter(([, v]) => v !== undefined);
    return kept.length > 0 ? Object.freeze(Object.fromEntries(kept)) : undefined;
  };
  const { version, symbol, night, read, stock, plan } = sheet;
  return Object.freeze({ version, symbol, night, reader, read: readOf(read), stock: cut(stock, 'stock') ?? null, plan: plan === null ? null : cut(plan, 'plan') ?? null });
}
