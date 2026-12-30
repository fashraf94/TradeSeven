// scripts/connections/run.mjs
//
// Connections, first build: THE RUN (the plan thread's page of 30 Dec 2026, section 4). One lookup at a time, in two parts.
//
//   A. THE CONNECTIONS, one lookup for each pair of places: one search (eight results with short extracts); code drops
//      what may not be shown (checks.mjs usableResultsOf); one model turn says whether one of the results shows the
//      connection, in a fixed form; code checks the answer (checks.mjs checkConnection). A row that fails one check is
//      out. Nothing is repaired and the model is not asked again.
//   B. THE COMPANIES, one model turn for each place: one read a company from the price vendor (its own description and
//      its market value); the turn says of each company whether the description puts it in the place, and its line; code
//      checks each answer and orders the companies that are left by market value (checks.mjs orderByValue).
//
//   node scripts/connections/run.mjs     with its settings in the environment:
//     CN_OUT              the run's folder's name, under the runs' folder (it must not exist: a run never writes over another)
//     CN_MODE             dry (the default: made-up answers, no request sent, no key read) or real
//     CN_FOUNDER_SAID_GO  yes, set ONLY after the founder's own typed "go" in the chat. A real run without it is refused
//                         before a key is read
//     CN_CAP_USD          a lower cap than the build's own; never a higher one
//     CN_PARTS            pairs, places or both. With none said: a run that names only pairs runs no place, a run that
//                         names only places runs no pair, and any other run runs both
//     CN_PAIRS, CN_PLACES ids, with commas: only these (a run for the gaps). Places named for a run of pairs alone, or
//                         pairs named for a run of places alone, are refused: they would be passed over
//     CN_WORDING          1 (the default) or 2: the search's other words
//     CN_EXTRA            a JSON file of companies the list does not hold, by place: { "place-id": [{ "symbol", "name" }] }
//                         Each place it names must be one this run reads, or the run is refused before it starts
//
// A WHOLE RUN (no pair named, and pairs among its parts) starts with ten pairs from different places. If fewer than
// FIRST_PASS_MIN of them give a row that passes code's checks, it ends by itself: no other pair and no place is run.
//
// WHAT IT TOUCHES. Three hosts in a real run (the model's, the search's, the price vendor's), none in a dry run; the
// run's folder, OUTSIDE the repository. No database, no Firebase, not the live site.
//
// THE VENDOR'S TEXT AND THE MARKET VALUES STAY IN THE RUN'S FOLDER, in places/<id>.json alone. No line this prints holds
// one, and no page it writes besides those files: the other pages hold counts, tickers and the order only.
//
// ONE CAP OVER EVERY REAL RUN, and one run at a time, a dry run too (the runs' folder is held while a run is under way):
// money.mjs and runtime.mjs say how. Every page of the run is written with the keys' values and the price vendor's
// address taken out of each text in it, value by value, so a page stays a page that can be read back.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkCompany, checkConnection, isDay, orderByValue, usableResultsOf } from './checks.mjs';
import { madeUpModel, madeUpSearch, madeUpVendor } from './fakes.mjs';
import { BIG_MAX, FIRST_LOOKUPS, SMALLER_MAX, companiesOf, pairsOf, readList, runOrderOf } from './list.mjs';
import { ALLOWED_HOSTS, CAP_USD, VENDOR_HOST, installFetchGuard, makeLedger, makeSeam } from './money.mjs';
import {
  COMPANIES_MAX_TOKENS, COMPANIES_SCHEMA, COMPANIES_SYSTEM, CONNECTION_MAX_TOKENS, CONNECTION_SCHEMA, CONNECTION_SYSTEM, WORDINGS, companiesUserOf,
  connectionUserOf, questionOf, searchBodyOf, shownDescriptionOf,
} from './prompts.mjs';
import { KEY_NAMES, LEDGER_FILE, OUT_PARENT, earlierSpendOf, envFileOf, outDirOf, prepareEnv, scrubConsole, scrubDeep, scrubKeys, takeRunLock, underTheRunsFolder } from './runtime.mjs';

/** Of a whole run's first lookups, this many must give a row that passes code's checks, or the run ends by itself. */
export const FIRST_PASS_MIN = 5;
export const PARTS = Object.freeze(['pairs', 'places', 'both']);
export const SEARCH_TIMEOUT_MS = 20_000;
export const MODEL_TIMEOUT_MS = 90_000;
export const VENDOR_TIMEOUT_MS = 20_000;

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const usd = (micros) => `$${(micros / 1e6).toFixed(4)}`;
const tally = (items) => { const out = {}; for (const item of items) out[item] = (out[item] ?? 0) + 1; return out; };

/** The cap in force: the build's own, or a lower one. A higher one is refused. */
export function capOf(asked) {
  if (asked === undefined || asked === null || asked === '') return CAP_USD;
  const n = Number(asked);
  if (!Number.isFinite(n) || n <= 0) throw new Error('connections run: CN_CAP_USD must be a dollar figure above 0');
  if (n > CAP_USD) throw new Error(`connections run: the cap may be lowered, never raised above $${CAP_USD}`);
  return n;
}

/** The cap's line, printed before anything else. */
export const capLineOf = (capUsd, mode) => `connections run: THE CAP is $${capUsd.toFixed(2)}, over every real run of this build together. ${mode === 'real' ? 'A real run: before every send, the real spend so far plus the largest charge the next call can make is checked against it.' : 'A dry run: no request leaves this machine, no key is read and no money is spent.'}`;

const idsOf = (text, what) => {
  if (text === undefined || text === null || text === '') return null;
  const ids = String(text).split(',').map((s) => s.trim()).filter(Boolean);
  if (ids.length === 0 || new Set(ids).size !== ids.length) throw new Error(`connections run: ${what} names at least one id, each once`);
  return ids;
};

/**
 * What a run was asked for, from its settings. A real run that does not carry the founder's go is refused HERE: before
 * the env file is read and before anything is written. Only the exact word counts.
 */
export function askedOf(env) {
  const mode = env.CN_MODE ?? 'dry';
  if (mode !== 'dry' && mode !== 'real') throw new Error('connections run: CN_MODE must be dry or real');
  const capUsd = capOf(env.CN_CAP_USD);
  const founderSaidGo = env.CN_FOUNDER_SAID_GO === 'yes';
  if (mode === 'real' && !founderSaidGo) throw new Error('connections run: a real run needs the founder\'s own typed "go" (set CN_FOUNDER_SAID_GO=yes only after it)');
  const pairIds = idsOf(env.CN_PAIRS, 'CN_PAIRS');
  const placeIds = idsOf(env.CN_PLACES, 'CN_PLACES');
  const parts = env.CN_PARTS ?? partsFor(pairIds, placeIds);
  if (!PARTS.includes(parts)) throw new Error('connections run: CN_PARTS must be pairs, places or both');
  const clash = partsClashOf(parts, pairIds, placeIds);
  if (clash) throw new Error(`connections run: ${clash}`);
  const wording = Number(env.CN_WORDING ?? 1);
  if (!WORDINGS.includes(wording)) throw new Error('connections run: CN_WORDING must be 1 or 2');
  return { mode, capUsd, name: env.CN_OUT, founderSaidGo: mode === 'real' && founderSaidGo, parts, wording, pairIds, placeIds, extraFile: env.CN_EXTRA || null };
}

/**
 * The parts a run runs when it is not told: a run that names only pairs runs no place, and one that names only places
 * runs no pair, so a run for the gaps asks for nothing it did not name. With neither named, or both, it runs both.
 */
export const partsFor = (pairIds, placeIds) => (pairIds !== null && placeIds === null ? 'pairs' : placeIds !== null && pairIds === null ? 'places' : 'both');

/**
 * Settings that say two things: places named for a run of pairs alone, or pairs named for a run of places alone. Such a
 * run would pass the named ones over without a word (and, with no pair named, look up every pair), so it is refused
 * before anything is made.
 * @returns {string|null} what is wrong, or null
 */
export function partsClashOf(parts, pairIds, placeIds) {
  if (parts === 'pairs' && placeIds !== null) return 'places are named, and the parts are pairs alone: no place would be read. Say both parts, or name no place';
  if (parts === 'places' && pairIds !== null) return 'pairs are named, and the parts are places alone: no pair would be looked up. Say both parts, or name no pair';
  return null;
}

/** The run's day, in US Central time: the day the file is read on, and the day the 36 months are counted back from. */
export const centralDayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

/** The companies a run adds to places, read and held to their shape: a place of the list, a ticker on our lists, a short name. */
export function extraOf(value, { places, onLists }) {
  if (value === null || value === undefined) return {};
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('connections run: the extra companies must be given by place');
  const out = {};
  for (const [placeId, companies] of Object.entries(value)) {
    const place = places.find((p) => p.id === placeId);
    if (!place || !Array.isArray(companies)) throw new Error(`connections run: extra companies for ${placeId}, which is no place of the list`);
    out[placeId] = companies.map((c) => {
      if (typeof c?.symbol !== 'string' || typeof c?.name !== 'string' || !c.name.trim() || !onLists(c.symbol)) throw new Error(`connections run: the extra company ${String(c?.symbol)} of ${placeId} is not on our lists, or has no name`);
      if ([...place.smaller, ...place.big].includes(c.symbol)) throw new Error(`connections run: ${c.symbol} is in ${placeId} already`);
      if (companies.filter((other) => other?.symbol === c.symbol).length > 1) throw new Error(`connections run: the extra company ${c.symbol} is named twice for ${placeId}`);
      return { symbol: c.symbol, name: c.name.trim(), side: 'smaller', extra: true };
    });
  }
  return out;
}

/** A vendor's answer read: the company's own description, and its market value. Either is null when the answer has none. */
export function vendorFactsOf(answer) {
  const text = answer?.General?.Description;
  const description = typeof text === 'string' && text.trim() && !/^(?:n\/?a|null|none)$/i.test(text.trim()) ? text.trim() : null;
  const n = Number(answer?.Highlights?.MarketCapitalization);
  return { description, value: answer?.Highlights?.MarketCapitalization !== null && Number.isFinite(n) && n > 0 ? n : null };
}

/** An error as it may be thrown on: its words and its trace with any key's value taken out. */
function scrubbedErrorOf(err) {
  const out = new Error(scrubKeys(String(err?.message ?? err)));
  if (typeof err?.name === 'string') out.name = err.name;
  if (typeof err?.stack === 'string') out.stack = scrubKeys(err.stack);
  return out;
}

/**
 * @param {object} deps
 *   runTurn      the app's own model turn (modelTurn.js)
 *   prices       the app's own price table (modelTurn.js MODEL_PRICES)
 *   queryExa     the app's own search client (exaClient.js); a real run's only
 *   modelCreate  (body, options) => the model's answer: the SDK client's own `messages.create`; a real run's only
 *   vendorRead   (symbol) => the price vendor's answer; a real run's only
 *   list         the list (list.mjs readList); the file's own by default
 *   now          () => epoch ms
 * @param {object} opts
 *   mode 'dry' | 'real'; capUsd; parent (the runs' folder, outside the repository) and name (the run's folder in it; it
 *   must not exist); founderSaidGo (a real run needs it true: askedOf sets it); parts; pairIds and placeIds (only
 *   these); wording; extra (extraOf's); log; dryModel, drySearch and dryVendor (a dry run's own, for the tests' rows)
 */
export async function runConnections(deps, opts) {
  const { runTurn, prices, queryExa = null, modelCreate = null, vendorRead = null, list = readList(), now = Date.now } = deps;
  const { mode, capUsd = CAP_USD, parent = OUT_PARENT, name, founderSaidGo = false, pairIds = null, placeIds = null, parts = partsFor(pairIds, placeIds), wording = 1, extra = {}, log = console.log, dryModel = null, drySearch = null, dryVendor = null } = opts;
  // the run's own checks, whoever calls it: the mode, the go, the cap, the folder
  if (mode !== 'dry' && mode !== 'real') throw new Error('connections run: the mode must be dry or real');
  const dry = mode === 'dry';
  if (!dry && founderSaidGo !== true) throw new Error('connections run: a real run needs the founder\'s own typed "go"');
  capOf(capUsd);
  if (!PARTS.includes(parts)) throw new Error('connections run: the parts must be pairs, places or both');
  const clash = partsClashOf(parts, pairIds, placeIds);
  if (clash) throw new Error(`connections run: ${clash}`);
  if (!WORDINGS.includes(wording)) throw new Error('connections run: the wording must be 1 or 2');
  const dir = outDirOf({ name, parent, repoRoot: REPO_ROOT });
  if (!dry && !underTheRunsFolder(dir)) throw new Error('connections run: a real run\'s folder is made under the one runs\' folder, so the cap counts every real run');
  if (!dry && (typeof queryExa !== 'function' || typeof modelCreate !== 'function' || typeof vendorRead !== 'function')) throw new Error('connections run: a real run needs the search, the model and the price vendor');

  const { places, names } = list;
  const placeOf = (id) => places.find((p) => p.id === id);
  const allPairs = pairsOf(places);
  // a whole run looks up every pair, in the run's own order: only such a run has first lookups
  const whole = pairIds === null && parts !== 'places';
  const pairs = parts === 'places' ? [] : whole ? runOrderOf(allPairs) : pairIds.map((id) => allPairs.find((p) => p.id === id) ?? (() => { throw new Error(`connections run: no pair ${id}`); })());
  const placesAsked = parts === 'pairs' ? [] : placeIds === null ? [...places] : placeIds.map((id) => placeOf(id) ?? (() => { throw new Error(`connections run: no place ${id}`); })());
  if (pairs.length === 0 && placesAsked.length === 0) throw new Error('connections run: nothing to run');
  // an added company is read with its place: a run that does not read the place would pass it over without a word
  const extraUnread = Object.entries(extra).filter(([id, added]) => Array.isArray(added) && added.length > 0 && !placesAsked.some((p) => p.id === id)).map(([id]) => id);
  if (extraUnread.length > 0) throw new Error(`connections run: extra companies are named for ${extraUnread.join(', ')}, and this run does not read ${extraUnread.length === 1 ? 'that place' : 'those places'}: name ${extraUnread.length === 1 ? 'it' : 'them'} in CN_PLACES too, or leave the companies out`);
  if (existsSync(dir)) throw new Error('connections run: the run\'s folder exists already; a run never writes over another');

  // one run at a time in a runs' folder, dry or real: the lock is taken before the earlier runs' spend is read, and held
  // until this run ends. A dry run spends nothing, and it takes the lock all the same, so that a test can hold a run to it
  const release = takeRunLock(path.dirname(dir), name);
  // and for as long as the run is under way, every line the process prints has any key's value taken out first
  const unscrub = scrubConsole();
  try {
    const earlier = earlierSpendOf(path.dirname(dir));
    if (earlier.unreadable.length > 0) throw new Error(`connections run: a folder beside the run's holds no ledger that can be read (${earlier.unreadable.join(', ')}), so what was spent before is not known; nothing was sent. Do not delete or move it to get past this: what it spent would then count as nothing`);

    // THE RUN'S FOLDER IS MADE HERE, BY THIS RUN ALONE: making it fails if it is there
    mkdirSync(path.dirname(dir), { recursive: true });
    try {
      mkdirSync(dir);
    } catch (err) {
      if (err?.code === 'EEXIST') throw new Error('connections run: the run\'s folder exists already; a run never writes over another');
      throw err;
    }
    mkdirSync(path.join(dir, 'pairs'));
    mkdirSync(path.join(dir, 'places'));
    // every file of the run is written here, and nowhere else, with any key's value taken out first
    const put = (file, text) => writeFileSync(path.join(dir, file), scrubKeys(text));
    // a page of data: each text in it has the keys' values taken out before the page is written out, so what is taken out
    // can never break the page's own form (a quote mark's escape cut in half)
    const putData = (file, value) => writeFileSync(path.join(dir, file), json(scrubDeep(value)));
    const say = (line) => log(scrubKeys(line));

    const save = (state) => putData(LEDGER_FILE, { mode, name, ...state, spentUsd: state.spentMicros / 1e6 });
    const ledger = makeLedger(capUsd, save, { spentBeforeMicros: earlier.spentMicros });
    save(ledger.state); // the ledger is in the run's folder from the first moment
    const today = centralDayOf(now());
    if (!isDay(today)) throw new Error('connections run: the run\'s day cannot be read');
    const seam = makeSeam({
      ledger,
      prices,
      model: dry ? (dryModel ?? madeUpModel({ places })) : 'real',
      search: dry ? (drySearch ?? madeUpSearch({ today })) : 'real',
      vendor: dry ? (dryVendor ?? madeUpVendor()) : 'real',
    });
    const realBefore = earlier.runs.filter((r) => r.mode === 'real');
    say(`connections run: real runs before this one: ${realBefore.length}, which spent ${usd(earlier.spentMicros)} of the cap; left for this run: ${usd(Math.max(0, Math.round(capUsd * 1e6) - earlier.spentMicros))}`);

    const guard = installFetchGuard(seam, dry ? [] : ALLOWED_HOSTS);
    const startedAt = new Date(now()).toISOString();
    const create = (body, options) => seam.sendModel(body, options, modelCreate);
    const turnOf = (p) => runTurn({ kind: 'step', ...p, create, signal: AbortSignal.timeout(MODEL_TIMEOUT_MS) });
    const pairRecords = [];
    const placeRecords = [];
    let ended = 'to_the_end';
    let crashed = null;

    // ── part A: one lookup for each pair ────────────────────────────────────────────────────────────────────────────
    async function lookUp(pair) {
      const first = placeOf(pair.first);
      const second = placeOf(pair.second);
      const query = questionOf(first, second, names, wording);
      const record = { id: pair.id, first: pair.first, second: pair.second, rows: pair.rows, wording, query, at: new Date(now()).toISOString(), outcome: null, results: [], dropped: [], answer: null, fails: [], maps: [], row: null, turn: null };
      let out;
      try {
        out = await seam.sendSearch(searchBodyOf(query, { today }), { timeoutMs: SEARCH_TIMEOUT_MS }, queryExa);
      } catch (err) {
        return { ...record, outcome: err?.notSent ? 'not_sent' : 'search_failed', why: String(err?.message ?? err) };
      }
      const returned = Array.isArray(out?.results) ? out.results.length : 0;
      const { kept, dropped } = usableResultsOf(out?.results, { today });
      Object.assign(record, { returned, results: kept, dropped });
      if (kept.length === 0) return { ...record, outcome: 'no_usable_result' };
      const callsBefore = ledger.state.calls;
      const turn = await turnOf({ system: CONNECTION_SYSTEM, user: connectionUserOf(first, second, kept), schema: CONNECTION_SCHEMA, maxOutputTokens: CONNECTION_MAX_TOKENS });
      record.turn = { ok: turn.ok, reason: turn.reason ?? null, attempts: turn.attempts, usage: turn.usage, costUsd: turn.costUsd, stopReason: turn.stopReason };
      // "not sent" only when no attempt of this turn left: a first attempt that was sent and failed is a failed call
      if (!turn.ok) return { ...record, outcome: seam.halt && /_499$/.test(String(turn.reason)) && ledger.state.calls === callsBefore ? 'not_sent' : 'model_failed' };
      const verdict = checkConnection({ answer: turn.output, results: kept, pair, names });
      return { ...record, answer: turn.output, outcome: verdict.outcome, fails: verdict.fails ?? [], maps: verdict.maps ?? [], row: verdict.row ?? null };
    }

    // ── part B: one turn for each place ─────────────────────────────────────────────────────────────────────────────
    async function readPlace(place) {
      const companies = [...companiesOf(place, names), ...(extra[place.id] ?? [])];
      const read = [];
      for (const c of companies) {
        try {
          const facts = vendorFactsOf(await seam.readVendor(c.symbol, vendorRead));
          const state = facts.description === null ? 'no_description' : facts.value === null ? 'no_market_value' : 'ok';
          read.push({ ...c, read: state, shown: facts.description === null ? null : shownDescriptionOf(facts.description), value: facts.value });
        } catch (err) {
          read.push({ ...c, read: err?.notSent ? 'not_sent' : 'read_failed', shown: null, value: null });
        }
      }
      const asked = read.filter((c) => c.read === 'ok');
      let turn = null;
      const answers = new Map();
      const callsBefore = ledger.state.calls;
      if (asked.length > 0) {
        turn = await turnOf({ system: COMPANIES_SYSTEM, user: companiesUserOf(place, asked), schema: COMPANIES_SCHEMA, maxOutputTokens: COMPANIES_MAX_TOKENS });
        for (const a of turn.ok && Array.isArray(turn.output?.companies) ? turn.output.companies : []) {
          if (typeof a?.symbol === 'string') answers.set(a.symbol, [...(answers.get(a.symbol) ?? []), a]);
        }
      }
      const checked = read.map((c) => {
        if (c.read !== 'ok') return { ...c, outcome: 'left_out', why: c.read, answer: null, fails: [], does: null };
        if (!turn?.ok) return { ...c, outcome: 'left_out', why: seam.halt && /_499$/.test(String(turn?.reason)) && ledger.state.calls === callsBefore ? 'not_sent' : 'model_failed', answer: null, fails: [], does: null };
        const given = answers.get(c.symbol) ?? [];
        if (given.length !== 1) return { ...c, outcome: 'left_out', why: given.length === 0 ? 'not_answered' : 'answered_twice', answer: null, fails: [], does: null };
        const verdict = checkCompany({ answer: given[0], description: c.shown });
        if (verdict.outcome === 'belongs') return { ...c, outcome: 'belongs', why: null, answer: given[0], fails: [], does: verdict.does };
        return { ...c, outcome: 'left_out', why: verdict.outcome, answer: given[0], fails: verdict.fails ?? [], does: null };
      });
      const order = orderByValue(checked.filter((c) => c.outcome === 'belongs').map((c) => ({ symbol: c.symbol, value: c.value, side: c.side })), { smallerMax: SMALLER_MAX, bigMax: BIG_MAX });
      return { id: place.id, at: new Date(now()).toISOString(), turn: turn ? { ok: turn.ok, reason: turn.reason ?? null, attempts: turn.attempts, usage: turn.usage, costUsd: turn.costUsd, stopReason: turn.stopReason } : null, companies: checked, order };
    }

    try {
      for (const [i, pair] of pairs.entries()) {
        if (seam.halt) break;
        const record = await lookUp(pair);
        pairRecords.push(record);
        putData(path.join('pairs', `${pair.id}.json`), record);
        // ids, outcomes and the names of failed checks only: no sentence of the model's, no text of a page
        say(`connections run: pair ${i + 1}/${pairs.length} ${pair.id}: ${record.outcome}${record.fails.length ? ` (${record.fails.map((f) => f.split(':')[0]).join(', ')})` : ''}; shown ${record.results.length} of ${record.returned ?? 0} results; spent by this run ${usd(ledger.state.spentMicros)}`);
        if (whole && i + 1 === FIRST_LOOKUPS && pairRecords.filter((r) => r.outcome === 'row').length < FIRST_PASS_MIN) { ended = 'first_lookups'; break; }
      }
      if (ended === 'to_the_end') {
        for (const [i, place] of placesAsked.entries()) {
          if (seam.halt) break;
          const record = await readPlace(place);
          placeRecords.push(record);
          putData(path.join('places', `${place.id}.json`), record);
          const kept = record.companies.filter((c) => c.outcome === 'belongs').length;
          // counts and tickers only: no word of the vendor's and no market value
          say(`connections run: place ${i + 1}/${placesAsked.length} ${place.id}: ${kept} of ${record.companies.length} companies left; smaller ${record.order.smaller.length}, big ${record.order.big.length}, spare ${record.order.spare.join(' ') || 'none'}; changed sides ${record.order.moved.map((m) => `${m.symbol} to ${m.to}`).join(', ') || 'none'}; left out ${record.companies.filter((c) => c.outcome === 'left_out').map((c) => `${c.symbol} (${c.why})`).join(', ') || 'none'}`);
        }
      }
    } catch (err) {
      crashed = err; // an error of the run's own: the pages are still written, for what ran, and it is thrown on
    } finally {
      guard.undo();
    }
    if (seam.halt) ended = `halted: ${seam.halt}`;

    const summary = summaryOf({ name, mode, today, startedAt, finishedAt: new Date(now()).toISOString(), wording, whole, pairs, placesAsked, pairRecords, placeRecords, ended, ledger: ledger.state, earlier, guard: guard.tally, crashed: crashed ? scrubKeys(String(crashed?.message ?? crashed)).slice(0, 300) : null });
    const counts = scrubKeys(countsPageOf(summary));
    try {
      putData('summary.json', summary);
      put('counts.md', counts);
    } catch (err) {
      crashed ??= err;
    }
    if (crashed) throw crashed;
    return { dir, today, pairRecords, placeRecords, summary, counts, ledger: ledger.state, halt: seam.halt, ended, guard: guard.tally, earlier };
  } catch (err) {
    // whatever a run throws on, from wherever in it, has any key's value taken out of its words and its trace
    throw scrubbedErrorOf(err);
  } finally {
    unscrub();
    release();
  }
}

/** What a company's read from the price vendor ends as when the vendor answered: its facts, or the lack of one of them. */
export const READ_STATES = Object.freeze(['ok', 'no_description', 'no_market_value']);

/** The run in numbers and ids: what its other pages are made from. No sentence, no vendor's text, no market value. */
export function summaryOf({ name, mode, today, startedAt, finishedAt, wording, whole, pairs, placesAsked, pairRecords, placeRecords, ended, ledger, earlier, guard, crashed }) {
  const maps = pairRecords.filter((r) => r.outcome === 'row').flatMap((r) => r.maps);
  const companies = placeRecords.flatMap((p) => p.companies.map((c) => ({ ...c, place: p.id })));
  return {
    name, mode, today, startedAt, finishedAt, wording, whole, ended, crashed,
    pairs: {
      asked: pairs.length,
      run: pairRecords.length,
      notRun: pairs.slice(pairRecords.length).map((p) => p.id),
      outcomes: tally(pairRecords.map((r) => r.outcome)),
      fails: tally(pairRecords.flatMap((r) => r.fails.map((f) => f.split(':')[0]))),
      rows: pairRecords.filter((r) => r.outcome === 'row').map((r) => r.id),
      firstLookups: whole ? { of: Math.min(FIRST_LOOKUPS, pairRecords.length), passed: pairRecords.slice(0, FIRST_LOOKUPS).filter((r) => r.outcome === 'row').length, needed: FIRST_PASS_MIN } : null,
    },
    results: {
      returned: pairRecords.reduce((n, r) => n + (r.returned ?? 0), 0),
      shown: pairRecords.reduce((n, r) => n + r.results.length, 0),
      dropped: tally(pairRecords.flatMap((r) => r.dropped.map((d) => d.why))),
    },
    maps: { fit: maps.filter((m) => m.fits).length, leftOut: maps.filter((m) => !m.fits).map((m) => `${m.place}.${m.group} > ${m.to}`) },
    places: {
      asked: placesAsked.length,
      run: placeRecords.length,
      notRun: placesAsked.slice(placeRecords.length).map((p) => p.id),
      companies: { asked: companies.length, read: companies.filter((c) => READ_STATES.includes(c.read)).length, left: companies.filter((c) => c.outcome === 'belongs').length, leftOut: tally(companies.filter((c) => c.outcome === 'left_out').map((c) => c.why)) },
      leftOut: companies.filter((c) => c.outcome === 'left_out').map((c) => ({ place: c.place, symbol: c.symbol, why: c.why, fails: c.fails })),
      spares: placeRecords.flatMap((p) => p.order.spare.map((symbol) => ({ place: p.id, symbol }))),
      moved: placeRecords.flatMap((p) => p.order.moved.map((m) => ({ place: p.id, ...m }))),
      order: Object.fromEntries(placeRecords.map((p) => [p.id, { smaller: p.order.smaller, big: p.order.big }])),
    },
    ledger: { ...ledger },
    earlier: { spentMicros: earlier.spentMicros, runs: earlier.runs },
    guard,
  };
}

const linesOf = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';

/** The run's plain facts, for the stop's report. */
export function countsPageOf(s) {
  const o = s.pairs.outcomes;
  const first = s.pairs.firstLookups;
  return [
    `# Connections run "${s.name}": ${s.mode === 'dry' ? 'a DRY run, every answer made up, nothing sent' : 'a REAL run'}`,
    '',
    `- The run's day: ${s.today}. It ended: ${s.ended === 'to_the_end' ? 'at its end' : s.ended === 'first_lookups' ? 'by itself after the first lookups' : s.ended}.${s.crashed ? ` It stopped on an error of its own: ${s.crashed}` : ''}`,
    `- Pairs looked up: ${s.pairs.run} of ${s.pairs.asked} (search wording ${s.wording}). A row that passed code's checks: ${o.row ?? 0}. The model's own no: ${o.not_shown ?? 0}. Refused by a check: ${o.refused ?? 0}. No result that may be shown: ${o.no_usable_result ?? 0}. Search failed: ${o.search_failed ?? 0}. Model failed: ${o.model_failed ?? 0}. Not sent: ${o.not_sent ?? 0}.`,
    ...(first ? [`- The first lookups: ${first.passed} of ${first.of} gave a row that passed (${first.needed} are needed to go on).`] : []),
    `- Checks that refused, by name: ${linesOf(s.pairs.fails)}.`,
    `- Search results: ${s.results.returned} returned, ${s.results.shown} shown to the model. Dropped before the model: ${linesOf(s.results.dropped)}.`,
    `- Map rows of the pairs that passed: ${s.maps.fit} fit their group; left out of a map because the group does not fit: ${s.maps.leftOut.length}${s.maps.leftOut.length ? ` (${s.maps.leftOut.join('; ')})` : ''}.`,
    `- Places run: ${s.places.run} of ${s.places.asked}. Companies asked for: ${s.places.companies.asked}; read from the price vendor: ${s.places.companies.read}; left in their place: ${s.places.companies.left}; left out: ${linesOf(s.places.companies.leftOut)}.`,
    `- Companies left out: ${s.places.leftOut.map((c) => `${c.symbol} in ${c.place} (${c.why})`).join('; ') || 'none'}.`,
    `- Spares (left in between, not in the file): ${s.places.spares.map((c) => `${c.symbol} in ${c.place}`).join('; ') || 'none'}.`,
    `- Companies that changed sides: ${s.places.moved.map((c) => `${c.symbol} in ${c.place}, to ${c.to}`).join('; ') || 'none'}.`,
    `- Not run: pairs ${s.pairs.notRun.length}, places ${s.places.notRun.length}.`,
    `- Money: this run spent ${usd(s.ledger.spentMicros)} (model ${usd(s.ledger.modelMicros)} in ${s.ledger.calls} calls, search ${usd(s.ledger.searchMicros)} in ${s.ledger.searches} searches, ${s.ledger.vendorReads} reads from the price vendor at no charge); earlier real runs spent ${usd(s.earlier.spentMicros)}; the cap is $${Number(s.ledger.capUsd).toFixed(2)}. Calls not sent: ${s.ledger.notSent.length}.`,
    `- Requests that left this machine: ${s.guard.allowed}. Refused by the guard: ${s.guard.refused.length}.`,
    '',
  ].join('\n');
}

// ── the command ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The model client's settings for a real run: no retry of its own (every attempt is one money check, and the model
 * turn's own one retry goes through the cap like any call), and every request through the process's `fetch`, where the
 * guard stands.
 */
export const clientSettingsOf = (env = process.env) => ({ apiKey: env.CLAUDE_API_KEY, maxRetries: 0, fetch: (...args) => globalThis.fetch(...args) });

/** The price vendor's read for a real run: the company's `General` and `Highlights`, and nothing kept of the address. */
export function vendorReadOf(env = process.env) {
  return async (symbol) => {
    const address = new URL(`https://${VENDOR_HOST}/api/fundamentals/${encodeURIComponent(symbol)}.US`);
    address.search = new URLSearchParams({ api_token: env.EODHD_API_KEY ?? '', fmt: 'json', filter: 'General,Highlights' }).toString();
    let response;
    try {
      response = await fetch(address, { method: 'GET', signal: AbortSignal.timeout(VENDOR_TIMEOUT_MS) });
    } catch {
      throw Object.assign(new Error('the price vendor gave no answer'), { status: null }); // the error's own words can hold the address
    }
    if (!response.ok) throw Object.assign(new Error('the price vendor refused'), { status: response.status });
    return response.json();
  };
}

/**
 * Run the command from the settings. Prints the cap first; reads the keys only after the go is checked.
 * `readEnvFile`: reads the main folder's env file's text (a real run's only).
 */
export async function main(env = process.env, log = console.log, { readEnvFile = () => readFileSync(envFileOf(), 'utf8'), parent = OUT_PARENT } = {}) {
  const asked = askedOf(env); // a real run without the founder's go stops here: no key has been read
  log(capLineOf(asked.capUsd, asked.mode));
  const real = asked.mode === 'real';
  const prepared = prepareEnv(real ? readEnvFile() : null, env);
  log(`connections run: keys: ${KEY_NAMES.map((n) => `${n} ${prepared.keys[n]}`).join(', ')}`);
  if (real && KEY_NAMES.some((n) => prepared.keys[n] !== 'present')) throw new Error('connections run: a key is missing, so nothing was sent');
  const { runTurn, MODEL_PRICES } = await import('../../api/_utils/sharedResearch/modelTurn.js');
  const { RESEARCH_SESSION_UNIVERSE } = await import('../../api/_utils/sharedResearch/sessionUniverse.js');
  const list = readList();
  const onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
  const extra = extraOf(asked.extraFile ? JSON.parse(readFileSync(asked.extraFile, 'utf8')) : null, { places: list.places, onLists });
  const deps = { runTurn, prices: MODEL_PRICES, list };
  if (real) {
    const { queryExa } = await import('../../api/helpers/exaClient.js');
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    // the client is built after the settings are cleared, with no retry of its own: every attempt is one money check
    const client = new Anthropic(clientSettingsOf(env));
    Object.assign(deps, { queryExa, modelCreate: (body, options) => client.messages.create(body, options), vendorRead: vendorReadOf(env) });
  }
  const out = await runConnections(deps, { ...asked, parent, extra, log });
  log(out.counts);
  log(`connections run: its pages are in ${out.dir}`);
  return out;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch((err) => {
    console.error(scrubKeys(String(err?.message ?? err)));
    process.exitCode = 1;
  });
}
