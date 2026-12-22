// scripts/experiments/setup-scan-2026/live.mjs
//
// Beta task 5.2, session 2, THE ONE READ. readerOf holds the database and can do one thing with it: ask for documents of a
// plan (source.mjs), by id, by the plan's own fields, each at most once. It has no write, and a test holds that.
//
// saveRead writes each document to a local file as it arrives, one line each, an absent one as absent. Nothing read is
// checked while reading: a check that stopped half way would spend the founder's one go. The checks are the loader's
// (offline.mjs), over the file, once every document is in. The one thing done at the door is the pin: a bar or a split
// dated after the last night is refused there, counted, and never written.
//
// A READ BROKEN OFF CAN BE FINISHED. The file is `<name>.partial` until every document is in and the file reads back
// whole; the same command then asks only for the documents that are not in it. What was asked for when it broke, one batch
// at most, is asked for again: it never reached the file. A finished file is never read again.

import { closeSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, truncateSync } from 'node:fs';
import { digestOf, writeAll } from './files.mjs';
import { loadFile } from './offline.mjs';

export const BATCH = 100;

export class ReadStop extends Error {
  constructor(message) {
    super(`setup-scan-2026 read: ${message}`);
    this.name = 'ReadStop';
  }
}

/** The only object that ever holds the database (see the header). */
export function readerOf(db, plan) {
  const allowed = new Map(plan.map((p) => [p.collection, { ids: new Set(p.ids), fields: p.fields }]));
  const given = new Set();
  return Object.freeze({
    async read(collection, ids) {
      const part = allowed.get(collection);
      for (const id of ids) if (!part?.ids.has(id) || given.has(`${collection}/${id}`)) throw new ReadStop(`a document outside the plan was asked for, or one asked for twice (${collection})`);
      if (new Set(ids).size !== ids.length) throw new ReadStop(`a document was asked for twice (${collection})`);
      const docs = await db.getAll(...ids.map((id) => db.collection(collection).doc(id)), { fieldMask: [...part.fields] });
      if (docs.length !== ids.length) throw new ReadStop(`a batch came back short (${collection})`);
      for (const id of ids) given.add(`${collection}/${id}`);
      return docs.map((d, i) => ({ id: ids[i], data: d.exists ? d.data() : null }));
    },
  });
}

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * THE PIN: a document's data with nothing dated after `lastNight`, and what was refused. A stock's yearly document maps
 * date to bar and date to split; a night's splits file lists the splits it states. A key that is no date is left as it is.
 * Never throws.
 */
export function cutAt(data, lastNight) {
  const refused = { bars: 0, splits: 0 };
  if (!isMap(data)) return { data, refused };
  const out = { ...data };
  for (const field of ['bars', 'splits']) {
    const v = out[field];
    if (Array.isArray(v)) out[field] = v.filter((x) => !(DATE_RE.test(x?.date) && x.date > lastNight));
    else if (isMap(v)) out[field] = Object.fromEntries(Object.entries(v).filter(([k]) => !(DATE_RE.test(k) && k > lastNight)));
    else continue;
    refused[field] = Object.keys(v).length - Object.keys(out[field]).length;
  }
  return { data: out, refused };
}

const lineOf = (x) => `${JSON.stringify(x)}\n`;
const partialOf = (file) => `${file}.partial`;

/** The complete lines of a broken-off file; a torn last line is cut off it, and so is an end line, which is written again. */
function resume(partial, header) {
  const text = readFileSync(partial, 'utf8');
  let end = text.lastIndexOf('\n') + 1;
  const last = text.lastIndexOf('\n', end - 2) + 1;
  if (last > 0 && text.startsWith('{"kind":"end"', last)) end = last;
  if (end < text.length) truncateSync(partial, Buffer.byteLength(text.slice(0, end), 'utf8'));
  const lines = text.slice(0, end).split('\n').filter(Boolean).map((l) => JSON.parse(l));
  if (lines.length === 0) return { header: null, docs: [] };
  const [first, ...docs] = lines;
  for (const k of ['kind', 'project', 'lastNight', 'documents', 'plan']) if (JSON.stringify(first[k]) !== JSON.stringify(header[k])) throw new ReadStop(`the broken-off file is of another read (${k})`);
  return { header: first, docs };
}

/**
 * Read a plan into `file`, one line a document: a header, the documents in the plan's order, an end line.
 * @param {{ reader: object, plan: object[], kind: string, file: string, project: string, lastNight: string, now: () => Date, say: (line: string) => void }} a
 * @returns {Promise<{ documents: number, held: number, absent: number, refused: { bars: number, splits: number }, readNow: number }>}
 */
export async function saveRead({ reader, plan, kind, file, project, lastNight, now, say }) {
  if (existsSync(file)) throw new ReadStop(`${file} is there already: a finished read is never made again`);
  const partial = partialOf(file);
  const header = { kind, project, lastNight, documents: plan.reduce((n, p) => n + p.ids.length, 0), startedAt: now().toISOString(), plan: plan.map((p) => ({ collection: p.collection, documents: p.ids.length, fields: p.fields, ids: digestOf(p.ids.join('\n')) })) };
  const before = existsSync(partial) ? resume(partial, header) : { header: null, docs: [] };
  const have = new Set(before.docs.map((d) => `${d.c}/${d.id}`));
  const sum = { documents: header.documents, held: 0, absent: 0, refused: { bars: 0, splits: 0 }, readNow: 0 };
  const count = (d) => { sum[d.data === null ? 'absent' : 'held'] += 1; sum.refused.bars += d.refused?.bars ?? 0; sum.refused.splits += d.refused?.splits ?? 0; };
  before.docs.forEach(count);
  const fd = openSync(partial, 'a');
  try {
    if (!before.header) writeAll(fd, lineOf(header));
    for (const { collection, ids } of plan) {
      const missing = ids.filter((id) => !have.has(`${collection}/${id}`));
      for (let i = 0; i < missing.length; i += BATCH) {
        const docs = await reader.read(collection, missing.slice(i, i + BATCH));
        const lines = docs.map(({ id, data }) => {
          const cut = cutAt(data, lastNight);
          const line = { c: collection, id, data: cut.data, ...(cut.refused.bars + cut.refused.splits > 0 ? { refused: cut.refused } : {}) };
          count(line);
          return lineOf(line);
        });
        writeAll(fd, lines.join(''));
        fsyncSync(fd);
        sum.readNow += docs.length;
      }
      say(`  ${collection}: ${ids.length} documents in the file`);
    }
    writeAll(fd, lineOf({ kind: 'end', documents: sum.documents, held: sum.held, absent: sum.absent, refused: sum.refused, finishedAt: now().toISOString() }));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  try { loadFile(partial, { lastNight }); } catch (err) { throw new ReadStop(`the file does not read back whole, and is kept as ${partial}: ${err.message}`); }
  renameSync(partial, file);
  return sum;
}
