// scripts/experiments/agent-evals/e1-desk-audit/reblind.mjs
//
// E1, the desk audit — THE BLIND PACKET, REBUILT FROM A FINISHED RUN (prompt §8; the founder's Q-5 ruling of 6 Dec 2026:
// "Mask the horizons").
//
//   node reblind.mjs <run name>
//
// Rebuilds a finished run's blind packet from its saved records (records.jsonl) and the nights' tables, which buildWorld
// makes from the saved files, as the run did. It makes no model call and no network request, and it changes no count or
// reading (section 8 sits outside the section 2 to 7 freeze). It applies every mask blind.mjs now applies: slot names
// and, after Q-5, each thesis's own holding period.
//
// It writes blind-packet-masked.md and blind-key-masked.json beside the run's own packet, never over it. It writes them
// only when the rebuilt packet is the run's own apart from the masks: the same ids, records, drafts, names and theses
// in the same order, and the same date and input lines for every entry. Anything else stops it, with nothing written.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorld, PROJECT_ROOT, OUTPUT_REL } from './run.mjs';
import { blindPacketOf } from './blind.mjs';

export const MASKED_PACKET = 'blind-packet-masked.md';
export const MASKED_KEY = 'blind-key-masked.json';

const KEY_FIELDS = ['id', 'label', 'deskKey', 'arm', 'night', 'draw', 'draftIndex', 'slot', 'names', 'thesis'];

/** The packet's entries by id, each without its thesis line: what must not move when only the masks change. */
export function entriesWithoutThesis(markdown) {
  const out = new Map();
  for (const block of String(markdown).replace(/\r\n/g, '\n').split('\n\n')) {
    const m = block.match(/^### (P\d{3})\n/);
    if (m) out.set(m[1], block.split('\n').filter((l) => !l.startsWith('Thesis: ')).join('\n'));
  }
  return out;
}

/** Every way a rebuilt packet differs from the run's own, other than its thesis lines and header. Empty when they agree. */
export function packetDiffs({ runKey, runMarkdown }, rebuilt) {
  const diffs = [];
  if (runKey.length !== rebuilt.key.length) diffs.push(`entries: the run ${runKey.length}, rebuilt ${rebuilt.key.length}`);
  runKey.forEach((k, i) => {
    const r = rebuilt.key[i];
    if (!r) return;
    for (const f of KEY_FIELDS) if (JSON.stringify(k[f]) !== JSON.stringify(r[f])) diffs.push(`${k.id}: ${f}`);
  });
  const was = entriesWithoutThesis(runMarkdown);
  const now = entriesWithoutThesis(rebuilt.markdown);
  if (was.size !== now.size) diffs.push(`packet entries: the run ${was.size}, rebuilt ${now.size}`);
  for (const [id, block] of was) if (now.get(id) !== block) diffs.push(`${id}: date or input lines`);
  return diffs;
}

/** Rebuild from a run folder's files and a world; returns the packet and its differences from the run's own. */
export function reblind(runDir, world) {
  const records = readFileSync(path.join(runDir, 'records.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const order = new Map(world.calls.map((c, i) => [c.label, i]));
  records.sort((a, b) => order.get(a.label) - order.get(b.label));
  const rebuilt = blindPacketOf(records, world.tables);
  const runKey = JSON.parse(readFileSync(path.join(runDir, 'blind-key.json'), 'utf8')).key;
  const runMarkdown = readFileSync(path.join(runDir, 'blind-packet.md'), 'utf8');
  return { rebuilt, diffs: packetDiffs({ runKey, runMarkdown }, rebuilt) };
}

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }

function main() {
  const name = process.argv[2];
  if (!name || process.argv.length !== 3 || !/^[\w.-]+$/.test(name)) die('usage: node reblind.mjs <run name>');
  const runDir = path.join(PROJECT_ROOT, OUTPUT_REL, name);
  for (const f of ['records.jsonl', 'blind-packet.md', 'blind-key.json']) if (!existsSync(path.join(runDir, f))) die(`${name} has no ${f}`);
  for (const f of [MASKED_PACKET, MASKED_KEY]) if (existsSync(path.join(runDir, f))) die(`${name}/${f} exists already: nothing is written over it`);
  console.log('building the nights\' tables from the saved files …');
  const { rebuilt, diffs } = reblind(runDir, buildWorld());
  if (diffs.length) die(`the rebuilt packet is not the run's own (${diffs.length}): ${diffs.slice(0, 5).join('; ')}`);
  writeFileSync(path.join(runDir, MASKED_PACKET), rebuilt.markdown);
  writeFileSync(path.join(runDir, MASKED_KEY), `${JSON.stringify({ note: 'Maps each blind-packet id back (the masked packet; the same ids as the run\'s own). Kept apart from the packet.', counts: rebuilt.counts, key: rebuilt.key }, null, 1)}\n`);
  const sum = (f) => rebuilt.key.reduce((s, k) => s + (k[f] ?? 0), 0);
  console.log(`written: ${MASKED_PACKET}, ${MASKED_KEY} (${rebuilt.key.length} entries; slot words masked ${sum('slotWordsMasked')}, holding periods masked ${sum('horizonWordsMasked')})`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
