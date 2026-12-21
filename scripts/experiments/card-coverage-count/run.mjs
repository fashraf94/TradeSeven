// No default live mode. Invoke from the checkout holding .env.local.
// --go is reserved for the single approved read. --replay is offline.
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import {
  restrictedReader, checkScope, readInputs, readOverlays, loadInputs, storedDates,
} from './source.mjs';
import { proveTrend, count } from './experiment.mjs';
import { render } from './report.mjs';

const folder = new URL('./snapshot.local/', import.meta.url);
const file = name => new URL(name + '.json', folder);
let stage = 'scope';
const cache = {
  save(name, obj) {
    writeFileSync(file(name), JSON.stringify(obj), { flag: 'wx', mode: 0o600 });
    if (name === 'answers') stage = 'split records';
    if (name === 'splits') stage = 'nightly bars';
    if (name === 'rank-' + storedDates.at(-1)) stage = 'quality';
  },
  load: name => JSON.parse(readFileSync(file(name), 'utf8')),
};

export function mode(argv) {
  if (argv.length === 1 && argv[0] === '--go') return 'live';
  if (argv.length === 1 && argv[0] === '--replay') return 'replay';
  return 'stop';
}

export async function afterPrices(data, overlays, log) {
  const proof = proveTrend(data);
  if (proof.differences) {
    log('P8 FAILED_PRECONDITION');
    return null;
  }
  log('P8 matched ' + proof.checked + ' stock-nights. Valid ' + proof.valid + '.');
  return count(data, proof, await overlays());
}

async function main() {
  const run = mode(process.argv.slice(2));
  if (run === 'stop') {
    console.log('Run stop. No read. Await explicit founder go.');
    process.exitCode = 2;
    return;
  }
  checkScope();
  let reader;
  if (run === 'live') {
    stage = 'local configuration';
    const env = parseEnv(readFileSync('.env.local', 'utf8'));
    for (const key of ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']) {
      if (!env[key]) throw new Error('Missing credential');
      process.env[key] = env[key];
    }
    // Process-local SDK transport for this experiment's masked reads.
    process.env.FIRESTORE_PREFER_REST = 'true';
    const { getFirebaseAdmin } = await import('../../../api/_utils/firebaseAdmin.js');
    stage = 'exclusive local snapshot';
    mkdirSync(folder, { mode: 0o700 }); // fail closed if a prior sitting exists
    stage = 'SDK initialization';
    reader = restrictedReader(getFirebaseAdmin());
    stage = 'night metadata';
    await readInputs(reader, cache);
  }
  stage = 'snapshot and P8';
  const result = await afterPrices(loadInputs(cache), async () => {
    stage = 'swing ranks';
    if (reader) await readOverlays(reader, cache);
    stage = 'offline count';
    return { quality: cache.load('quality'), ranksFor: d => storedDates.includes(d) ? cache.load('rank-' + d) : null };
  }, console.log);
  if (!result) {
    process.exitCode = 3;
    return;
  }
  stage = 'local report';
  writeFileSync(new URL('count.md', folder), render(result), { mode: 0o600 });
  console.log('Aggregate report ready in snapshot.local/count.md');
}

// Only emit known status names. Never include exception text or request data.
const rpc = [
  'UNKNOWN', 'CANCELLED', 'UNKNOWN', 'INVALID_ARGUMENT', 'DEADLINE_EXCEEDED',
  'NOT_FOUND', 'ALREADY_EXISTS', 'PERMISSION_DENIED', 'RESOURCE_EXHAUSTED',
  'FAILED_PRECONDITION', 'ABORTED', 'OUT_OF_RANGE', 'UNIMPLEMENTED', 'INTERNAL',
  'UNAVAILABLE', 'DATA_LOSS', 'UNAUTHENTICATED',
];
const http = { 400: 3, 401: 16, 403: 7, 404: 5, 408: 4, 409: 10, 429: 8, 500: 13, 502: 14, 503: 14, 504: 4 };
export function failureClass(error) {
  const code = error?.code ?? error?.status ?? error?.response?.status;
  if (Number.isInteger(code)) return rpc[http[code] ?? code] ?? 'UNKNOWN';
  if (rpc.includes(code) || ['ENOTFOUND', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN',
    'ECONNRESET', 'EEXIST', 'EACCES', 'ENOSPC', 'CERT_HAS_EXPIRED',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE'].includes(code)) return code;
  if (['Night changed', 'File changed', 'File basis changed', 'Incomplete batch',
    'Read outside plan', 'Scope changed', 'Rank identity changed', 'Quality identity changed']
    .includes(error?.message)) return 'FAILED_PRECONDITION';
  return 'UNKNOWN';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(error => {
  console.error(stage + ' ' + failureClass(error));
  process.exitCode = 1;
});
