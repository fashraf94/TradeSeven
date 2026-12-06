// scripts/list-setup-pullback-names.mjs
//
// The chart's read, PB-1 (build prompt of 5 Dec 2026) — A SESSION'S PULLBACKS, FOR THE FOUNDER: the ranked stocks whose
// setup record for one session reads verdict 'valid' with pullback_resume among its patternsSatisfied. That is the
// test the Levels card uses to show itself (src/components/Research/ChartRead/setupLevels.js levelsApply, imported
// here, not restated), so each name it prints is a stock whose Chart view can show the card for that session.
//
// READ-ONLY BY CONSTRUCTION, in the shape of census-setup-evidence-sweep.mjs. listPullbackNames receives a RESTRICTED
// READER (one field-masked getAll), never the database handle: the handle exists only inside main(), which wraps it. The
// static imports are the store's pure key and session modules, the rule set, the ranked list, the sweep's record schema
// version and the card's own test — never the store's index, acquire or store modules, the sweep or its state.
// list-setup-pullback-names.test.js pins the imports, the reader's member, and a write-verb grep over this file.
//
// TICKERS AND A COUNT ONLY: no price, no document id. It reads by id the record of each ranked stock (the sweep's
// universe, as the census does), so a record written for a stock outside the ranked list is not listed. A batch whose
// read fails is counted as failed, and a record it cannot read as unreadable — never as a stock without the pattern.
//
// WHAT THE CHART VIEW SHOWS NOW (review RT2-1): with no --session, each stock's record is the one the Chart view reads now —
// the last completed session's, else, where that session has no record for it yet, the session before's (the read
// route's own fallback, api/research/setup-read.js sessionsToTry / RR-4: between the close and the sweep, or a name the
// sweep has not reached). A name listed from the session before is marked `*`. With --session, that session's records only.
//
// CREDENTIALS — env only, loaded LAZILY inside main(): scripts/loadLocalEnv.js (.env.local → process.env) and
// api/_utils/firebaseAdmin.js. The founder runs it; a build session never runs it against production.
//
// USAGE (repo root):
//   node scripts/list-setup-pullback-names.mjs [--session YYYY-MM-DD]

import { fileURLToPath } from 'node:url';
import { snapshotIdOf } from '../api/_utils/setupEvidence/key.js';
import { lastCompletedSessionAt } from '../api/_utils/setupEvidence/sessionAt.js';
import { describeRuleSet } from '../api/_utils/setupEvaluator/thresholds.js';
import { ALL_TICKERS } from '../api/_utils/rankingConfig.js';
import { STORE_SNAPSHOT_SCHEMA_VERSION } from '../api/_utils/setupEvidenceSweep/constants.js';
import { levelsApply } from '../src/components/Research/ChartRead/setupLevels.js';

/** The fields read from each record: its key and status (to know it is the record asked for), and the card's two. */
export const RECORD_FIELDS = Object.freeze(['schemaVersion', 'key.session', 'key.symbol', 'status', 'entry.verdict', 'entry.patternsSatisfied']);
const SESSION_RE = /^\d{4}-\d{2}-\d{2}$/;
const BATCH = 100;

export const errorClassOf = (err) => {
  const name = /^[A-Z][A-Za-z]{0,30}$/.test(String(err?.name)) ? err.name : 'Error';
  const raw = err?.code === undefined || err?.code === null ? 'none' : String(err.code);
  return `${name}/${/^(\d{1,3}|[a-z][a-z-]{0,29}|none)$/.test(raw) ? raw : 'other'}`;
};

/** THE RESTRICTED READER: the only Firestore surface the list sees. One field-masked read; nothing else. */
export function restrictedReader(db) {
  const snapOf = (s) => ({ exists: s.exists, data: s.exists ? s.data() : null });
  return Object.freeze({
    getAll: async (paths, fields) => (paths.length ? (await db.getAll(...paths.map((p) => db.doc(p)), { fieldMask: [...fields] })).map(snapOf) : []),
  });
}

/**
 * The ranked stocks whose record for the session shows the Levels card. Reads one record per ranked stock (getAll in
 * batches of 100), every read field-masked.
 * @param {ReturnType<typeof restrictedReader>} reader
 * @param {{ session?: string, nowMs?: number, symbols?: string[] }} [opts]
 * @returns {Promise<{ session: string, universe: number, names: string[], absent: number, unreadable: number, readFailed: number, errors: object }>}
 */
export async function listPullbackNames(reader, { session, nowMs = Date.now(), symbols = ALL_TICKERS } = {}) {
  let s = session;
  let before = null;
  if (s === undefined) {
    const cal = lastCompletedSessionAt(nowMs);
    if (!cal.ok) throw new Error('pullbacks: the calendar cannot name the last completed session; pass --session');
    s = cal.session;
    before = sessionBeforeOf(s);
  }
  if (!SESSION_RE.test(s)) throw new Error('pullbacks: --session must be YYYY-MM-DD');
  const ruleSet = describeRuleSet();
  const order = [...new Set(symbols)].sort();
  const R = { session: s, before, universe: order.length, names: [], behind: [], absent: 0, unreadable: 0, readFailed: 0, errors: {} };
  // One session's records for the stocks named, in batches; each stock's outcome: listed, not listed, or not counted.
  const pass = async (sess, list, onAbsent) => {
    const keyed = list.map((symbol) => ({ symbol, path: `setupEvidence/${snapshotIdOf({ session: sess, symbol, ruleSet })}` }));
    const listed = [];
    for (let i = 0; i < keyed.length; i += BATCH) {
      const batch = keyed.slice(i, i + BATCH);
      let snaps;
      try {
        snaps = await reader.getAll(batch.map((k) => k.path), RECORD_FIELDS);
      } catch (err) {
        R.readFailed += batch.length;
        const c = errorClassOf(err);
        R.errors[c] = (R.errors[c] || 0) + 1;
        continue;
      }
      batch.forEach((k, j) => {
        const snap = snaps[j];
        if (!snap || !snap.exists) { onAbsent(k.symbol); return; }
        const d = snap.data ?? {};
        if (d.schemaVersion !== STORE_SNAPSHOT_SCHEMA_VERSION || d.key?.session !== sess || d.key?.symbol !== k.symbol || (d.status !== 'ok' && d.status !== 'refused')) {
          R.unreadable += 1;
          return;
        }
        if (levelsApply({ verdict: d.entry?.verdict, patternsSatisfied: d.entry?.patternsSatisfied })) listed.push(k.symbol);
      });
    }
    return listed;
  };
  const missing = [];
  R.names = await pass(s, order, before ? (symbol) => missing.push(symbol) : () => { R.absent += 1; });
  if (before && missing.length) R.behind = await pass(before, missing, () => { R.absent += 1; });
  return R;
}

/** The plain-text list: the session, the tickers (`*` where the session before's record is the one shown), their count, and what could not be read. */
export function renderText(R) {
  const errs = Object.keys(R.errors).length ? Object.entries(R.errors).sort().map(([k, n]) => `${k} ${n}`).join(', ') : 'none';
  const behind = R.behind ?? [];
  const all = [...R.names, ...behind.map((t) => `${t}*`)].sort();
  return [
    `Pullback and Resume, valid — session ${R.session}: ${all.length} of ${R.universe} ranked stocks`,
    all.length ? all.join(' ') : '(none)',
    ...(behind.length ? [`* the session before's record (${R.before}): session ${R.session} has none for it yet, and the Chart view shows that one`] : []),
    `Not counted: no record ${R.absent}; unreadable ${R.unreadable}; read failed ${R.readFailed} (errors: ${errs})`,
  ].join('\n');
}

export function parseArgs(argv) {
  const out = { session: undefined };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--session') out.session = argv[++i];
    else throw new Error('pullbacks: unknown argument (use --session YYYY-MM-DD)');
  }
  return out;
}

export const fatalLine = (err) => `pullbacks failed: ${errorClassOf(err)}`;

/** The session before a session, by the read route's own rule (setup-read.js sessionBefore); null where the calendar cannot say. Pure. */
export function sessionBeforeOf(session) {
  // Noon UTC on a session's own date is before its close, so the last completed session then is the one before it.
  const prior = lastCompletedSessionAt(Date.parse(`${session}T12:00:00Z`));
  return prior.ok && prior.session < session ? prior.session : null;
}

/** Every output channel goes through here. */
export async function listMain({ argv, reader, log = console.log, nowMs }) {
  const args = parseArgs(argv);
  const R = await listPullbackNames(reader, { session: args.session, ...(nowMs === undefined ? {} : { nowMs }) });
  log(renderText(R));
  return R;
}

async function main() {
  await import('./loadLocalEnv.js');
  const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
  await listMain({ argv: process.argv.slice(2), reader: restrictedReader(getFirebaseAdmin()) });
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) main().catch((err) => { console.error(fatalLine(err)); process.exit(1); });
