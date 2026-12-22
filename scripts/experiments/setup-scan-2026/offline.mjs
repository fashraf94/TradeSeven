// scripts/experiments/setup-scan-2026/offline.mjs
//
// Beta task 5.2, session 2, THE LOCAL FILE AS A DATABASE. Task 5.1's own readers (readNightAnswers, readHistories,
// computeNightFacts) take a database; here they are handed one that answers from the saved file and from nothing else, so
// no reader is written twice. A document that was not in the plan throws, and so does a top-level field that is asked for
// by name and was not read: a gap in the file is never taken for an absent bar.
//
// THE PIN AGAIN: a file holding a bar, a split or a night dated after the last night is refused whole.

import { readFileSync } from 'node:fs';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** The dates a list of dated things, or a map from date, holds. */
const datesIn = (v) => (Array.isArray(v) ? v.map((x) => x?.date) : Object.keys(v ?? {}));

function assertPinned({ c, id, data }, lastNight) {
  const dates = [id.slice(0, 10), ...datesIn(data?.bars), ...datesIn(data?.splits), ...datesIn(data?.evidence?.bars)];
  const found = dates.find((d) => DATE_RE.test(d) && d > lastNight);
  if (found) throw new Error(`setup-scan-2026: ${c}/${id} holds ${found}, after ${lastNight}`);
}

/**
 * The file's header and its documents. `wants(collection, id)`: which documents to keep in memory (default all); every
 * line is counted whatever it says, and the count must be the header's and the end line's.
 */
export function loadFile(file, { lastNight, wants = () => true } = {}) {
  const text = readFileSync(file, 'utf8');
  const docs = new Map();
  const planned = new Set();
  let header = null;
  let end = null;
  let count = 0;
  for (let at = 0; at < text.length;) {
    const stop = text.indexOf('\n', at);
    if (stop === -1) throw new Error('setup-scan-2026: the file ends in a torn line');
    if (header === null) header = JSON.parse(text.slice(at, stop));
    else {
      const m = /^\{"c":"([A-Za-z]+)","id":"([^"]+)"/.exec(text.slice(at, Math.min(stop, at + 200)));
      if (!m) {
        end = JSON.parse(text.slice(at, stop));
        if (end.kind !== 'end') throw new Error('setup-scan-2026: a line of the file is neither a document nor its end');
      } else {
        const key = `${m[1]}/${m[2]}`;
        if (end !== null || planned.has(key)) throw new Error(`setup-scan-2026: ${key} is in the file twice, or after its end`);
        planned.add(key);
        count += 1;
        if (wants(m[1], m[2])) {
          const doc = JSON.parse(text.slice(at, stop));
          assertPinned(doc, lastNight);
          docs.set(key, doc.data);
        }
      }
    }
    at = stop + 1;
  }
  if (!header || header.lastNight !== lastNight) throw new Error(`setup-scan-2026: the file was not read through ${lastNight}`);
  if (!end || end.documents !== count || header.documents !== count) throw new Error('setup-scan-2026: the file is not whole');
  return { header, end, docs, planned };
}

/** The file as the database 5.1's readers take: `collection().doc()` and `getAll`, nothing else. */
export function offlineDb({ header, docs, planned }) {
  const fields = new Map(header.plan.map((p) => [p.collection, new Set(p.fields.map((f) => f.split('.')[0]))]));
  const answer = (ref, mask) => {
    const key = `${ref.c}/${ref.id}`;
    if (!docs.has(key)) throw new Error(`setup-scan-2026: ${key} ${planned.has(key) ? 'was not loaded' : 'is not in the file'}`);
    for (const f of mask ?? []) if (!fields.get(ref.c)?.has(f)) throw new Error(`setup-scan-2026: ${ref.c}'s ${f} was not read`);
    const data = docs.get(key);
    return { exists: data !== null, data: () => data };
  };
  return Object.freeze({
    collection: (c) => ({ doc: (id) => ({ c, id }) }),
    async getAll(...args) {
      const options = args.at(-1)?.fieldMask ? args.pop() : null;
      return args.map((ref) => answer(ref, options?.fieldMask));
    },
  });
}
