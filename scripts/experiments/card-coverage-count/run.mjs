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
const cache = {
  save: (name, obj) => writeFileSync(file(name), JSON.stringify(obj), { flag: 'wx', mode: 0o600 }),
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
    log('STOP. P8 mismatch at ' + proof.first.symbol + ' on ' + proof.first.day);
    return null;
  }
  log('P8 matched ' + proof.checked + ' stock-nights. Valid ' + proof.valid + '.');
  return count(data, proof, await overlays());
}

let stage = 'scope';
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
    const { getFirebaseAdmin } = await import('../../../api/_utils/firebaseAdmin.js');
    stage = 'exclusive local snapshot';
    mkdirSync(folder, { mode: 0o700 }); // fail closed if a prior sitting exists
    reader = restrictedReader(getFirebaseAdmin());
    stage = 'bar and split read';
    await readInputs(reader, cache);
  }
  stage = 'snapshot and P8';
  const result = await afterPrices(loadInputs(cache), async () => {
    stage = 'ranks and quality';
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

// No exception text, stack, environment, or SDK response reaches stdout.
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(() => {
  console.error('Stopped during ' + stage + '. Do not repeat a live read.');
  process.exitCode = 1;
});
