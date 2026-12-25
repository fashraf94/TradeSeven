// scripts/export-player-data.shortWrite.test.js
//
// The copy's two files are written whole or the run fails (the review's NC-3). One write to a file may take less than
// it was given (a full disk does it): the writer goes on from where the write stopped, and a write that takes nothing
// fails the run, so a part-written file is never called whole. node's own writeSync is stood in for here, in a temp
// folder; every other file function is node's own. Never the real command.

import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ take: null, calls: 0 }));
vi.mock('node:fs', async (importOriginal) => {
  const real = await importOriginal();
  const writeSync = (fd, bytes, at, length) => {
    state.calls += 1;
    if (state.take === null) return real.writeSync(fd, bytes, at, length);
    const n = state.take(length, state.calls);
    return n > 0 ? real.writeSync(fd, bytes, at, n) : 0;
  };
  return { ...real, default: { ...real.default, writeSync }, writeSync };
});

const { writeCopyFilesIn } = await import('./export-player-data.mjs');

// a text with characters of more than one byte, built here so that no tool can rewrite them on the way to this file
const WIDE = String.fromCodePoint(233, 8212, 128200);
const JSON_TEXT = `{"note":"caf${WIDE} and a longer line of made-up words to cut in many places"}\n`;
const PAGE_TEXT = `a page of made-up words ${WIDE}\nwith two lines\n`;
const bodies = () => ({ json: JSON_TEXT, page: PAGE_TEXT });
const inTemp = (fn) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'player-copy-short-'));
  try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
};
const read = (dir, name) => readFileSync(path.join(dir, name), 'utf8');

beforeEach(() => { state.take = null; state.calls = 0; });

describe('the two files are written whole', () => {
  it('the stand-in is in place: the writer\'s writes go through it', () => inTemp((dir) => {
    writeCopyFilesIn(dir, 'r', 'stem', bodies);
    expect(state.calls).toBe(2);
    expect([read(dir, 'stem.json'), read(dir, 'stem.txt')]).toEqual([JSON_TEXT, PAGE_TEXT]);
  }));

  it.each([
    ['seven bytes at a time', (length) => Math.min(length, 7)],
    ['one byte at a time (every character of more than one byte is cut)', () => 1],
    ['half of what is left each time', (length) => Math.max(1, Math.floor(length / 2))],
  ])('a write that takes less than it was given (%s): the writer goes on, and both files are whole', (_, take) => inTemp((dir) => {
    state.take = take;
    expect(writeCopyFilesIn(dir, 'r', 'stem', bodies)).toEqual({ json: 'r/stem.json', page: 'r/stem.txt' });
    expect(state.calls).toBeGreaterThan(4);
    state.take = null;
    expect(read(dir, 'stem.json')).toBe(JSON_TEXT);
    expect(read(dir, 'stem.txt')).toBe(PAGE_TEXT);
  }));

  it('a write that takes nothing: the run fails, and no file is called whole', () => inTemp((dir) => {
    state.take = (length, call) => (call === 1 ? 10 : 0);
    expect(() => writeCopyFilesIn(dir, 'r', 'stem', bodies)).toThrow('the file could not be written whole');
    // the part-written file is left for the founder to delete (the command's failure line says so); its page was never made
    expect(readdirSync(dir)).toEqual(['stem.json']);
    expect(readFileSync(path.join(dir, 'stem.json')).length).toBe(10);
  }));

  it('a write that fails outright fails the run', () => inTemp((dir) => {
    state.take = () => { throw Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }); };
    expect(() => writeCopyFilesIn(dir, 'r', 'stem', bodies)).toThrow(/ENOSPC/);
  }));
});
