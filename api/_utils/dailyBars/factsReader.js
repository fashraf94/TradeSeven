// api/_utils/dailyBars/factsReader.js
//
// Beta task 5.1, session 2 — THE FACTS READER, and the adapter's rows with real split facts (the founder's go of
// 17 Dec 2026, rulings 2 and 5). Tasks 5.2, 5.4 and 5.5 read the nights' facts through these. A read changes nothing;
// a missing document is said (null), never filled.
//
//   readFacts         one symbol's stored facts for one night, frozen as computed (null when none was stored)
//   readNightFacts    the night's facts count, as the night carries it (null when none was added)
//   factsOfStore      one symbol's facts for ANY night, computed now from the kept bars, the stored splits and the
//                     nights' split answers by the same pure functions (facts.js) and the same reads (factsRun.js
//                     readHistories), with no stored document (Q-6). The list rank needs the whole list, so it says
//                     `not_ranked_yet`; a stored night has it.
//   readAdapterRows   the rows the existing adapter takes, with an adjusted close DERIVED from the stored splits
//                     (reader.js asAdapterRows { splitAnswers }): the adapter's own split check then trips at a stored
//                     split whose ratio steps the derived ratio by more than its own 10% (a 21-for-20 or 11-for-10
//                     split does not: the check passes it, by its own threshold), passes where the answer is "none",
//                     and says not_available where the answer is unknown or a split is indicated with no ratio. The
//                     derivation is said beside the rows (`adjustedCloseFrom: 'stored_splits'`, and each session's
//                     answer, so a caller sees every stored split in range whatever the check said), for the caller's
//                     sourceMeta.

import { FIRST_SESSION } from './constants.js';
import { readBars, asAdapterRows } from './reader.js';
import { readFactsDoc } from './store.js';
import { historyOf, splitAnswerAt, sessionsBack, symbolFactsOf } from './facts.js';
import { readNightAnswers, readHistories, LONGEST_WINDOW } from './factsRun.js';
import { sectorFundOf } from './list.js';

/** One symbol's stored facts for a night, or null. */
export async function readFacts(db, session, symbol) {
  return readFactsDoc(db, session, symbol);
}

/** The night's facts count, or null when none was added (the night absent, not complete, or its facts not computed). */
export async function readNightFacts(db, session) {
  const night = (await readNightAnswers(db, [session])).get(session);
  return night?.facts ?? null;
}

/** One symbol's facts for `session`, computed now from the store (see the header). */
export async function factsOfStore(db, symbol, session) {
  const sessions = sessionsBack(session, LONGEST_WINDOW);
  const nights = await readNightAnswers(db, sessions);
  const fund = sectorFundOf(symbol);
  const histories = await readHistories(db, fund ? [symbol, fund] : [symbol], sessions);
  return symbolFactsOf({ symbol, session, history: histories.get(symbol), nights, fundHistory: fund ? histories.get(fund) : null });
}

/**
 * The adapter's rows for a symbol from `from` to `to`, newest first, with the split-derived adjusted close, each
 * session's split answer, and the derivation's name.
 */
export async function readAdapterRows(db, symbol, { from = FIRST_SESSION, to = null } = {}) {
  const kept = await readBars(db, symbol, { from, to, newestFirst: true });
  const dates = kept.bars.map((b) => b.date);
  const nights = await readNightAnswers(db, dates);
  const h = historyOf({ symbol, bars: kept.bars, splits: kept.splits });
  const answers = new Map(dates.map((d) => [d, splitAnswerAt(h, d, nights)]));
  const { rows, dropped, adjustedCloseFrom } = asAdapterRows(kept.bars, { splitAnswers: answers });
  return { symbol, from, to, rows, dropped, adjustedCloseFrom, answers: Object.fromEntries(answers), splits: kept.splits };
}
