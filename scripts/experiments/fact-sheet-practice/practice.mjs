// scripts/experiments/fact-sheet-practice/practice.mjs
//
// Beta task 5.3, THE PRACTICE RUN, OFFLINE. It builds the stock part of the fact sheet for every listed stock and fund for
// the last night of the saved prices, through the folder's own reader, over the read-only file task 5.2's measurement
// saved on the founder's PC. It opens that one file and nothing else: no database, no network, no vendor. It writes only
// where `--out` says, which must not be the saved file's folder.
//
//   node scripts/experiments/fact-sheet-practice/practice.mjs --file <snapshot.ndjson> --out <folder>
//
// What it checks, and prints:
//   1  prices only: how many sheets, the time and size of one, and for each fact how many are known and, by reason, not
//   2  the same sheets from the same documents in another order (every map's keys, and the stocks, reversed)
//   3  the fence: an earlier night's sheets from the whole file, and from the file with everything after that night cut out;
//      and the last night's sheets with a later bar and a later split planted on every symbol. As controls: how many price
//      documents the cut and the plant changed, and the same bar and split planted ON the night, which must change every sheet
//   4  a second pass, kept apart: the file holds no risk facts, so task 5.1's own pure run computes the night's, standing
//      in for the stored ones, to show the copying. Its counts are never mixed with the first pass's
//   5  the hand check: five stocks by a fixed rule, with the bars used and each move
// It ends with exit code 1 when 2 or 3 does not hold.

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { factsOf } from '../../../api/_utils/factSheet/model.js';
import { readFactSheet, readNightShared } from '../../../api/_utils/factSheet/reader.js';
import { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';
import { FUNDS, MEASUREMENT_LAST_NIGHT, SESSIONS, STOCKS, computeNightFacts, readNightAnswers } from '../setup-scan-2026/source.mjs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); if (i === -1 || !process.argv[i + 1]) throw new Error(`fact-sheet-practice: --${name} is needed`); return resolve(process.argv[i + 1]); };
const file = arg('file');
const out = arg('out');
if (out === dirname(file) || out.startsWith(join(dirname(file), '/'))) throw new Error('fact-sheet-practice: nothing is written beside the saved file');
mkdirSync(out, { recursive: true });

const NIGHT = MEASUREMENT_LAST_NIGHT;
const EARLIER = '2026-10-27'; // two listed dates end after it (ENHA) or on it (MSGK)
const HAND_CHECK_AFTER = 'M'; // the five stocks whose symbols sort first after this letter

const loaded = loadFile(file, { lastNight: NIGHT });

/** The saved file as a database, with the night's risk facts, when there are any, beside it. */
function dbOf(docs, riskFacts = new Map()) {
  const base = offlineDb({ ...loaded, docs });
  return {
    ...base,
    collection: (c) => ({ doc: (id) => (c === 'dailyRiskFacts' ? { get: async () => ({ exists: riskFacts.has(id), data: () => riskFacts.get(id) }) } : base.collection(c).doc(id)) }),
  };
}

async function sheetsOf(db, night, symbols) {
  const t0 = performance.now();
  const shared = await readNightShared(db, night);
  if (!shared.ok) throw new Error(`fact-sheet-practice: ${night}: ${shared.code}`);
  const t1 = performance.now();
  const texts = new Map();
  const sheets = new Map();
  for (const symbol of symbols) {
    const made = await readFactSheet(db, { symbol, night, shared });
    if (!made.ok) throw new Error(`fact-sheet-practice: ${symbol} on ${night}: ${made.code}`);
    sheets.set(symbol, made.sheet);
    texts.set(symbol, JSON.stringify(made.sheet));
  }
  const t2 = performance.now();
  const digest = createHash('sha256').update([...symbols].sort().map((s) => texts.get(s)).join('\n')).digest('hex');
  return { sheets, texts, digest, sharedMs: t1 - t0, eachMs: (t2 - t1) / symbols.length };
}

/** For each fact: how many are known, and how many are not, by reason. */
function tallyOf(sheets) {
  const tally = {};
  for (const sheet of sheets) for (const [path, fact] of factsOf(sheet)) {
    const t = tally[path] ??= { known: 0, notKnown: {} };
    if (fact.value !== null) t.known += 1;
    else t.notKnown[fact.why] = (t.notKnown[fact.why] ?? 0) + 1;
  }
  return tally;
}
const printTally = (tally) => Object.entries(tally).map(([p, t]) => `  ${p.padEnd(36)} known ${String(t.known).padStart(5)}  ${Object.entries(t.notKnown).sort().map(([k, n]) => `${k} ${n}`).join(', ')}`).join('\n');

const reversed = (v) => (Array.isArray(v) || v === null || typeof v !== 'object' ? v : Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reversed(x)])));
const through = (map, night) => Object.fromEntries(Object.entries(map ?? {}).filter(([d]) => d <= night));
/** The file as it would be had nothing after `night` ever been kept. */
const cutAfter = (docs, night) => new Map([...docs].map(([key, data]) => {
  if (data === null) return [key, null];
  if (key.startsWith('dailyBars/')) return [key, { ...data, bars: through(data.bars, night), splits: through(data.splits, night) }];
  return [key, key.slice(key.indexOf('/') + 1, key.indexOf('/') + 11) > night ? null : data];
}));

const all = [...STOCKS, ...FUNDS];
const say = (...l) => console.log(...l);
const result = { night: NIGHT, stocks: STOCKS.length, funds: FUNDS.length };

// 1
const first = await sheetsOf(dbOf(loaded.docs), NIGHT, all);
const sizes = [...first.texts.values()].map((t) => Buffer.byteLength(t)).sort((a, b) => a - b);
result.pricesOnly = { sheets: first.sheets.size, digest: first.digest, sharedMs: first.sharedMs, msPerSheet: first.eachMs, bytes: { least: sizes[0], median: sizes[sizes.length >> 1], most: sizes.at(-1) } };
result.pricesOnly.stocks = tallyOf(STOCKS.map((s) => first.sheets.get(s)));
result.pricesOnly.funds = tallyOf(FUNDS.map((s) => first.sheets.get(s)));
say(`1. ${NIGHT}, prices only: ${first.sheets.size} sheets (${STOCKS.length} stocks, ${FUNDS.length} funds); shared read ${first.sharedMs.toFixed(0)} ms once, ${first.eachMs.toFixed(2)} ms a sheet; bytes least ${sizes[0]}, median ${sizes[sizes.length >> 1]}, most ${sizes.at(-1)}`);
say(`   sha-256 of them all: ${first.digest}`);
say('   the stocks:'); say(printTally(result.pricesOnly.stocks));
say('   the funds:'); say(printTally(result.pricesOnly.funds));

// 2
const flipped = await sheetsOf(dbOf(new Map([...loaded.docs].reverse().map(([k, v]) => [k, reversed(v)]))), NIGHT, [...all].reverse());
result.otherOrder = { digest: flipped.digest, same: flipped.digest === first.digest };
say(`2. every map and the stocks in the opposite order: ${flipped.digest === first.digest ? 'the same bytes' : 'DIFFERENT'}`);

// 3
const whole = await sheetsOf(dbOf(loaded.docs), EARLIER, all);
const cut = await sheetsOf(dbOf(cutAfter(loaded.docs, EARLIER)), EARLIER, all);
const plantedOn = (d) => new Map([...loaded.docs].map(([key, data]) => (data !== null && key.startsWith('dailyBars/')
  ? [key, { ...data, bars: { ...data.bars, [d]: { open: 1, high: 9_999, low: 0.01, close: 9_999, volume: 1 } }, splits: { ...data.splits, [d]: { date: d, ratio: 10, split: '10/1' } } }]
  : [key, data])));
const pricesChanged = (docs) => [...docs].filter(([key, data]) => key.startsWith('dailyBars/') && Object.keys(data?.bars ?? {}).length !== Object.keys(loaded.docs.get(key)?.bars ?? {}).length).length;
const planted = plantedOn('2026-12-21');
const later = await sheetsOf(dbOf(planted), NIGHT, all);
const onTheNight = await sheetsOf(dbOf(plantedOn(NIGHT)), NIGHT, all);
const control = { pricesCut: pricesChanged(cutAfter(loaded.docs, EARLIER)), pricesPlanted: pricesChanged(planted), sheetsChangedByAPlantOnTheNight: all.filter((s) => onTheNight.texts.get(s) !== first.texts.get(s)).length };
result.fence = { earlierNight: EARLIER, wholeFile: whole.digest, cutFile: cut.digest, sameEarlier: whole.digest === cut.digest, laterPlanted: later.digest, sameLater: later.digest === first.digest, control };
say(`3. ${EARLIER} from the whole file and from the file cut after it: ${whole.digest === cut.digest ? 'the same bytes' : 'DIFFERENT'} (${whole.sheets.size} sheets); ${NIGHT} with a later bar and split planted on every symbol: ${later.digest === first.digest ? 'the same bytes' : 'DIFFERENT'}`);
say(`   controls: the cut took prices out of ${control.pricesCut} documents, the plant put one into ${control.pricesPlanted}, and the same plant on the night itself changed ${control.sheetsChangedByAPlantOnTheNight} of ${all.length} sheets`);
if (!result.otherOrder.same || !result.fence.sameEarlier || !result.fence.sameLater || control.pricesCut === 0 || control.pricesPlanted === 0 || control.sheetsChangedByAPlantOnTheNight !== all.length) process.exitCode = 1;

// 4
const nights = await readNightAnswers(offlineDb(loaded), [...SESSIONS].reverse());
const run = await computeNightFacts(offlineDb(loaded), NIGHT, { nights });
if (!run.done) throw new Error('fact-sheet-practice: the night\'s risk facts were not all computed');
const riskFacts = new Map(run.results.map((r) => [`${NIGHT}_${r.symbol}`, { schemaVersion: 1, session: NIGHT, symbol: r.symbol, kind: r.kind, reconstruction: true, facts: r.facts }]));
const second = await sheetsOf(dbOf(loaded.docs, riskFacts), NIGHT, all);
const sizes2 = [...second.texts.values()].map((t) => Buffer.byteLength(t)).sort((a, b) => a - b);
const pick = (tally) => Object.fromEntries(Object.entries(tally).filter(([p]) => p.startsWith('stock.risk.')));
result.withRiskFactsStandIn = { bytes: { least: sizes2[0], median: sizes2[sizes2.length >> 1], most: sizes2.at(-1) }, count: run.count ?? null, stocks: pick(tallyOf(STOCKS.map((s) => second.sheets.get(s)))), funds: pick(tallyOf(FUNDS.map((s) => second.sheets.get(s)))) };
const unlike = all.filter((s) => { const [a, b] = [first.sheets.get(s), second.sheets.get(s)].map((x) => JSON.stringify({ ...x, read: null, stock: { ...x.stock, risk: null } })); return a !== b; });
result.withRiskFactsStandIn.otherFactsChanged = unlike.length;
const riskKnown = Object.keys(second.sheets.get(STOCKS[0]).stock.risk);
const complete = STOCKS.filter((s) => riskKnown.every((n) => second.sheets.get(s).stock.risk[n].value !== null)).length;
result.withRiskFactsStandIn.stocksWithEveryRiskFact = complete;
say(`4. a second pass, with the night's risk facts computed by task 5.1's own run in place of the stored ones: bytes least ${sizes2[0]}, median ${sizes2[sizes2.length >> 1]}, most ${sizes2.at(-1)}; ${complete} stocks have every risk fact; other facts changed on ${unlike.length} sheets`);
say(`   task 5.1's own count of the night: ${JSON.stringify(run.count ?? null)}`);
say(printTally(result.withRiskFactsStandIn.stocks)); say('   the funds:'); say(printTally(result.withRiskFactsStandIn.funds));

// 5
const five = STOCKS.filter((s) => s > HAND_CHECK_AFTER && s[0] === HAND_CHECK_AFTER).slice(0, 5);
const back = (n) => SESSIONS[SESSIONS.length - 1 - n];
const barOf = (symbol, d) => loaded.docs.get(`dailyBars/${symbol}_2026`)?.bars?.[d] ?? null;
const lines = [];
for (const symbol of five) {
  const { stock } = first.sheets.get(symbol);
  const fund = stock.who.sectorFund.value;
  lines.push(`${symbol} (${stock.who.name.value}), sector fund ${fund}`);
  for (const s of [symbol, fund, 'SPY']) {
    lines.push(`  ${s.padEnd(5)} close ${[20, 5, 1, 0].map((n) => `${back(n)} ${barOf(s, back(n))?.close}`).join(' · ')} · open ${back(0)} ${barOf(s, back(0))?.open}`);
  }
  for (const [name, m] of Object.entries(stock.moves)) lines.push(`  ${name.padEnd(15)} ${['stock', 'sectorFund', 'spy'].map((w) => `${w} ${m[w].value ?? `not known (${m[w].why})`}`).join(' · ')}`);
  lines.push(`  range           highest close ${stock.range.highestClose.value ?? stock.range.highestClose.why} ${stock.range.highestClose.on ?? ''} · lowest close ${stock.range.lowestClose.value ?? stock.range.lowestClose.why} ${stock.range.lowestClose.on ?? ''} · history from ${stock.range.historyStart.value}`);
}
say(`5. the five stocks whose symbols sort first after "${HAND_CHECK_AFTER}":`); say(lines.join('\n'));

writeFileSync(join(out, 'result.json'), JSON.stringify(result, null, 2));
writeFileSync(join(out, 'handcheck.txt'), lines.join('\n'));
for (const s of [five[0], 'AAPL', 'HON', 'SPY']) {
  writeFileSync(join(out, `${s}.prices.json`), JSON.stringify(first.sheets.get(s), null, 2));
  writeFileSync(join(out, `${s}.standin.json`), JSON.stringify(second.sheets.get(s), null, 2));
}
