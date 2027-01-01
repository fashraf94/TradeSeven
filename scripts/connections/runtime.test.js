// scripts/connections/runtime.test.js
//
// Connections, first build: the run's process. The keys are read by name and never shown; a key's value is taken out
// of every text; the run's folder is outside every repository; the earlier real runs' spend is read from their own
// ledgers; one run at a time.

import { afterAll, describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DATABASE_ENV, KEY_NAMES, LEDGER_FILE, LOCK_FILE, MAIN_ROOT, OUT_PARENT, PROXY_ENV, RUN_NAME, SDK_ENV, VENDOR_ADDRESS_WORDS, earlierSpendOf, envFileOf,
  loadKeys, outDirOf, prepareEnv, scrubConsole, scrubKeys, takeRunLock, underTheRunsFolder,
} from './runtime.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const made = [];
const tempDir = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'cn-runtime-test-')); made.push(d); return d; };
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

// made-up values, long enough to be read as a key; none is a real key
const KEYS = Object.freeze({ CLAUDE_API_KEY: 'planted-model-key-0123456789', EXA_API_KEY: 'planted search key/with+signs', EODHD_API_KEY: 'planted.vendor.key.42' });

describe('the three keys', () => {
  it('are these three names, read from the main folder\'s env file', () => {
    expect(KEY_NAMES).toEqual(['CLAUDE_API_KEY', 'EXA_API_KEY', 'EODHD_API_KEY']);
    expect(envFileOf()).toBe(`${MAIN_ROOT}/.env.local`);
    expect(OUT_PARENT).toBe('C:/Users/fashr/pd-connections');
  });

  it('are read by name, and no other line of the file reaches the process', () => {
    const target = {};
    const text = [
      '# a comment',
      'OTHER_SECRET=never-read-0123456789',
      `CLAUDE_API_KEY=${KEYS.CLAUDE_API_KEY}`,
      `export EXA_API_KEY="${KEYS.EXA_API_KEY}"`,
      `  EODHD_API_KEY = '${KEYS.EODHD_API_KEY}'  `,
      'FIREBASE_PRIVATE_KEY=never-read-either',
    ].join('\r\n');
    expect(loadKeys(text, target)).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present', EODHD_API_KEY: 'present' });
    expect(target).toEqual(KEYS);
  });

  it('answer "present" or "missing" and nothing else: an empty value is missing', () => {
    const target = {};
    const status = loadKeys(`CLAUDE_API_KEY=${KEYS.CLAUDE_API_KEY}\nEXA_API_KEY=\nEODHD_API_KEY=""\n`, target);
    expect(status).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'missing', EODHD_API_KEY: 'missing' });
    expect(Object.keys(target)).toEqual(['CLAUDE_API_KEY']);
    for (const word of Object.values(status)) expect(['present', 'missing']).toContain(word);
  });

  it('a dry run reads no file and leaves no key in the process', () => {
    const target = { ...KEYS, PATH: 'kept' };
    const out = prepareEnv(null, target);
    expect(out.keys).toEqual({ CLAUDE_API_KEY: 'not read (dry run)', EXA_API_KEY: 'not read (dry run)', EODHD_API_KEY: 'not read (dry run)' });
    expect(target).toEqual({ PATH: 'kept' });
    expect(out.cleared).toEqual(['CLAUDE_API_KEY', 'EODHD_API_KEY', 'EXA_API_KEY']);
  });

  it('every database, proxy and SDK setting is cleared before a key is read, and a copy of a key the process came with is not kept', () => {
    const target = {
      PATH: 'kept', HOME: 'kept',
      ANTHROPIC_BASE_URL: 'https://elsewhere.example', ANTHROPIC_AUTH_TOKEN: 'x', ANTHROPIC_API_KEY: 'x', ANTHROPIC_LOG: 'debug',
      GOOGLE_APPLICATION_CREDENTIALS: 'x', FIREBASE_PROJECT_ID: 'x', FIRESTORE_EMULATOR_HOST: 'x', GCLOUD_PROJECT: 'x', GOOGLE_CLOUD_PROJECT: 'x',
      HTTPS_PROXY: 'x', http_proxy: 'x', ALL_PROXY: 'x', NODE_EXTRA_CA_CERTS: 'x',
      EXA_API_KEY: 'a-stale-copy-0123456789',
    };
    const out = prepareEnv(`EXA_API_KEY=${KEYS.EXA_API_KEY}\n`, target);
    expect(target).toEqual({ PATH: 'kept', HOME: 'kept', EXA_API_KEY: KEYS.EXA_API_KEY });
    expect(out.keys).toEqual({ CLAUDE_API_KEY: 'missing', EXA_API_KEY: 'present', EODHD_API_KEY: 'missing' });
    for (const name of SDK_ENV) expect(out.cleared).toContain(name);
    expect(DATABASE_ENV.test('FIREBASE_PRIVATE_KEY')).toBe(true);
    expect(PROXY_ENV.test('https_proxy')).toBe(true);
    expect(DATABASE_ENV.test('PATH')).toBe(false);
  });
});

describe('a key\'s value is taken out of every text', () => {
  it('PLANTED: a key\'s value in a printed line is gone, its name in its place', () => {
    const line = `the search answered: your key ${KEYS.EXA_API_KEY} is over its limit; model key ${KEYS.CLAUDE_API_KEY}.`;
    const out = scrubKeys(line, KEYS);
    for (const value of Object.values(KEYS)) expect(out).not.toContain(value);
    expect(out).toBe('the search answered: your key (EXA_API_KEY, taken out) is over its limit; model key (CLAUDE_API_KEY, taken out).');
  });

  it('takes a value out however often it stands, and in the form a web address gives it', () => {
    const encoded = encodeURIComponent(KEYS.EXA_API_KEY);
    expect(encoded).not.toBe(KEYS.EXA_API_KEY);
    const out = scrubKeys(`${KEYS.EXA_API_KEY} ${KEYS.EXA_API_KEY} https://api.exa.ai/search?key=${encoded}`, KEYS);
    expect(out).toBe('(EXA_API_KEY, taken out) (EXA_API_KEY, taken out) https://api.exa.ai/search?key=(EXA_API_KEY, taken out)');
  });

  it('takes the price vendor\'s address out whole, because it carries the key, even where the key is not known', () => {
    const address = 'https://eodhd.com/api/fundamentals/TLN.US?api_token=some-other-value&fmt=json&filter=General,Highlights';
    expect(scrubKeys(`fetch failed for ${address} after 3 tries`, {})).toBe(`fetch failed for ${VENDOR_ADDRESS_WORDS} after 3 tries`);
    expect(scrubKeys('see HTTP://Sub.EODHD.com/x?y=1.', {})).toBe(`see ${VENDOR_ADDRESS_WORDS}`);
    expect(scrubKeys('{"url":"https://eodhd.com/api/a?api_token=q","next":1}', {})).toBe(`{"url":"${VENDOR_ADDRESS_WORDS}","next":1}`);
  });

  it('takes the vendor key\'s setting out of any other address', () => {
    expect(scrubKeys('GET /api/fundamentals/TLN.US?api_token=abcdef&fmt=json', {})).toBe('GET /api/fundamentals/TLN.US?api_token=(taken out)&fmt=json');
    expect(scrubKeys('api-token=abcdef', {})).toBe('api-token=(taken out)');
  });

  it('leaves ordinary text as it is, and a setting too short to be a key blanks nothing', () => {
    const text = 'pair 3/100 chips__memory: row; shown 2 of 8 results; spent by this run $0.0312';
    expect(scrubKeys(text, KEYS)).toBe(text);
    expect(scrubKeys('a row and a rowboat', { CLAUDE_API_KEY: 'row' })).toBe('a row and a rowboat');
    expect(scrubKeys(text, { CLAUDE_API_KEY: undefined })).toBe(text);
  });

  it('PLANTED: while a run is under way every line the process prints passes through it, and the console is put back after', () => {
    const lines = [];
    const fake = { log: (...a) => lines.push(['log', ...a]), info: (...a) => lines.push(['info', ...a]), warn: (...a) => lines.push(['warn', ...a]), error: (...a) => lines.push(['error', ...a]), debug: (...a) => lines.push(['debug', ...a]) };
    const originals = { ...fake };
    const undo = scrubConsole(fake, KEYS);
    fake.log('[Exa] request with %s', KEYS.EXA_API_KEY);
    fake.error(new Error(`refused ${KEYS.CLAUDE_API_KEY}`).message, { url: 'https://eodhd.com/api/x?api_token=1' });
    fake.warn('nothing to take out');
    expect(lines[0]).toEqual(['log', '[Exa] request with (EXA_API_KEY, taken out)']);
    expect(lines[1][0]).toBe('error');
    expect(lines[1][1]).toContain('refused (CLAUDE_API_KEY, taken out)');
    expect(lines[1][1]).toContain(VENDOR_ADDRESS_WORDS);
    expect(lines[1][1]).not.toContain('eodhd.com');
    expect(lines[2]).toEqual(['warn', 'nothing to take out']);
    undo();
    for (const method of Object.keys(originals)) expect(fake[method]).toBe(originals[method]);
  });
});

describe('the run\'s folder', () => {
  it('is the named folder under the runs\' folder, outside every repository', () => {
    const parent = tempDir();
    expect(outDirOf({ name: 'run-1', parent, repoRoot: REPO_ROOT })).toBe(path.resolve(parent, 'run-1').replace(/\\/g, '/'));
    // with no folder named it is the one runs' folder, which is a Windows folder: on the machine the runs are made on
    // it is this one. On any other machine that name is no whole path: the folder would be made under the working
    // folder, and it is refused when that is a repository
    if (process.platform === 'win32') expect(outDirOf({ name: 'run-1', repoRoot: REPO_ROOT })).toBe('C:/Users/fashr/pd-connections/run-1');
    else expect(() => outDirOf({ name: 'run-1', repoRoot: process.cwd() })).toThrow(/outside the repository/);
  });

  it.each([undefined, '', '../run-1', 'a/b', 'a\\b', '.hidden', 'run 1', 'x'.repeat(62)])('refuses the name %j', (name) => {
    expect(() => outDirOf({ name, parent: tempDir(), repoRoot: REPO_ROOT })).toThrow(/CN_OUT must name the run's folder/);
    expect(typeof name === 'string' && RUN_NAME.test(name)).toBe(false);
  });

  it('is refused inside the repository it runs from, inside the main folder, and inside any other repository', () => {
    expect(() => outDirOf({ name: 'run-1', parent: path.join(REPO_ROOT, 'scripts', 'connections'), repoRoot: REPO_ROOT })).toThrow(/outside the repository/);
    expect(() => outDirOf({ name: 'run-1', parent: REPO_ROOT, repoRoot: REPO_ROOT })).toThrow(/outside the repository/);
    expect(() => outDirOf({ name: 'run-1', parent: `${MAIN_ROOT}/runs`, repoRoot: REPO_ROOT })).toThrow(/outside the repository/);
    expect(() => outDirOf({ name: 'run-1', parent: 'c:/users/FASHR/portfolio-duel', repoRoot: null })).toThrow(/outside the repository/);
    const other = tempDir();
    mkdirSync(path.join(other, 'some-repo', '.git'), { recursive: true });
    expect(() => outDirOf({ name: 'run-1', parent: path.join(other, 'some-repo', 'out'), repoRoot: REPO_ROOT })).toThrow(/a repository holds the folder/);
    expect(() => outDirOf({ name: 'run-1', parent: '', repoRoot: REPO_ROOT })).toThrow(/must be named/);
  });

  it('knows a folder made directly under the one runs\' folder from any other', () => {
    expect(underTheRunsFolder('C:/Users/fashr/pd-connections/run-1')).toBe(true);
    expect(underTheRunsFolder('c:\\users\\fashr\\PD-CONNECTIONS\\run-2')).toBe(true);
    expect(underTheRunsFolder('C:/Users/fashr/pd-connections/a/run-1')).toBe(false);
    expect(underTheRunsFolder('C:/Users/fashr/pd-connections-2/run-1')).toBe(false);
    expect(underTheRunsFolder(path.join(tempDir(), 'run-1'))).toBe(false);
  });
});

describe('what the earlier real runs spent', () => {
  const ledgerIn = (parent, name, ledger) => {
    mkdirSync(path.join(parent, name));
    writeFileSync(path.join(parent, name, LEDGER_FILE), typeof ledger === 'string' ? ledger : JSON.stringify(ledger));
  };

  it('is nothing when the runs\' folder is not there yet', () => {
    expect(earlierSpendOf(path.join(tempDir(), 'not-made'))).toEqual({ spentMicros: 0, runs: [], unreadable: [] });
  });

  it('counts every real run: what it spent and what it had set aside for a call in flight; a dry run counts for nothing', () => {
    const parent = tempDir();
    ledgerIn(parent, 'run-1', { mode: 'real', spentMicros: 2_400_000, reservedMicros: 28_000 });
    ledgerIn(parent, 'run-2', { mode: 'real', spentMicros: 310_000, reservedMicros: 0 });
    ledgerIn(parent, 'dry-1', { mode: 'dry', spentMicros: 999_999, reservedMicros: 5 });
    writeFileSync(path.join(parent, LOCK_FILE), '{}'); // a plain file is no run
    expect(earlierSpendOf(parent)).toEqual({
      spentMicros: 2_738_000,
      runs: [{ name: 'dry-1', mode: 'dry', micros: 0 }, { name: 'run-1', mode: 'real', micros: 2_428_000 }, { name: 'run-2', mode: 'real', micros: 310_000 }],
      unreadable: [],
    });
    expect(earlierSpendOf(parent, { except: 'run-1' }).spentMicros).toBe(310_000);
  });

  it('names every folder whose spend cannot be known: no ledger, a broken one, a mode it does not know, a figure that is no whole number', () => {
    const parent = tempDir();
    mkdirSync(path.join(parent, 'a-no-ledger'));
    ledgerIn(parent, 'b-broken', '{ "mode": "real", ');
    ledgerIn(parent, 'c-no-mode', { spentMicros: 5, reservedMicros: 0 });
    ledgerIn(parent, 'd-half-cent', { mode: 'real', spentMicros: 1.5, reservedMicros: 0 });
    ledgerIn(parent, 'e-no-reserve', { mode: 'real', spentMicros: 5 });
    ledgerIn(parent, 'f-negative', { mode: 'real', spentMicros: -5, reservedMicros: 0 });
    ledgerIn(parent, 'g-good', { mode: 'real', spentMicros: 7, reservedMicros: 0 });
    const out = earlierSpendOf(parent);
    expect(out.unreadable).toEqual(['a-no-ledger', 'b-broken', 'c-no-mode', 'd-half-cent', 'e-no-reserve', 'f-negative']);
    expect(out.spentMicros).toBe(7);
  });

  it('never reads through a link: a linked folder is named as not readable', () => {
    const parent = tempDir();
    const elsewhere = tempDir();
    ledgerIn(elsewhere, 'run-9', { mode: 'real', spentMicros: 1, reservedMicros: 0 });
    const link = path.join(parent, 'linked');
    try {
      symlinkSync(path.join(elsewhere, 'run-9'), link, 'junction');
    } catch {
      return; // this machine lets no link be made: nothing to show
    }
    try {
      expect(earlierSpendOf(parent)).toEqual({ spentMicros: 0, runs: [], unreadable: ['linked'] });
    } finally {
      try { unlinkSync(link); } catch { rmdirSync(link); }
    }
  });
});

describe('one run at a time', () => {
  it('a second run cannot take the runs\' folder while the first holds it, and is told who holds it', () => {
    const parent = path.join(tempDir(), 'runs');
    const release = takeRunLock(parent, 'run-1');
    expect(existsSync(path.join(parent, LOCK_FILE))).toBe(true);
    expect(JSON.parse(readFileSync(path.join(parent, LOCK_FILE), 'utf8')).name).toBe('run-1');
    expect(() => takeRunLock(parent, 'run-2')).toThrow(/the run "run-1" holds the runs' folder, so nothing was sent/);
    release();
    expect(existsSync(path.join(parent, LOCK_FILE))).toBe(false);
    const again = takeRunLock(parent, 'run-2');
    again();
  });

  it('gives back only its own lock, and names no holder it cannot read', () => {
    const parent = tempDir();
    const release = takeRunLock(parent, 'run-1');
    writeFileSync(path.join(parent, LOCK_FILE), 'not this run\'s words');
    release(); // not this run's any more: left where it is
    expect(readFileSync(path.join(parent, LOCK_FILE), 'utf8')).toBe('not this run\'s words');
    expect(() => takeRunLock(parent, 'run-3')).toThrow(/a run whose name cannot be read holds the runs' folder/);
    writeFileSync(path.join(parent, LOCK_FILE), JSON.stringify({ name: 'a name\nwith a line of its own' }));
    expect(() => takeRunLock(parent, 'run-3')).toThrow(/a run whose name cannot be read/);
  });
});

describe('mended after the first review: the keys\' file and the pages', () => {
  it('PLANTED (review M-3): reads a key as an env file writes it: in quotes, with a comment after it, or bare', async () => {
    const { loadKeys, scrubKeys } = await import('./runtime.mjs');
    const target = {};
    const text = [
      'CLAUDE_API_KEY="planted-model-key-0123456789" # the model\'s',
      'EXA_API_KEY=planted-search-key-0123456789   # the search\'s',
      'export EODHD_API_KEY=\'planted.vendor.key.42\'',
    ].join('\n');
    expect(loadKeys(text, target)).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present', EODHD_API_KEY: 'present' });
    expect(target).toEqual({ CLAUDE_API_KEY: 'planted-model-key-0123456789', EXA_API_KEY: 'planted-search-key-0123456789', EODHD_API_KEY: 'planted.vendor.key.42' });
    // so the bare key is what is taken out of a line
    expect(scrubKeys('sent planted-model-key-0123456789 back', target)).toBe('sent (CLAUDE_API_KEY, taken out) back');
    const hashed = {};
    expect(loadKeys('CLAUDE_API_KEY=abc#def-0123456789\nEXA_API_KEY="with # inside 0123456789"\nEODHD_API_KEY=""  # empty', hashed)).toEqual({ CLAUDE_API_KEY: 'present', EXA_API_KEY: 'present', EODHD_API_KEY: 'missing' });
    expect(hashed).toEqual({ CLAUDE_API_KEY: 'abc#def-0123456789', EXA_API_KEY: 'with # inside 0123456789' });
  });

  it('PLANTED (review M-1): takes the keys\' values out of every text of a page, value by value, and leaves its form whole', async () => {
    const { scrubDeep, VENDOR_ADDRESS_WORDS } = await import('./runtime.mjs');
    const keys = { CLAUDE_API_KEY: 'planted-model-key-0123456789' };
    const page = { title: 'see "https://eodhd.com/api/x" here', nested: [{ text: 'use api_token=demo" today', n: 3, none: null, yes: true }], 'planted-model-key-0123456789': 'a key as a field\'s name' };
    const out = scrubDeep(page, keys);
    expect(out).toEqual({ title: `see "${VENDOR_ADDRESS_WORDS}" here`, nested: [{ text: 'use api_token=(taken out)" today', n: 3, none: null, yes: true }], '(CLAUDE_API_KEY, taken out)': 'a key as a field\'s name' });
    expect(JSON.parse(JSON.stringify(out, null, 2))).toEqual(out);
    expect(page.title).toBe('see "https://eodhd.com/api/x" here'); // the value handed in is not changed
  });
});

describe('mended after the second review: the keys', () => {
  it('PLANTED (review NB-4): a key\'s line that holds a comment alone is a missing key', async () => {
    const { loadKeys } = await import('./runtime.mjs');
    for (const line of ['CLAUDE_API_KEY=   # put it here', 'CLAUDE_API_KEY=# put it here', 'CLAUDE_API_KEY=', 'CLAUDE_API_KEY=""  # empty', 'export CLAUDE_API_KEY=\t#x']) {
      const target = {};
      expect(loadKeys(line, target), line).toMatchObject({ CLAUDE_API_KEY: 'missing' });
      expect(target, line).toEqual({});
    }
    // a "#" inside a bare value, with no space before it, is a letter of the key
    const target = {};
    expect(loadKeys('CLAUDE_API_KEY=planted#model-key-0123456789 # the model\'s', target)).toMatchObject({ CLAUDE_API_KEY: 'present' });
    expect(target).toEqual({ CLAUDE_API_KEY: 'planted#model-key-0123456789' });
  });
});
