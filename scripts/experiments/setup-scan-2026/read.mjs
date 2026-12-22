#!/usr/bin/env node
// scripts/experiments/setup-scan-2026/read.mjs
//
// Beta task 5.2, session 2, THE RUN STOP. Hand-run. Without --go it prints what it would read and reads nothing: it
// opens no database. With --go it makes the founder's one read: the snapshot of the kept prices and, when
// its count is at or below the limit, the 228's records for the parity count; each into one local file, outside git.
//
//   node scripts/experiments/setup-scan-2026/read.mjs                 the plan: no read
//   node scripts/experiments/setup-scan-2026/read.mjs --go            the one read (only after the founder's typed go)
//   --out=<folder>   where the files go (default: <home>/pd-measurements/setup-scan-2026)
//
// THE CREDENTIALS are read by name from the process's environment, and nothing here opens a settings file. What is printed
// is the project's id and the names of the variables, never another value. A failure prints its class only.
//
// Exit codes: 0 done; 1 a failed read (run the same command again: it asks only for what is missing); 2 bad arguments;
// 4 a variable is missing, or it names another project.

import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { readerOf, saveRead, ReadStop } from './live.mjs';
import { checkScope, CREDENTIAL_NAMES, docsOf, MEASUREMENT_LAST_NIGHT, PARITY_PLAN, PARITY_READ_LIMIT, PARITY_SESSIONS, PROJECT, SNAPSHOT_PLAN } from './source.mjs';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_DB: 4 });
export const DEFAULT_OUT = path.join(homedir(), 'pd-measurements', 'setup-scan-2026');
export const FILES = Object.freeze({ snapshot: 'snapshot.ndjson', parity: 'parity-records.ndjson' });

export function parseArgs(argv) {
  const out = { go: false, out: DEFAULT_OUT };
  for (const [i, a] of argv.entries()) {
    if (a === '--go') out.go = true;
    else if (/^--out=./.test(a)) out.out = path.resolve(a.slice('--out='.length));
    else return { ok: false, error: `unknown argument (argument ${i + 1}; not shown)` };
  }
  return { ok: true, ...out };
}

const n = (x) => x.toLocaleString('en-US');

/** What will be read, as printed at the run stop. */
export function planLines(env, out) {
  const set = env[PROJECT.variable];
  const parity = docsOf(PARITY_PLAN);
  return [
    `project: ${PROJECT.id}, from the variable ${PROJECT.variable} (${set === undefined || set === '' ? 'not set in this environment' : set === PROJECT.id ? 'set, and it names this project' : 'set, and it names ANOTHER project: nothing will be read'})`,
    `the snapshot, through ${MEASUREMENT_LAST_NIGHT}: ${n(docsOf(SNAPSHOT_PLAN))} documents`,
    ...SNAPSHOT_PLAN.map((p) => `  ${p.collection}: ${n(p.ids.length)}`),
    `the parity read: ${n(parity)} documents (${PARITY_PLAN[0].collection}: 228 stocks x ${PARITY_SESSIONS.length} sessions, ${PARITY_SESSIONS[0]} to ${PARITY_SESSIONS[PARITY_SESSIONS.length - 1]})${parity > PARITY_READ_LIMIT ? `: above ${n(PARITY_READ_LIMIT)}, so it is NOT read` : ''}`,
    'a read that breaks off is finished by the same command, under the same go: it asks only for what is not in the file yet, and again for at most the last 100',
    `files: ${out}`,
  ];
}

/** Why the read may not start, or null. Names and never values. */
export function refusalOf(env) {
  const missing = CREDENTIAL_NAMES.filter((k) => typeof env[k] !== 'string' || env[k] === '');
  if (missing.length > 0) return `not set in this environment: ${missing.join(', ')}`;
  if (env[PROJECT.variable] !== PROJECT.id) return `${PROJECT.variable} names another project`;
  if (env.FIRESTORE_EMULATOR_HOST) return 'FIRESTORE_EMULATOR_HOST is set: this would not read the live database';
  return null;
}

/** A failure's class: our own message, or the client's code or name. Never the client's text. */
export const classOf = (err) => (err instanceof ReadStop ? err.message : `failed: ${typeof err?.code === 'number' || /^[A-Z_]{3,40}$/.test(String(err?.code)) ? err.code : /^\w{1,40}$/.test(String(err?.name)) ? err.name : 'unknown'}`);

/** @param {{ argv: string[], env: object, getDb: () => Promise<object>, now: () => Date, say: (line: string) => void }} deps */
export async function main({ argv, env, getDb, now, say }) {
  const args = parseArgs(argv);
  if (!args.ok) { say(args.error); return EXIT.BAD_ARGS; }
  checkScope();
  for (const l of planLines(env, args.out)) say(l);
  if (!args.go) { say('no read was made: this is the plan'); return EXIT.OK; }
  const refusal = refusalOf(env);
  if (refusal) { say(`no read was made: ${refusal}`); return EXIT.NO_DB; }
  const reads = [
    { kind: 'snapshot', plan: SNAPSHOT_PLAN, file: path.join(args.out, FILES.snapshot) },
    ...(docsOf(PARITY_PLAN) <= PARITY_READ_LIMIT ? [{ kind: 'parity', plan: PARITY_PLAN, file: path.join(args.out, FILES.parity) }] : []),
  ].filter((r) => { const held = existsSync(r.file); if (held) say(`${r.kind}: already read, and not read again`); return !held; });
  if (reads.length === 0) return EXIT.OK;
  mkdirSync(args.out, { recursive: true });
  try {
    const db = await getDb();
    for (const { kind, plan, file } of reads) {
      say(`${kind}: reading`);
      const got = await saveRead({ reader: readerOf(db, plan), plan, kind, file, project: PROJECT.id, lastNight: MEASUREMENT_LAST_NIGHT, now, say });
      say(`${kind}: ${n(got.documents)} documents, ${n(got.held)} held, ${n(got.absent)} absent; refused after ${MEASUREMENT_LAST_NIGHT}: ${n(got.refused.bars)} bars, ${n(got.refused.splits)} splits`);
    }
    return EXIT.OK;
  } catch (err) {
    say(classOf(err));
    say(err instanceof ReadStop ? 'what came is kept: leave the files as they are, this needs a look before the command is given again' : 'whatever came is kept: the same command, under the same go, asks only for the rest. If it fails the same way again, leave the files as they are and ask');
    return EXIT.FAILED;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main({
    argv: process.argv.slice(2),
    env: process.env,
    getDb: async () => (await import('../../../api/_utils/firebaseAdmin.js')).getFirebaseAdmin(),
    now: () => new Date(),
    say: (line) => process.stdout.write(`${line}\n`),
  });
}
