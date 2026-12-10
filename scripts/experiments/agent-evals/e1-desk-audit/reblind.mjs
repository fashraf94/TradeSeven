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
// It writes blind-packet-masked.md and blind-key-masked.json beside the run's own packet, never over it, and never a
// packet with no holding period masked. It writes them only when the rebuilt packet is, line for line, the run's own
// with two kinds of line rewritten: the header's mask line, and each entry's thesis line, shown from the key's thesis as
// written under the current masks. The key must match the run's field for field and in order. Anything else stops it,
// with nothing written. (Review DQR-1 to DQR-7: the first check compared entries by id without their thesis lines, so it
// could not see a thesis line moved or left unmasked, entries reordered, a block added or an id doubled.)

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorld, PROJECT_ROOT, OUTPUT_REL } from './run.mjs';
import { blindPacketOf, maskSlotWords, maskThesis, PACKET_HEADER } from './blind.mjs';

export const MASKED_PACKET = 'blind-packet-masked.md';
export const MASKED_KEY = 'blind-key-masked.json';

const KEY_FIELDS = ['id', 'label', 'deskKey', 'arm', 'night', 'draw', 'draftIndex', 'slot', 'names', 'thesis'];

/** The header's mask line as the run's own packet printed it, before Q-5: the one header line a run's packet may differ in. */
export const RUN_MASK_LINE = 'Where a thesis named its own position size or horizon, that word is shown as [slot]; ignore it.';

/**
 * The run's packet as the current masks show it, or the reasons it cannot be. Every line is the run's own except the
 * header's mask line and each entry's thesis line, rebuilt from the key's thesis as written. The run's entries must be
 * its key's, in its order, with one thesis line each, where blindPacketOf puts it and as one of the masks shows it.
 */
export function maskedFromRun(runKey, runMarkdown) {
  const problems = [];
  const lines = String(runMarkdown).split('\n');
  const head = PACKET_HEADER.split('\n');
  const last = head.length - 1;
  head.forEach((h, j) => {
    if (!(j === last ? [h, RUN_MASK_LINE].includes(lines[j]) : lines[j] === h)) problems.push(`the run's header line ${j + 1}`);
  });
  const starts = lines.flatMap((l, j) => (l.startsWith('### ') ? [j] : []));
  if (JSON.stringify(starts.map((j) => lines[j].slice(4))) !== JSON.stringify(runKey.map((k) => k.id))) problems.push('the run\'s packet ids are not its key\'s, in order');
  if (lines.filter((l) => l.startsWith('Thesis: ')).length !== runKey.length) problems.push('the run\'s packet has not one thesis line per entry');
  if (problems.length) return { markdown: null, problems };
  const out = [...lines];
  out[last] = head[last];
  runKey.forEach((k, i) => {
    const j = starts[i] + 2;
    const shown = [maskSlotWords(k.thesis).text, maskThesis(k.thesis).text].map((t) => `Thesis: ${JSON.stringify(t)}`);
    if (!shown.includes(lines[j])) problems.push(`${k.id}: the run's thesis line`);
    out[j] = shown[1];
  });
  return problems.length ? { markdown: null, problems } : { markdown: out.join('\n'), problems };
}

/** Every way a rebuilt packet differs from the run's own, other than its thesis lines and its header's mask line. Empty when they agree. */
export function packetDiffs({ runKey, runMarkdown }, rebuilt) {
  const diffs = [];
  if (runKey.length !== rebuilt.key.length) diffs.push(`entries: the run ${runKey.length}, rebuilt ${rebuilt.key.length}`);
  runKey.forEach((k, i) => {
    const r = rebuilt.key[i];
    if (!r) return;
    for (const f of KEY_FIELDS) if (!(f in k) || !(f in r) || JSON.stringify(k[f]) !== JSON.stringify(r[f])) diffs.push(`${k.id}: ${f}`);
  });
  const expected = maskedFromRun(runKey, runMarkdown);
  diffs.push(...expected.problems);
  if (expected.markdown !== null && expected.markdown !== rebuilt.markdown) {
    const was = expected.markdown.split('\n');
    const now = String(rebuilt.markdown).split('\n');
    const j = was.findIndex((l, n) => l !== now[n]);
    diffs.push(`packet line ${(j === -1 ? was.length : j) + 1}`);
  }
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

/** Write the masked packet and its key beside the run's own: never over a file, never a packet with no holding period masked. */
export function writeMasked(runDir, rebuilt) {
  const sum = (f) => rebuilt.key.reduce((s, k) => s + (k[f] ?? 0), 0);
  if (sum('horizonWordsMasked') === 0) throw new Error('no holding period was masked, so the packet would be the run\'s own');
  for (const f of [MASKED_PACKET, MASKED_KEY]) if (existsSync(path.join(runDir, f))) throw new Error(`${f} exists already: nothing is written over it`);
  writeFileSync(path.join(runDir, MASKED_PACKET), rebuilt.markdown, { flag: 'wx' });
  writeFileSync(path.join(runDir, MASKED_KEY), `${JSON.stringify({ note: 'Maps each blind-packet id back (the masked packet; the same ids as the run\'s own). Kept apart from the packet.', counts: rebuilt.counts, key: rebuilt.key }, null, 1)}\n`, { flag: 'wx' });
  return { slotWords: sum('slotWordsMasked'), horizons: sum('horizonWordsMasked') };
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
  let n;
  try { n = writeMasked(runDir, rebuilt); } catch (e) { die(e.message); }
  console.log(`written: ${MASKED_PACKET}, ${MASKED_KEY} (${rebuilt.key.length} entries; slot words masked ${n.slotWords}, holding periods masked ${n.horizons})`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
