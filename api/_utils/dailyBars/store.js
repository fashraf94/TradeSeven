// api/_utils/dailyBars/store.js
//
// Beta task 5.1 — THE STORE: every write the nightly prices make, and the reads the job needs to make them. Four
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
//   dailyBarNights/{session}    the night's status and count. `complete` is final: no run writes over it.
//   dailyRiskFacts/...          (session 2.)
//
// Collections are named by their literal at each write, so the protected-store scan resolves the plain writes;
// the transaction writes are on its allowlist (`_notes_daily_bars`).

import { SCHEMA_VERSION, SOURCE, RAW_FIELDS, WRITE_CHUNK, WRITE_RESERVE_MS, MAX_ROWS_JSON_BYTES } from './constants.js';

const ALREADY_EXISTS = 6;
const same = (a, b) => (a === null || a === undefined ? b === null || b === undefined : Object.is(a, b));

/** The nights' documents for `sessions`: session → data, or null when there is none. */
export async function readNights(db, sessions) {
  if (sessions.length === 0) return new Map();
  const refs = sessions.map((s) => db.collection('dailyBarNights').doc(s));
  const snaps = await db.getAll(...refs);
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
export function dayFileOf({ session, download, rowTexts, rowCount, list }) {
  const rowsJson = `[${rowTexts.join(',')}]`;
  const rowsBytes = Buffer.byteLength(rowsJson, 'utf8');
  if (rowsBytes > MAX_ROWS_JSON_BYTES) return { ok: false, reason: 'rows_too_large', rowsBytes };
  return {
    ok: true,
    doc: {
      schemaVersion: SCHEMA_VERSION,
      session,
      source: SOURCE,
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
  const year = Number(session.slice(0, 4));
  const symbols = Object.keys(bars).sort();
  const out = { done: true, created: 0, written: 0, unchanged: 0, differences: { raw: [], adjustedOnly: [] }, notReached: [] };
  for (let i = 0; i < symbols.length; i += chunk) {
    if (clockMs() > deadlineMs - WRITE_RESERVE_MS) {
      out.done = false;
      out.notReached = symbols.slice(i);
      break;
    }
    const part = symbols.slice(i, i + chunk);
    const result = await db.runTransaction(async (tx) => {
      const r = { created: 0, written: 0, unchanged: 0, raw: [], adjustedOnly: [] };
      const refs = part.map((s) => db.collection('dailyBars').doc(`${s}_${year}`));
      const snaps = await tx.getAll(...refs, { fieldMask: ['symbol', `bars.${session}`, `differences.${session}`, `adjustedChanges.${session}`] });
      part.forEach((s, k) => {
        const later = bars[s];
        const snap = snaps[k];
        if (!snap.exists) {
          tx.create(refs[k], { schemaVersion: SCHEMA_VERSION, symbol: s, year, bars: { [session]: later }, differences: {}, adjustedChanges: {}, createdAt: writtenAt, updatedAt: writtenAt });
          r.created += 1;
          return;
        }
        const data = snap.data() ?? {};
        const kept = data.bars?.[session];
        if (!kept) {
          tx.update(refs[k], { [`bars.${session}`]: later, updatedAt: writtenAt });
          r.written += 1;
          return;
        }
        const fields = rawDifference(kept, later);
        if (fields) {
          r.raw.push(s);
          const held = Array.isArray(data.differences?.[session]) ? data.differences[session] : [];
          if (!held.some((d) => d?.fetchedAt === later.fetchedAt)) {
            const entry = { fetchedAt: later.fetchedAt, source: later.source, fields, adjustedClose: { kept: kept.adjustedClose ?? null, later: later.adjustedClose ?? null } };
            tx.update(refs[k], { [`differences.${session}`]: [...held, entry], updatedAt: writtenAt });
          }
          return;
        }
        if (!same(kept.adjustedClose, later.adjustedClose)) {
          r.adjustedOnly.push(s);
          const held = Array.isArray(data.adjustedChanges?.[session]) ? data.adjustedChanges[session] : [];
          if (!held.some((d) => d?.fetchedAt === later.fetchedAt)) {
            const entry = { fetchedAt: later.fetchedAt, source: later.source, kept: kept.adjustedClose ?? null, later: later.adjustedClose ?? null };
            tx.update(refs[k], { [`adjustedChanges.${session}`]: [...held, entry], updatedAt: writtenAt });
          }
          return;
        }
        r.unchanged += 1;
      });
      return r;
    });
    out.created += result.created;
    out.written += result.written;
    out.unchanged += result.unchanged;
    out.differences.raw.push(...result.raw);
    out.differences.adjustedOnly.push(...result.adjustedOnly);
  }
  return out;
}

/**
 * Write the night's document, in one transaction that reads it first. A night already `complete` is never written
 * again (rule: a night written twice equals a night written once). `runs` counts the runs that wrote it.
 */
export async function recordNight(db, session, night) {
  return db.runTransaction(async (tx) => {
    const nightRef = db.collection('dailyBarNights').doc(session);
    const snap = await tx.get(nightRef);
    const prev = snap.exists ? snap.data() : null;
    if (prev?.status === 'complete') return { written: false, status: 'complete' };
    const runs = (Number.isInteger(prev?.runs) ? prev.runs : 0) + 1;
    tx.set(nightRef, { ...night, schemaVersion: SCHEMA_VERSION, session, runs, firstRunAt: prev?.firstRunAt ?? night.lastRunAt });
    return { written: true, status: night.status };
  });
}
