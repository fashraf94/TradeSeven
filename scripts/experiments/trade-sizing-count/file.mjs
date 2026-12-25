// scripts/experiments/trade-sizing-count/file.mjs
//
// Beta task 6.2, session 2, the offline count: THE SAVED FILE, read by the 2026 measurement's own loader and by the
// nightly prices' own two readers (source.mjs), so the histories and the split answers are the ones the scan's
// measurement read. Nothing is written here, and no other file is opened: not the measurement's cases, rows or summary.
//
// THE UNIVERSE IS THE FILE'S: its nights are the sessions, its symbols the stocks and the funds. No list is typed here.

import path from 'node:path';
import { LAST_NIGHT, plannedNightsOf, tallyOf } from './count.mjs';
import { FAMILIES, hashOf, kindOf, loadFile, offlineDb, readHistories, readNightAnswers, sectorFundOf } from './source.mjs';

const symbolOf = (id) => id.slice(0, id.lastIndexOf('_'));

/** What the saved file holds, from its lines' names alone: its nights, oldest first, and its stocks, in the file's order. */
export function scopeOf(file) {
  const { planned } = loadFile(file, { lastNight: LAST_NIGHT, wants: () => false });
  const sessions = [];
  const symbols = new Set();
  for (const key of planned) {
    const at = key.indexOf('/');
    const [collection, id] = [key.slice(0, at), key.slice(at + 1)];
    if (collection === 'dailyBarNights') sessions.push(id);
    else if (collection === 'dailyBars') symbols.add(symbolOf(id));
  }
  sessions.sort();
  const unknown = [...symbols].filter((s) => kindOf(s) === null);
  if (unknown.length > 0) throw new Error(`trade-sizing-count: ${unknown.slice(0, 5).join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not on the list of record`);
  return { sessions, stocks: [...symbols].filter((s) => kindOf(s) === 'stock'), symbols: symbols.size };
}

/** The file's name, size and SHA-256: they go on the count's tables. */
export async function sourceOf(file) {
  const { bytes, sha256 } = await hashOf(file);
  return { file: path.basename(file), bytes, sha256, lastNight: LAST_NIGHT };
}

/** Each family's planned nights: how many, the first and the last. Reads the nights' answers only, no bar. */
export async function plannedOfFile({ file, sessions }) {
  const db = offlineDb(loadFile(file, { lastNight: LAST_NIGHT, wants: (collection) => collection !== 'dailyBars' }));
  const nights = await readNightAnswers(db, sessions);
  return Object.fromEntries(FAMILIES.map((family) => {
    const planned = plannedNightsOf({ family, sessions, nights });
    return [family.family, { nights: planned.length, first: planned[0] ?? null, last: planned.at(-1) ?? null }];
  }));
}

/**
 * The tally of some of the file's stocks: their bars and their sector funds' are the only ones kept in memory.
 * @param {{ file: string, sessions: string[], stocks: string[] }} a `sessions`: every night of the file (scopeOf)
 */
export async function tallyOfShard({ file, sessions, stocks }) {
  const mine = new Set([...stocks, ...stocks.map(sectorFundOf).filter((fund) => typeof fund === 'string')]);
  const db = offlineDb(loadFile(file, { lastNight: LAST_NIGHT, wants: (collection, id) => collection !== 'dailyBars' || mine.has(symbolOf(id)) }));
  const nights = await readNightAnswers(db, sessions);
  const histories = await readHistories(db, [...mine], sessions);
  return tallyOf({ stocks, histories, nights, sessions });
}
