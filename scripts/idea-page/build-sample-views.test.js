// @vitest-environment node
//
// scripts/idea-page/build-sample-views.test.js
//
// THE IDEA'S PAGE, slice I1 — the twelve sample files and their builder. The build prompt's test rows 8 (the files are
// canonical) and 9 (the samples are invented) live here, beside the one file of the slice that may read api/, with
// the builder's command: --check, --write, and the usage line for anything else.
//
// Plain words only in this file (spec RP-16).

import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STOCKS } from '../../src/data/assets.js';
import { PRACTICE_FIELD_FUNDS } from '../../src/data/practiceFieldFunds.js';
import { buildSampleViews, houseSymbols, main, FIXTURES_DIR, USAGE } from './build-sample-views.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BUILDER = path.join(HERE, 'build-sample-views.mjs');
const SAMPLES = buildSampleViews();
const SAMPLE_FILE = /^ideaView\.\d{2}\..+\.json$/;

/** Every string a value holds, keys aside. */
function stringsOf(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const x of value) stringsOf(x, out);
  else if (value !== null && typeof value === 'object') for (const x of Object.values(value)) stringsOf(x, out);
  return out;
}
/** Every field name a value holds, at any depth. */
function keysOf(value, out = []) {
  if (Array.isArray(value)) for (const x of value) keysOf(x, out);
  else if (value !== null && typeof value === 'object') for (const [k, x] of Object.entries(value)) { out.push(k); keysOf(x, out); }
  return out;
}

/** A disk in memory: `files` maps a file name in the samples' folder to its bytes. Records every call. */
function memoryDisk(files) {
  const calls = { list: 0, read: [], write: [], log: [], error: [] };
  const io = {
    list: () => { calls.list += 1; return Object.keys(files); },
    read: (file) => {
      calls.read.push(file);
      const name = path.basename(file);
      if (!(name in files)) throw new Error(`no file ${name}`);
      return files[name];
    },
    write: (file, text) => { calls.write.push([file, text]); },
    log: (line) => { calls.log.push(line); },
    error: (line) => { calls.error.push(line); },
  };
  return { io, calls };
}
const goodDisk = () => Object.fromEntries(SAMPLES.map((s) => [s.file, Buffer.from(s.text, 'utf8')]));

// ── ROW 8 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Appendix A's fields, in its order: the order of every sample's keys. */
const APPENDIX_A_ORDER = [
  'version', 'state', 'slot', 'place', 'slotLabel', 'desk', 'deskName', 'kind', 'subject', 'namesText', 'source',
  'thesis', 'soFar', 'shakesLive', 'held', 'chart', 'pins', 'pinsLegend', 'morePins', 'noPins', 'nights', 'nightLabels',
  'names', 'foot',
];

describe('row 8: the files are canonical', () => {
  it('the builder makes twelve samples, numbered 01 to 12, and the folder holds exactly those', () => {
    expect(SAMPLES.map((s) => s.file.slice(9, 11))).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    expect(readdirSync(FIXTURES_DIR).filter((f) => SAMPLE_FILE.test(f)).sort()).toEqual(SAMPLES.map((s) => s.file));
  });
  it.each(SAMPLES.map((s) => [s.file, s]))('%s equals the builder\'s output byte for byte', (file, s) => {
    const bytes = readFileSync(path.join(FIXTURES_DIR, file));
    expect(bytes.equals(Buffer.from(s.text, 'utf8'))).toBe(true);
  });
  it.each(SAMPLES.map((s) => [s.file]))('%s holds no carriage return and ends with exactly one line feed', (file) => {
    const bytes = readFileSync(path.join(FIXTURES_DIR, file));
    expect(bytes.includes(0x0d)).toBe(false);
    expect(bytes[bytes.length - 1]).toBe(0x0a);
    expect(bytes[bytes.length - 2]).not.toBe(0x0a);
  });
  it.each(SAMPLES.map((s) => [s.file, s]))('%s is the one form: two spaces, UTF-8, keys in Appendix A\'s order', (file, s) => {
    const bytes = readFileSync(path.join(FIXTURES_DIR, file));
    expect(Buffer.from(bytes.toString('utf8'), 'utf8').equals(bytes)).toBe(true);
    const view = JSON.parse(bytes.toString('utf8'));
    expect(`${JSON.stringify(view, null, 2)}\n`).toBe(bytes.toString('utf8'));
    expect(view).toEqual(s.view);
    const known = Object.keys(view).filter((k) => APPENDIX_A_ORDER.includes(k));
    expect(known).toEqual(APPENDIX_A_ORDER.filter((k) => known.includes(k)));
  });
  it('sample 12\'s field the page does not know comes last, after every field of Appendix A', () => {
    const keys = Object.keys(SAMPLES[11].view);
    expect(keys[keys.length - 1]).toBe('reviewDoor');
    expect(keys.filter((k) => !APPENDIX_A_ORDER.includes(k))).toEqual(['reviewDoor']);
  });
  it('two builds give the same bytes', () => {
    expect(buildSampleViews().map((s) => s.text)).toEqual(SAMPLES.map((s) => s.text));
  });
});

// ── ROW 9 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const FUNDS = new Set(Object.keys(PRACTICE_FIELD_FUNDS));
const REAL = new Set([...houseSymbols(), ...STOCKS.map((s) => s.symbol), ...FUNDS]);
const SYMBOLS = SAMPLES.flatMap((s) => s.view.names.map((n) => n.symbol));

describe('row 9: the samples are invented', () => {
  it('the lists of real symbols are full (the control)', () => {
    expect(houseSymbols().size).toBeGreaterThan(100);
    expect(STOCKS.length).toBeGreaterThan(10);
    expect(FUNDS.has('XLK')).toBe(true);
    for (const s of STOCKS) expect(REAL.has(s.symbol)).toBe(true);
  });
  it('no sample names a symbol of the house universe, the app\'s stock list or the funds', () => {
    expect(SYMBOLS.length).toBeGreaterThan(20);
    for (const symbol of SYMBOLS) expect(REAL.has(symbol), symbol).toBe(false);
  });
  it('every capital-letter symbol in any line is a sample\'s own name or a sector fund used as a comparison', () => {
    const own = new Set(SYMBOLS);
    for (const s of SAMPLES) {
      for (const line of stringsOf(s.view)) {
        for (const [token] of line.matchAll(/\b[A-Z]{2,5}\b/g)) {
          expect(own.has(token) || FUNDS.has(token), `${s.file}: ${token} in "${line}"`).toBe(true);
        }
      }
    }
  });
  it('no line and no field name looks like a uid, a document id, an address or a link', () => {
    for (const s of SAMPLES) {
      for (const line of [...stringsOf(s.view), ...keysOf(s.view)]) {
        expect(line, s.file).not.toMatch(/[A-Za-z0-9_-]{16,}/);
        expect(line, s.file).not.toMatch(/@|https?:|www\./);
      }
    }
  });
  it('no line names a company of the app\'s stock list', () => {
    const companies = STOCKS.map((s) => s.name.split(' (')[0]);
    expect(companies).toContain('Apple');
    for (const s of SAMPLES) {
      for (const line of stringsOf(s.view)) {
        for (const company of companies) expect(line.includes(company), `${s.file}: ${company} in "${line}"`).toBe(false);
      }
    }
  });
  it('every line written for the samples writes its numbers as digits (spec §5)', () => {
    const WORDS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|dozen|single|half|double|triple|twice|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/i;
    let lines = 0;
    for (const s of SAMPLES) {
      // A name's sentence is the book's own line (RP-4), word for word ("first window"); every other line is checked.
      const view = { ...s.view, names: s.view.names.map((n) => ({ ...n, text: undefined, waitingReason: undefined })) };
      for (const line of stringsOf(view)) { lines += 1; expect(line, s.file).not.toMatch(WORDS); }
    }
    expect(lines).toBeGreaterThan(400);
  });
});

// ── THE COMMAND ─────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the builder\'s command', () => {
  it.each([[[]], [['--bogus']], [['check']], [['--check', '--write']], [['--write', '--check']]])(
    'with %j it prints the usage line, and reads and writes nothing',
    (argv) => {
      const { io, calls } = memoryDisk(goodDisk());
      expect(main(argv, io)).toBe(2);
      expect(calls.error).toEqual([USAGE]);
      expect(calls).toMatchObject({ list: 0, read: [], write: [], log: [] });
    },
  );
  it('--write writes the twelve files into the samples\' folder, and reads nothing', () => {
    const { io, calls } = memoryDisk({});
    expect(main(['--write'], io)).toBe(0);
    expect(calls.write).toEqual(SAMPLES.map((s) => [path.join(FIXTURES_DIR, s.file), s.text]));
    expect(calls.read).toEqual([]);
    expect(calls.error).toEqual([]);
  });
  it('--check passes when every file matches, and writes nothing', () => {
    const { io, calls } = memoryDisk({ ...goodDisk(), 'README.md': Buffer.from('notes') });
    expect(main(['--check'], io)).toBe(0);
    expect(calls.error).toEqual([]);
    expect(calls.write).toEqual([]);
    expect(calls.read).toEqual(SAMPLES.map((s) => path.join(FIXTURES_DIR, s.file)));
  });
  it.each([
    ['a changed byte', (d) => { d[SAMPLES[2].file] = Buffer.from(SAMPLES[2].text.replace('"version": 1', '"version": 2')); }, [`differs: ${SAMPLES[2].file}`]],
    ['line ends turned to CR LF', (d) => { d[SAMPLES[0].file] = Buffer.from(SAMPLES[0].text.replace(/\n/g, '\r\n')); }, [`differs: ${SAMPLES[0].file}`]],
    ['a missing line feed at the end', (d) => { d[SAMPLES[5].file] = Buffer.from(SAMPLES[5].text.slice(0, -1)); }, [`differs: ${SAMPLES[5].file}`]],
    ['a missing file', (d) => { delete d[SAMPLES[11].file]; }, [`missing: ${SAMPLES[11].file}`]],
    ['a sample file it did not make', (d) => { d['ideaView.13.extra.json'] = Buffer.from('{}\n'); }, ['not made here: ideaView.13.extra.json']],
  ])('--check fails with exit 1 on %s', (_why, spoil, errors) => {
    const disk = goodDisk();
    spoil(disk);
    const { io, calls } = memoryDisk(disk);
    expect(main(['--check'], io)).toBe(1);
    expect(calls.error).toEqual(errors);
    expect(calls.write).toEqual([]);
  });
  it('run from the command line: --check exits 0, and anything else exits 2 with the usage line', () => {
    const ok = spawnSync(process.execPath, [BUILDER, '--check'], { encoding: 'utf8' });
    expect(ok.status, ok.stderr).toBe(0);
    expect(ok.stdout.trim()).toBe(`All ${SAMPLES.length} sample views match.`);
    const bad = spawnSync(process.execPath, [BUILDER, '--bogus'], { encoding: 'utf8' });
    expect(bad.status).toBe(2);
    expect(bad.stderr.trim()).toBe(USAGE);
  }, 30000);
});

// ── NO CREDENTIAL, NO NETWORK ───────────────────────────────────────────────────────────────────────────────────────

const CREDENTIAL_NAME = /KEY|SECRET|TOKEN|PASSWORD|CREDENTIAL|PRIVATE|FIREBASE|GOOGLE|EODHD|ANTHROPIC|OPENAI|SERVICE_ACCOUNT/i;

describe('the builder reads no credential and touches no network', () => {
  it('loaded afresh and run, it reads no secret from the environment and makes no request', async () => {
    const env = process.env;
    const realFetch = globalThis.fetch;
    const named = [];
    const fetched = [];
    process.env = new Proxy(env, {
      get(target, key) { if (typeof key === 'string') named.push(key); return Reflect.get(target, key); },
      has(target, key) { if (typeof key === 'string') named.push(key); return Reflect.has(target, key); },
    });
    globalThis.fetch = (...args) => { fetched.push(args); throw new Error('no network in the builder'); };
    try {
      vi.resetModules();
      const fresh = await import('./build-sample-views.mjs');
      const { io } = memoryDisk(goodDisk());
      expect(fresh.main(['--check'], io)).toBe(0);
      expect(fresh.buildSampleViews().map((s) => s.text)).toEqual(SAMPLES.map((s) => s.text));
      // The control: a read in this window is seen.
      void process.env.IDEA_PAGE_PROBE_KEY;
    } finally {
      process.env = env;
      globalThis.fetch = realFetch;
    }
    expect(named).toContain('IDEA_PAGE_PROBE_KEY');
    expect(named.filter((k) => k !== 'IDEA_PAGE_PROBE_KEY' && CREDENTIAL_NAME.test(k))).toEqual([]);
    expect(fetched).toEqual([]);
  }, 30000);
  it('its own source names no environment, request or store', () => {
    const source = readFileSync(BUILDER, 'utf8');
    // Any word env (process.env, a .env file), the process object read by brackets, an env file loader, a request, a
    // store, or a link.
    expect(source).not.toMatch(/\benv\b|\bprocess\s*\[|loadEnvFile|\bfetch\s*\(|node:https?|firebase|firestore|\bhttps?:/i);
    // Every import, wherever it starts: at the start of a line, after a semicolon or after a closing comment mark; and
    // an import that names no binding.
    const start = String.raw`(?:^|;|\*\/)\s*`;
    const imports = [...source.matchAll(new RegExp(`${start}import\\s(?:[^;'"]*?\\bfrom\\s*)?['"]([^'"]+)['"]`, 'gm'))].map((m) => m[1]);
    expect(imports).toEqual([
      'node:fs', 'node:path', 'node:url',
      '../../api/_utils/practiceField/bookView.js',
      '../../api/_utils/practiceField/bookViewCopy.js',
      '../../api/_utils/practiceField/windows.js',
      '../../api/_utils/practiceField/agentConfig.js',
      '../../api/_utils/rankingConfig.js',
    ]);
  });
});
