// All task 5.1 dependencies of this hand-run experiment. The reader only
// receives field-masked snapshots. No Firebase objects escape the CLI.
import { ALL_TICKERS } from '../../../api/_utils/rankingConfig.js';
import { FIRST_SESSION, BACKFILL_FACT_NIGHTS } from '../../../api/_utils/dailyBars/constants.js';
import {
  LIST_STOCKS, LIST_VERSION, MARKET_FUNDS, SECTOR_FUNDS, sectorFundOf,
} from '../../../api/_utils/dailyBars/list.js';
import { readNightBars, readSplits, asAdapterRows } from '../../../api/_utils/dailyBars/reader.js';
import { readNightAnswers } from '../../../api/_utils/dailyBars/factsRun.js';
import { factsIdOf } from '../../../api/_utils/dailyBars/store.js';
import {
  historyOf, sessionsBack, splitAnswerAt, windowOf, swingOf, rankSwings,
} from '../../../api/_utils/dailyBars/facts.js';
import { basisOf } from '../../../api/_utils/dailyBars/splits.js';

export { historyOf, splitAnswerAt, windowOf, swingOf, rankSwings, asAdapterRows, basisOf, LIST_VERSION };
export const THROUGH = '2026-12-18';
export const sessions = sessionsBack(THROUGH, 366).reverse();
export const stocks = LIST_STOCKS;
export const game = ALL_TICKERS;
export const funds = [...SECTOR_FUNDS, ...MARKET_FUNDS];
export const symbols = [...stocks, ...funds];
export const sector = Object.fromEntries(stocks.map(s => [s, sectorFundOf(s)]));
export const storedDates = sessions.slice(-BACKFILL_FACT_NIGHTS);

// The approved backfill has exactly this shape. Never roll the cutoff forward.
export function checkScope() {
  if (sessions[0] !== FIRST_SESSION || sessions.length !== 243 || storedDates.length !== 20 ||
      stocks.length !== 2469 || game.length !== 228 || symbols.length !== 2485 ||
      new Set(symbols).size !== symbols.length || new Set(game).size !== game.length ||
      !game.every(s => stocks.includes(s)) || !stocks.every(s => funds.includes(sector[s]))) {
    throw new Error('Scope changed');
  }
}

const fields = {
  dailyBarFiles: ['session', 'list.version', 'rowsJson', 'fetchedAt'],
  dailyBarNights: ['session', 'status', 'splits', 'facts.status'],
  dailySplitFiles: ['rejected', 'splits'],
  dailyBars: ['splits'], // never pull the year's prices, differences or later adjustments
  dailyRiskFacts: ['session', 'symbol', 'list.version', 'facts.swingRank'],
  peerRankings: ['ticker', 'compositeScore', 'computedAt'],
};
const allowed = {
  dailyBarFiles: new Set(sessions),
  dailyBarNights: new Set(sessions),
  dailySplitFiles: new Set(sessions),
  dailyBars: new Set(symbols.map(s => s + '_2026')),
  dailyRiskFacts: new Set(storedDates.flatMap(d => stocks.map(s => factsIdOf(d, s)))),
  peerRankings: new Set(game),
};
export const readLimit = Object.values(allowed).reduce((n, ids) => n + ids.size, 0);

// Refs are inert keys, not DocumentReferences. The only live capability
// underneath is masked getAll. Each allowed key can be requested once.
export function restrictedReader(db) {
  const used = {};
  async function getAll(...refs) {
    if (refs.at(-1)?.fieldMask) refs.pop(); // enforce our fixed masks, never expand them
    if (!refs.length) return [];
    const name = refs[0].name;
    const paths = refs.map(r => {
      const path = name + '/' + r.id;
      if (r.name !== name || !Object.hasOwn(allowed, name) ||
          !allowed[name].has(r.id) || used[path]) throw new Error('Read outside plan');
      used[path] = true;
      return path;
    });
    const docs = await db.getAll(...paths.map(p => db.doc(p)), { fieldMask: [...fields[name]] });
    if (docs.length !== paths.length) throw new Error('Incomplete batch');
    return docs.map(doc => {
      const value = doc.exists ? doc.data() : null;
      return { exists: doc.exists, data: () => value };
    });
  }
  const collection = name => ({
    doc: id => ({ name, id, get: async () => (await getAll({ name, id }))[0] }),
  });
  return Object.freeze({ collection, getAll });
}

async function maskedRows(reader, name, ids) {
  const rows = [];
  for (let i = 0; i < ids.length; i += 200) {
    const docs = await reader.getAll(...ids.slice(i, i + 200).map(id => reader.collection(name).doc(id)));
    rows.push(...docs.map(d => d.data()));
  }
  return rows;
}

// readNightBars supplies the prices once. readSplits is the field-masked
// sibling of readBars so the yearly doc cannot supply a later price.
export async function readInputs(reader, cache) {
  const answers = await readNightAnswers(reader, sessions);
  const nights = Object.fromEntries(answers);
  for (const d of sessions) {
    const n = nights[d];
    if (n?.status !== 'complete' || n.session !== d ||
        (n.facts?.status === 'complete') !== storedDates.includes(d)) throw new Error('Night changed');
  }
  cache.save('answers', nights);
  const splits = {};
  for (let i = 0; i < symbols.length; i += 16) {
    await Promise.all(symbols.slice(i, i + 16).map(async s => {
      splits[s] = (await readSplits(reader, s, { to: THROUGH })).splits;
    }));
  }
  cache.save('splits', splits);
  for (const d of sessions) {
    const file = await readNightBars(reader, d);
    if (!file.held || file.listChanged || !funds.every(s => file.bars[s])) throw new Error('File changed');
    cache.save(d, { fetchedAt: file.fetchedAt, bars: file.bars, lacked: file.lacked });
  }
}

export async function readOverlays(reader, cache) {
  for (const d of storedDates) {
    const docs = await maskedRows(reader, 'dailyRiskFacts', stocks.map(s => factsIdOf(d, s)));
    const ranks = {};
    docs.forEach((doc, i) => {
      if (doc && (doc.symbol !== stocks[i] || doc.session !== d || doc.list?.version !== LIST_VERSION)) {
        throw new Error('Rank identity changed');
      }
      ranks[stocks[i]] = doc?.facts?.swingRank ?? { ok: false, reason: 'rank_document_missing' };
    });
    cache.save('rank-' + d, ranks);
  }
  // The source of stockRankings.fundamentalScore. A field mask keeps
  // unrelated quotes and technical readings out of the snapshot.
  const docs = await maskedRows(reader, 'peerRankings', game);
  const quality = {};
  docs.forEach((doc, i) => {
    if (doc && doc.ticker !== game[i]) throw new Error('Quality identity changed');
    const stamp = doc?.computedAt;
    quality[game[i]] = {
      score: Number.isFinite(doc?.compositeScore) ? doc.compositeScore : null,
      stamp: stamp?.toDate?.().toISOString() ?? (typeof stamp === 'string' ? stamp : null),
    };
  });
  cache.save('quality', quality);
}

export function loadInputs(cache) {
  const nights = cache.load('answers');
  const splits = cache.load('splits');
  const bars = Object.fromEntries(symbols.map(s => [s, []]));
  const lacked = {};
  const stamps = [];
  for (const d of sessions) {
    const file = cache.load(d);
    stamps.push(file.fetchedAt);
    lacked[d] = file.lacked;
    for (const [s, b] of Object.entries(file.bars)) bars[s].push({ ...b, date: d });
  }
  const bases = new Set(stamps.map(basisOf));
  if (bases.size !== 1 || !bases.has(THROUGH)) throw new Error('File basis changed');
  const history = Object.fromEntries(symbols.map(symbol => [
    symbol, historyOf({ symbol, bars: bars[symbol], splits: splits[symbol] }),
  ]));
  return { sessions, stocks, game, sector, funds, nights, history, lacked, stamps, version: LIST_VERSION };
}
