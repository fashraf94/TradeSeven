// scripts/experiments/directions-paper-test/lib.mjs
//
// The Directions paper test (experiment prompt of 2 Dec 2026) — SHARED HELPERS. No Firestore handle, no network.
//   writeVerbGrep   every script runs it first: no file in this folder holds a Firestore write verb as a call, and only
//                   run.mjs imports the Admin SDK (a lexical check; readOnlyDb below is the structural guard)
//   readOnlyDb      the only Firestore surface the reads see: collection / doc / where / orderBy / limit / select / get /
//                   count().get(). Any other method is absent, so calling it throws; snapshots come back wrapped
//                   (since the review: the run itself got the SDK's own snapshots, see readOnlyDb)
//   costCapped      the cap on model calls (prompt §1 rule 6): 60 calls and 3 US dollars. Before each call it RESERVES
//                   the most that call can cost; a call that would take spend past the cap is refused and never sent.
//                   A call with no readable usage is charged its whole reservation. One attempt; no retry, AT THIS
//                   LAYER: the model SDK beneath the desk's transport keeps its own default retries (review C2)
//   runFolder       the git-ignored output folder; the run stops if git does not ignore it
//   closeWindowOpen the run is refused from 3:15 pm to 5 pm Central on a trading day
//   scrubberOf      every id read is replaced by a label before any file is written, then the text is scanned

import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { priceUsage } from '../../../api/_utils/modelPriceTable.js';
import {
  PRACTICE_FIELD_AGENT_MODEL, AGENT_TOOL_OVERHEAD_TOKENS, AGENT_MAX_OUTPUT_TOKENS,
} from '../../../api/_utils/practiceField/agentConfig.js';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const MAIN_ENV = 'C:/Users/fashr/portfolio-duel/.env.local';
export const LABELS_DUMP = 'C:/Users/fashr/Documents/FantasyTrades/reads-raw-archive/cockpit-live-week1-read-d5abe2/reads-raw/cockpit-week1/cockpit-week1-raw.json';
export const CAP_CALLS = 60;
export const CAP_USD = 3;

/**
 * The account-id shape the replay export scans for (trader-game-replay/exportReplay.mjs:54 UID_SHAPE), restated because
 * that file opens with a hashbang, which vitest cannot import. directions.test.js pins the two sources equal.
 */
export const UID_SHAPE = /(?<![A-Za-z0-9])[A-Za-z0-9]{28}(?![A-Za-z0-9])/g;

export function die(msg) {
  console.error(`\nFATAL: ${msg}`);
  process.exit(1);
}

const WRITE_VERB_RE = /\.(set|update|create|delete|add|commit|batch|runTransaction|bulkWriter|recursiveDelete)\s*\(/g;
const ADMIN_SDK_RE = /['"`]firebase-admin/;

/** Prompt §1 rule 4: the folder's own .mjs files carry no write verb as a call; only run.mjs imports the Admin SDK. */
export function writeVerbGrep(dir = HERE) {
  const files = readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort();
  const hits = [];
  for (const file of files) {
    const text = readFileSync(path.join(dir, file), 'utf8');
    for (const m of text.matchAll(WRITE_VERB_RE)) hits.push(`${file}: write verb ${m[0]}`);
    if (file !== 'run.mjs' && ADMIN_SDK_RE.test(text)) hits.push(`${file}: imports the Admin SDK`);
  }
  return { files, hits };
}

/**
 * The only Firestore surface the reads are handed. Absent methods (every write) throw when called. Snapshots come back
 * wrapped (id, exists, data; docs, size, empty), never the SDK's own objects, whose `.ref` and `.firestore` reach every
 * write. Added after the run (review C1): the run's snapshots were the SDK's own; no code it ran touched `.ref`.
 */
export function readOnlyDb(db, tally = {}) {
  const seen = (pat) => { tally[pat] = (tally[pat] || 0) + 1; };
  const docSnap = (s) => Object.freeze({ id: s.id, exists: s.exists, data: () => s.data() });
  const querySnap = (s) => Object.freeze({ docs: Object.freeze(s.docs.map(docSnap)), size: s.size, empty: s.empty });
  const query = (q, pat) => ({
    where: (...a) => query(q.where(...a), pat),
    orderBy: (...a) => query(q.orderBy(...a), pat),
    limit: (n) => query(q.limit(n), pat),
    select: (...f) => query(q.select(...f), pat),
    get: () => { seen(`${pat} (query)`); return q.get().then(querySnap); },
    count: () => ({ get: () => { seen(`${pat} (count)`); return q.count().get().then((s) => Object.freeze({ data: () => s.data() })); } }),
  });
  const docOf = (d, pat) => ({ id: d.id, get: () => { seen(pat); return d.get().then(docSnap); }, collection: (name) => collectionOf(d.collection(name), `${pat}/${name}`) });
  const collectionOf = (c, pat) => ({ ...query(c, pat), id: c.id, doc: (id) => docOf(c.doc(id), `${pat}/{id}`) });
  return Object.freeze({ collection: (name) => collectionOf(db.collection(name), name) });
}

/** The most one request can cost: every byte at most one token, the tool allowance, and `max_tokens` of output. */
export function worstCaseUsd(content) {
  const bytes = Buffer.byteLength(JSON.stringify({ system: content.system, messages: content.messages, tools: content.tools }), 'utf8');
  const priced = priceUsage(PRACTICE_FIELD_AGENT_MODEL, { input_tokens: bytes + AGENT_TOOL_OVERHEAD_TOKENS, output_tokens: AGENT_MAX_OUTPUT_TOKENS });
  return { bytes, usd: priced.estUsd };
}

const readable = (u) => u !== null && typeof u === 'object' && Number.isInteger(u.input_tokens) && u.input_tokens > 0 && Number.isInteger(u.output_tokens);

/**
 * The capped caller. `transport(content)` returns the raw response or throws. Each call: refuse if the next would pass
 * either cap (counting every open reservation), else reserve its worst case, call once, settle at the priced usage.
 */
export function costCapped(transport, { capCalls = CAP_CALLS, capUsd = CAP_USD } = {}) {
  const state = { calls: 0, refused: 0, failed: 0, spentUsd: 0, reservedUsd: 0, inputTokens: 0, outputTokens: 0, unpriced: 0, log: [] };
  async function call(label, content) {
    const worst = worstCaseUsd(content);
    if (state.calls + 1 > capCalls || state.spentUsd + state.reservedUsd + worst.usd > capUsd) {
      state.refused += 1;
      state.log.push({ label, outcome: 'refused_by_cap', worstUsd: worst.usd });
      return { refused: true };
    }
    state.calls += 1;
    state.reservedUsd += worst.usd;
    const startedAt = Date.now();
    let response = null;
    let error = null;
    try { response = await transport(content); } catch (err) { error = err; }
    state.reservedUsd -= worst.usd;
    const usage = response && readable(response.usage) ? response.usage : null;
    const usd = usage ? priceUsage(PRACTICE_FIELD_AGENT_MODEL, usage).estUsd : worst.usd;
    if (!usage) state.unpriced += 1;
    if (error) state.failed += 1;
    state.spentUsd += usd;
    state.inputTokens += usage?.input_tokens ?? 0;
    state.outputTokens += usage?.output_tokens ?? 0;
    state.log.push({
      label, outcome: error ? 'transport_error' : 'answered', usd, worstUsd: worst.usd, inputBytes: worst.bytes, ms: Date.now() - startedAt,
      inputTokens: usage?.input_tokens ?? null, outputTokens: usage?.output_tokens ?? null, stopReason: response?.stop_reason ?? null,
      error: error ? String(error.status ?? error.code ?? error.name ?? 'error').slice(0, 40) : null,
    });
    return { response, error };
  }
  return { call, state };
}

/** The run's output folder, under the git-ignored scripts/output/. Stops when git would not ignore it. */
export function runFolder(run) {
  const rel = `scripts/output/directions-paper-test/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/PLANS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Prompt §1 rule 8: true from 3:15 pm to 5 pm Central on a trading day (the close window). */
export function closeWindowOpen(at = new Date()) {
  const part = (tz, opts) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, ...opts }).format(at);
  const etDate = part('America/New_York', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const [h, m] = part('America/Chicago', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
  const minutes = h * 60 + m;
  return getSessionForDate(etDate)?.isTradingDay === true && minutes >= 15 * 60 + 15 && minutes < 17 * 60;
}

/** Ids → labels. `pairs` is [[id, label], …]; ids shorter than 8 characters are ignored. */
export function scrubberOf(pairs) {
  const list = pairs.filter(([id]) => typeof id === 'string' && id.length >= 8).sort((a, b) => b[0].length - a[0].length);
  const scrub = (text) => list.reduce((t, [id, label]) => t.split(id).join(label), text);
  const leaks = (text) => ({ ids: list.filter(([id]) => text.includes(id)).length, shaped: (text.match(UID_SHAPE) || []).length });
  return { scrub, leaks };
}

/** The .env file's keys, parsed in place. Values are never printed. */
export function parseEnv(file) {
  const out = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
