// api/_utils/dailyBars/store.js
//
// Beta task 5.1 — THE STORE: every write the nightly prices make, and the reads the job needs to make them. Five
// collections, all server-only (firestore.rules denies each to every client; test/rules/dailyBarsDenials.rules.mjs):
//
//   dailyBarFiles/{session}     the night's file, CREATED ONCE and never updated: our rows exactly as fetched, each
//                               row the vendor's own text (one JSON text field `rowsJson`, "[" + the rows' texts joined
//                               by "," + "]", so 2,485 map keys are not indexed), the whole file's row count, byte size
//                               and SHA-256, the request without its key, the fetch time, the list's record.
//   dailyBars/{symbol}_{year}   one symbol's run of bars for a year, `bars.{session}`. A bar is written only where none
//                               is held. A bar already held is NEVER overwritten (rule 6): a later fetch that differs
//                               in a raw field is appended to `differences.{session}` with both values, and one that
//                               differs in the adjusted close alone to `adjustedChanges.{session}` (founder ruling Q-11).
//   dailyBarNights/{session}    the night's status and count. `complete` is final: no run writes over it, except to add
//                               the night's facts count once (recordNightFacts). Every run that works a night adds one
//                               line to its `attempts` (session 2, ruling 1: a refused file is seen, and how often).
//   dailyRiskFacts/{session}_{symbol}  one symbol's facts for one night (session 2), CREATED ONCE: frozen as computed.
//   dailySplitFiles/{id}        a splits answer as fetched, CREATED ONCE (session 2, ruling 2): the night's splits file,
//                               or one stock's own splits list (backfill). Each split it states with an exact ratio is
//                               also kept on the stock's yearly document as `splits.{date}` (recordSplits): the first
//                               kept, a later different one appended to `splitDifferences.{date}`, never overwritten.
//
// Collections are named by their literal at each write, so the protected-store scan resolves the plain writes;
// the transaction writes are on its allowlist (`_notes_daily_bars`).

import { SCHEMA_VERSION, SOURCE, RAW_FIELDS, WRITE_CHUNK, WRITE_RESERVE_MS, MAX_ROWS_JSON_BYTES, FACTS_CHUNK } from './constants.js';

const ALREADY_EXISTS = 6;
const same = (a, b) => (a === null || a === undefined ? b === null || b === undefined : Object.is(a, b));

/** The nights' documents for `sessions`: session → data, or null when there is none. */
export async function readNights(db, sessions, fieldMask = null) {
  if (sessions.length === 0) return new Map();
  const refs = sessions.map((s) => db.collection('dailyBarNights').doc(s));
  const snaps = fieldMask ? await db.getAll(...refs, { fieldMask }) : await db.getAll(...refs);
  return new Map(sessions.map((s, i) => [s, snaps[i].exists ? snaps[i].data() : null]));
}

/**
 * The sessions of `partial` nights, oldest first (an equality query is ordered by document id, and the id is the
 * session date), at most `limit` of them.
 */
export async function readPartialNights(db, limit) {
  const snap = await db.collection('dailyBarNights').where('status', '==', 'partial').limit(limit).get();
  return snap.docs.map((d) => d.id);
}

/** The night's file document, or null. */
export async function readDayFile(db, session) {
  const snap = await db.collection('dailyBarFiles').doc(session).get();
  return snap.exists ? snap.data() : null;
}

/**
 * The night's file document (pure). `rowTexts` are our rows' texts as the vendor wrote them (file.js keepOurRows);
 * they are joined, never re-written. Refuses (`{ ok: false, reason: 'rows_too_large' }`) rows that would not fit one
 * document, rather than cutting them.
 */
export function dayFileOf({ session, download, rowTexts, rowCount, list, source = SOURCE }) {
  const fit = rowsJsonOf(rowTexts);
  if (!fit.ok) return fit;
  const { rowsJson, rowsBytes } = fit;
  return {
    ok: true,
    doc: {
      schemaVersion: SCHEMA_VERSION,
      session,
      source,
      request: download.request,
      fetchedAt: download.fetchedAt,
      file: { rowCount, bytes: download.bytes, sha256: download.sha256 },
      list,
      rowsKept: rowTexts.length,
      rowsBytes,
      rowsJson,
    },
  };
}

/** Rows' texts joined into one JSON text, or a refusal when they would not fit one document (never cut). */
export function rowsJsonOf(rowTexts) {
  const rowsJson = `[${rowTexts.join(',')}]`;
  const rowsBytes = Buffer.byteLength(rowsJson, 'utf8');
  if (rowsBytes > MAX_ROWS_JSON_BYTES) return { ok: false, reason: 'rows_too_large', rowsBytes };
  return { ok: true, rowsJson, rowsBytes };
}

/** The rows a night's file document holds, as fetched. */
export function rowsOfDayFile(doc) {
  const rows = JSON.parse(doc.rowsJson);
  if (!Array.isArray(rows)) throw new TypeError('dailyBars: a night file whose rows are not an array');
  return rows;
}

/**
 * Create the night's file document once. When it is already there (another run made it), nothing is written and the
 * one already there is returned: the first fetch of a night is the one kept.
 */
export async function createDayFile(db, session, doc) {
  const fileRef = db.collection('dailyBarFiles').doc(session);
  try {
    await fileRef.create(doc);
    return { created: true, doc };
  } catch (err) {
    if (err?.code !== ALREADY_EXISTS) throw err;
    const snap = await fileRef.get();
    return { created: false, doc: snap.data() };
  }
}

/** The raw fields in which `later` differs from `kept`, as { field: { kept, later } }; null when none does. */
export function rawDifference(kept, later) {
  const fields = {};
  for (const f of RAW_FIELDS) if (!same(kept?.[f], later?.[f])) fields[f] = { kept: kept?.[f] ?? null, later: later?.[f] ?? null };
  return Object.keys(fields).length > 0 ? fields : null;
}

/**
 * Extend each symbol's run with the night's bar, in transactions of `chunk` symbols. Stops before a chunk when less
 * than WRITE_RESERVE_MS of the budget is left, and says so (`done: false`, the symbols not reached).
 *
 * @returns {Promise<{ done: boolean, created: number, written: number, unchanged: number,
 *   differences: { raw: string[], adjustedOnly: string[] }, notReached: string[] }>}
 */
export async function extendRuns(db, { session, bars, writtenAt, deadlineMs, clockMs = () => Date.now(), chunk = WRITE_CHUNK }) {
  const many = await extendRunsMany(db, { nights: [{ session, bars }], writtenAt, deadlineMs, clockMs, chunk });
  const one = many.nights.get(session);
  return { done: many.done, created: one.created, written: one.written, unchanged: one.unchanged, differences: one.differences, notReached: many.notReached };
}

/**
 * The same for several nights of ONE year at once (the backfill: each symbol's yearly document is read and written
 * once for the batch, not once a night). The rules are extendRuns' own, per night: a bar is written only where none
 * is held; a held bar is never overwritten, a raw difference is appended to `differences.{session}` and an adjusted-only
 * one to `adjustedChanges.{session}`, once per fetch time. A symbol with no document gets one `tx.create` holding all
 * its bars of the batch; a symbol with one gets at most one `tx.update` with every field the batch adds. For one night
 * the writes are exactly extendRuns' (one field and updatedAt).
 *
 * @param {{ nights: Array<{ session: string, bars: Object<string, object> }>, writtenAt: string, deadlineMs: number,
 *   clockMs?: () => number, chunk?: number }} args
 * @returns {Promise<{ done: boolean, notReached: string[], nights: Map<string, { created: number, written: number,
 *   unchanged: number, differences: { raw: string[], adjustedOnly: string[] } }> }>}
 */
export async function extendRunsMany(db, { nights, writtenAt, deadlineMs, clockMs = () => Date.now(), chunk = WRITE_CHUNK }) {
  const sessions = nights.map((n) => n.session);
  if (new Set(sessions).size !== sessions.length) throw new TypeError('extendRunsMany: a session given twice');
  const years = new Set(sessions.map((x) => x.slice(0, 4)));
  if (years.size > 1) throw new TypeError('extendRunsMany: the nights of one call share one year');
  const year = Number(sessions[0]?.slice(0, 4));
  const per = new Map(nights.map((n) => [n.session, { created: 0, written: 0, unchanged: 0, differences: { raw: [], adjustedOnly: [] } }]));
  const symbols = [...new Set(nights.flatMap((n) => Object.keys(n.bars)))].sort();
  const out = { done: true, notReached: [], nights: per };
  for (let i = 0; i < symbols.length; i += chunk) {
    if (clockMs() > deadlineMs - WRITE_RESERVE_MS) {
      out.done = false;
      out.notReached = symbols.slice(i);
      break;
    }
    const part = symbols.slice(i, i + chunk);
    const mask = ['symbol', ...sessions.flatMap((x) => [`bars.${x}`, `differences.${x}`, `adjustedChanges.${x}`])];
    const result = await db.runTransaction(async (tx) => {
      const r = new Map(sessions.map((x) => [x, { created: 0, written: 0, unchanged: 0, raw: [], adjustedOnly: [] }]));
      const refs = part.map((sym) => db.collection('dailyBars').doc(`${sym}_${year}`));
      const snaps = await tx.getAll(...refs, { fieldMask: mask });
      part.forEach((sym, k) => {
        const mine = nights.filter((n) => Object.hasOwn(n.bars, sym));
        const snap = snaps[k];
        if (!snap.exists) {
          // counted as night by night would: the first of the call's nights creates the document, the rest add to it
          const all = {};
          mine.forEach((n, j) => {
            all[n.session] = n.bars[sym];
            r.get(n.session)[j === 0 ? 'created' : 'written'] += 1;
          });
          tx.create(refs[k], { schemaVersion: SCHEMA_VERSION, symbol: sym, year, bars: all, differences: {}, adjustedChanges: {}, createdAt: writtenAt, updatedAt: writtenAt });
          return;
        }
        const data = snap.data() ?? {};
        const fields = {};
        for (const n of mine) {
          const later = n.bars[sym];
          const kept = data.bars?.[n.session];
          const t = r.get(n.session);
          if (!kept) {
            fields[`bars.${n.session}`] = later;
            t.written += 1;
            continue;
          }
          const raw = rawDifference(kept, later);
          if (raw) {
            t.raw.push(sym);
            const held = Array.isArray(data.differences?.[n.session]) ? data.differences[n.session] : [];
            if (!held.some((d) => d?.fetchedAt === later.fetchedAt)) {
              fields[`differences.${n.session}`] = [...held, { fetchedAt: later.fetchedAt, source: later.source, fields: raw, adjustedClose: { kept: kept.adjustedClose ?? null, later: later.adjustedClose ?? null } }];
            }
            continue;
          }
          if (!same(kept.adjustedClose, later.adjustedClose)) {
            t.adjustedOnly.push(sym);
            const held = Array.isArray(data.adjustedChanges?.[n.session]) ? data.adjustedChanges[n.session] : [];
            if (!held.some((d) => d?.fetchedAt === later.fetchedAt)) {
              fields[`adjustedChanges.${n.session}`] = [...held, { fetchedAt: later.fetchedAt, source: later.source, kept: kept.adjustedClose ?? null, later: later.adjustedClose ?? null }];
            }
            continue;
          }
          t.unchanged += 1;
        }
        if (Object.keys(fields).length > 0) tx.update(refs[k], { ...fields, updatedAt: writtenAt });
      });
      return r;
    });
    for (const [x, t] of result) {
      const o = per.get(x);
      o.created += t.created;
      o.written += t.written;
      o.unchanged += t.unchanged;
      o.differences.raw.push(...t.raw);
      o.differences.adjustedOnly.push(...t.adjustedOnly);
    }
  }
  return out;
}

/** One line of a night's `attempts`: what this run made of it (pure). The refused file's readiness is kept (ruling 1). */
export function attemptOf(night, by) {
  return { at: night.lastRunAt, by, status: night.status, reason: night.reason ?? null, ...(night.readiness ? { readiness: night.readiness } : {}) };
}

/**
 * Write the night's document, in one transaction that reads it first. A night already `complete` is never written
 * again (rule: a night written twice equals a night written once). `runs` counts the runs that wrote it, and
 * `attempts` keeps every one of their lines, earlier ones first: a refusal at 4:15 is still there after a success at
 * 5:15. `by` names the writer ('cron' or 'backfill').
 *
 * `keptBy` is whoever kept the night's prices file: once a run has kept it (the night holds a `file`), a later run
 * that finishes the night (the nightly run a night the backfill left partial, or the backfill one the nightly run
 * left) keeps that keeper, so the facts' reconstruction label and Q-6's reach follow the prices. `attempts` say who
 * ran.
 */
export async function recordNight(db, session, night, by = 'cron') {
  return db.runTransaction(async (tx) => {
    const nightRef = db.collection('dailyBarNights').doc(session);
    const snap = await tx.get(nightRef);
    const prev = snap.exists ? snap.data() : null;
    if (prev?.status === 'complete') return { written: false, status: 'complete' };
    const runs = (Number.isInteger(prev?.runs) ? prev.runs : 0) + 1;
    const attempts = [...(Array.isArray(prev?.attempts) ? prev.attempts : []), attemptOf(night, by)];
    const keeper = prev?.file && typeof prev.keptBy === 'string' ? { keptBy: prev.keptBy } : {};
    tx.set(nightRef, { ...night, ...keeper, schemaVersion: SCHEMA_VERSION, session, runs, attempts, firstRunAt: prev?.firstRunAt ?? night.lastRunAt });
    return { written: true, status: night.status };
  });
}

/**
 * Add the night's facts count to a COMPLETE night, once: one transaction that reads the night first and writes only
 * its `facts` field, and nothing when the night is not complete or already carries a complete facts count.
 */
export async function recordNightFacts(db, session, facts) {
  return db.runTransaction(async (tx) => {
    const nightRef = db.collection('dailyBarNights').doc(session);
    const snap = await tx.get(nightRef);
    const prev = snap.exists ? snap.data() : null;
    if (prev?.status !== 'complete') return { written: false, reason: 'night_not_complete' };
    if (prev.facts?.status === 'complete') return { written: false, reason: 'facts_already_counted' };
    tx.update(nightRef, { facts });
    return { written: true };
  });
}

/**
 * The backfill's ratio scan for a night (facts.js ratioScanOf), kept once on the night's splits answer
 * (`splits.scan`: `{ at, indicated, unknown }`). Only on a night the backfill kept with no splits file, whose answer
 * is the ratio check and not yet scanned; a scan is never replaced.
 */
export async function recordRatioScan(db, session, scan) {
  return db.runTransaction(async (tx) => {
    const nightRef = db.collection('dailyBarNights').doc(session);
    const snap = await tx.get(nightRef);
    const prev = snap.exists ? snap.data() : null;
    if (prev?.status !== 'complete' || prev.splits?.by !== 'ratio_check' || prev.splits?.held !== false) return { written: false, reason: 'not_a_ratio_check_night' };
    if (prev.splits.scan) return { written: false, reason: 'already_scanned' };
    tx.update(nightRef, { 'splits.scan': { at: scan.at, indicated: [...scan.indicated], unknown: [...scan.unknown] } });
    return { written: true };
  });
}

// ── Splits (session 2) ──────────────────────────────────────────────────────────────────────────────────────────

/** A splits answer's document id: the night's file by its session, one stock's list by its symbol and range. */
export const splitFileIdOf = ({ session = null, symbol = null, from = null, to = null }) => (symbol ? `symbol_${symbol}_${from}_${to}` : session);

/**
 * A splits answer's document (pure): our rows as fetched (one JSON text, as the prices file keeps them), the whole
 * file's row count, size and SHA-256, the request without its key, the fetch time, and what the rows said (`splits`:
 * the symbols with an exact ratio; `rejected`: the symbols whose row could not be read). Refuses rows too large for
 * one document.
 */
export function splitFileOf({ kind, session = null, symbol = null, from = null, to = null, source, download, rowTexts, rowCount, list, read }) {
  const fit = rowsJsonOf(rowTexts);
  if (!fit.ok) return fit;
  return {
    ok: true,
    doc: {
      schemaVersion: SCHEMA_VERSION,
      kind,
      session,
      symbol,
      from,
      to,
      source,
      request: download.request,
      fetchedAt: download.fetchedAt,
      file: { rowCount, bytes: download.bytes, sha256: download.sha256 },
      list,
      rowsKept: rowTexts.length,
      rowsBytes: fit.rowsBytes,
      rowsJson: fit.rowsJson,
      splits: read.splits.map((x) => ({ symbol: x.symbol, date: x.date, ratio: x.ratio, split: x.split })),
      rejected: read.rejects.map((x) => ({ symbol: x.symbol, date: x.date, split: x.split, reason: x.reason })),
      noops: read.noops.length,
    },
  };
}

/**
 * The nights' splits files, for the facts: session → `{ held: true, by: 'file', rejected: [symbols], splits: [{ symbol,
 * date }] }` for each held (two small fields read each).
 */
export async function readSplitAnswers(db, sessions) {
  if (sessions.length === 0) return new Map();
  const snaps = await db.getAll(...sessions.map((s) => db.collection('dailySplitFiles').doc(s)), { fieldMask: ['rejected', 'splits'] });
  const out = new Map();
  sessions.forEach((s, i) => {
    if (!snaps[i].exists) return;
    const { rejected, splits } = snaps[i].data() ?? {};
    out.set(s, {
      held: true,
      by: 'file',
      rejected: Array.isArray(rejected) ? rejected.map((r) => r?.symbol) : [],
      // the splits the file states (facts.js: one not kept on its stock is indicated, never "none")
      splits: Array.isArray(splits) ? splits.map((x) => ({ symbol: x?.symbol, date: x?.date })) : [],
    });
  });
  return out;
}

/**
 * Which of `ids` are held as files, with each one's fetch time (one small field read each): `kind` 'prices' reads
 * dailyBarFiles, 'splits' dailySplitFiles. id → fetchedAt (null when the field is absent), only for those held.
 */
export async function readFileTimes(db, kind, ids) {
  if (kind !== 'prices' && kind !== 'splits') throw new TypeError(`readFileTimes: no file kind ${kind}`);
  if (ids.length === 0) return new Map();
  const refOf = (id) => (kind === 'prices' ? db.collection('dailyBarFiles').doc(id) : db.collection('dailySplitFiles').doc(id));
  const snaps = await db.getAll(...ids.map(refOf), { fieldMask: ['fetchedAt'] });
  const out = new Map();
  ids.forEach((id, i) => { if (snaps[i].exists) out.set(id, snaps[i].data()?.fetchedAt ?? null); });
  return out;
}

/** A splits answer's document, or null. */
export async function readSplitFile(db, id) {
  const snap = await db.collection('dailySplitFiles').doc(id).get();
  return snap.exists ? snap.data() : null;
}

/** Create a splits answer's document once; when it is already there, nothing is written and the one there is returned. */
export async function createSplitFile(db, id, doc) {
  // its own name: the protected-store scan resolves a ref by its variable's name across the file (createDayFile's
  // `fileRef` must stay dailyBarFiles)
  const splitRef = db.collection('dailySplitFiles').doc(id);
  try {
    await splitRef.create(doc);
    return { created: true, doc };
  } catch (err) {
    if (err?.code !== ALREADY_EXISTS) throw err;
    const snap = await splitRef.get();
    return { created: false, doc: snap.data() };
  }
}

/**
 * Keep each exact split on its stock's yearly document (`dailyBars/{symbol}_{year of the split's date}`), in
 * transactions of `chunk` documents, every read first. A split is written only where none is kept for its date; a
 * kept one is NEVER overwritten: a later one that differs in its ratio or its text is appended to
 * `splitDifferences.{date}` (once per source and fetch time). A stock with no document for the year gets one holding
 * only the split (no bars).
 *
 * @param {{ splits: Array<{ symbol, date, ratio, split, source, fileId, fetchedAt }>, writtenAt: string }} args
 * @returns {Promise<{ kept: number, already: number, differences: Array<{ symbol: string, date: string }> }>}
 */
export async function recordSplits(db, { splits, writtenAt, chunk = WRITE_CHUNK }) {
  const byDoc = new Map();
  for (const x of splits) {
    const id = `${x.symbol}_${x.date.slice(0, 4)}`;
    if (!byDoc.has(id)) byDoc.set(id, []);
    byDoc.get(id).push(x);
  }
  const ids = [...byDoc.keys()].sort();
  const out = { kept: 0, already: 0, differences: [] };
  for (let i = 0; i < ids.length; i += chunk) {
    const part = ids.slice(i, i + chunk);
    const r = await db.runTransaction(async (tx) => {
      const t = { kept: 0, already: 0, differences: [] };
      const refs = part.map((id) => db.collection('dailyBars').doc(id));
      const dates = [...new Set(part.flatMap((id) => byDoc.get(id).map((x) => x.date)))];
      const snaps = await tx.getAll(...refs, { fieldMask: ['symbol', ...dates.flatMap((d) => [`splits.${d}`, `splitDifferences.${d}`])] });
      part.forEach((id, k) => {
        const entryOf = (x) => ({ ratio: x.ratio, split: x.split, source: x.source, fileId: x.fileId, fetchedAt: x.fetchedAt });
        const mine = byDoc.get(id);
        const exists = snaps[k].exists;
        const data = exists ? snaps[k].data() ?? {} : {};
        // what this call adds, by date: the kept split and any later different one, applied to the stored document
        const adds = new Map();
        const diffs = new Map();
        for (const x of mine) {
          const kept = data.splits?.[x.date] ?? adds.get(x.date);
          if (!kept) {
            adds.set(x.date, entryOf(x));
            t.kept += 1;
            continue;
          }
          if (Object.is(kept.ratio, x.ratio) && kept.split === x.split) { t.already += 1; continue; }
          t.differences.push({ symbol: x.symbol, date: x.date });
          const held = diffs.get(x.date) ?? (Array.isArray(data.splitDifferences?.[x.date]) ? data.splitDifferences[x.date] : []);
          if (!held.some((d) => d?.fetchedAt === x.fetchedAt && d?.source === x.source)) diffs.set(x.date, [...held, { ...entryOf(x), kept: { ratio: kept.ratio, split: kept.split } }]);
        }
        if (!exists) {
          tx.create(refs[k], {
            schemaVersion: SCHEMA_VERSION, symbol: mine[0].symbol, year: Number(id.slice(-4)), bars: {}, differences: {}, adjustedChanges: {},
            splits: Object.fromEntries(adds), splitDifferences: Object.fromEntries(diffs), createdAt: writtenAt, updatedAt: writtenAt,
          });
          return;
        }
        const fields = {};
        for (const [d, e] of adds) fields[`splits.${d}`] = e;
        for (const [d, list] of diffs) fields[`splitDifferences.${d}`] = list;
        if (Object.keys(fields).length > 0) tx.update(refs[k], { ...fields, updatedAt: writtenAt });
      });
      return t;
    });
    out.kept += r.kept;
    out.already += r.already;
    out.differences.push(...r.differences);
  }
  return out;
}

// ── Facts (session 2) ───────────────────────────────────────────────────────────────────────────────────────────

/** The facts document id. */
export const factsIdOf = (session, symbol) => `${session}_${symbol}`;

/**
 * Create each symbol's facts document for the night, once: a document already there is left as it is (frozen as
 * computed) and counted `kept`. `chunk` creates at a time.
 *
 * @returns {Promise<{ created: number, kept: number }>}
 */
export async function createFactsDocs(db, docs, { chunk = FACTS_CHUNK } = {}) {
  const out = { created: 0, kept: 0 };
  for (let i = 0; i < docs.length; i += chunk) {
    const part = docs.slice(i, i + chunk);
    const results = await Promise.all(part.map(async (doc) => {
      try {
        await db.collection('dailyRiskFacts').doc(factsIdOf(doc.session, doc.symbol)).create(doc);
        return 'created';
      } catch (err) {
        if (err?.code !== ALREADY_EXISTS) throw err;
        return 'kept';
      }
    }));
    for (const r of results) out[r] += 1;
  }
  return out;
}

/** One symbol's stored facts for a night, or null. */
export async function readFactsDoc(db, session, symbol) {
  const snap = await db.collection('dailyRiskFacts').doc(factsIdOf(session, symbol)).get();
  return snap.exists ? snap.data() : null;
}
