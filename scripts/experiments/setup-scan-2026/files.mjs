// scripts/experiments/setup-scan-2026/files.mjs
//
// Beta task 5.2, session 2, two things done to a local file by the read and by the run alike.

import { createHash } from 'node:crypto';
import { createReadStream, statSync, writeSync } from 'node:fs';

/** All of a text or a buffer, however many writes it takes: one write may take only part of it and say so by its count. */
export function writeAll(fd, what, write = writeSync) {
  const buffer = Buffer.isBuffer(what) ? what : Buffer.from(what, 'utf8');
  for (let at = 0; at < buffer.length;) at += write(fd, buffer, at, buffer.length - at);
}

/** A text's SHA-256. */
export const digestOf = (text) => createHash('sha256').update(text).digest('hex');

/** A file's size and SHA-256, read as a stream: the row file is larger than one string may be. */
export async function hashOf(file) {
  const hash = createHash('sha256');
  for await (const piece of createReadStream(file)) hash.update(piece);
  return { bytes: statSync(file).size, sha256: hash.digest('hex') };
}
