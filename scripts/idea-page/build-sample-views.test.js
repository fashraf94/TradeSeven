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
import { FAILED_CHECK } from '../../api/_utils/practiceField/bookViewCopy.js';
import { buildSampleViews, houseSymbols, main, FIXTURES_DIR, USAGE, NEW_LINES } from './build-sample-views.mjs';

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

/** Appendix A's fields, in its order: the order of every sample's keys. The selling line (IB-6) closes the head. */
const APPENDIX_A_ORDER = [
  'version', 'state', 'slot', 'place', 'slotLabel', 'desk', 'deskName', 'kind', 'subject', 'namesText', 'source',
  'selling', 'thesis', 'soFar', 'shakesLive', 'held', 'chart', 'pins', 'pinsLegend', 'morePins', 'noPins', 'nights',
  'nightLabels', 'names', 'foot',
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
      // A name's sentence and the selling line (IB-6) are the book's own lines (RP-4), word for word ("first window");
      // every other line is checked.
      const view = {
        ...s.view,
        selling: undefined,
        names: s.view.names.map((n) => ({ ...n, text: undefined, waitingReason: undefined })),
      };
      for (const line of stringsOf(view)) { lines += 1; expect(line, s.file).not.toMatch(WORDS); }
    }
    expect(lines).toBeGreaterThan(400);
  });
});

// ── AMENDMENT B: THE REBUILT SAMPLES ────────────────────────────────────────────────────────────────────────────────

const viewOf = (n) => SAMPLES[n - 1].view;
/** IB-1: a line's percent change from one close to another, written as the amendment writes it. */
const changePct = (a, b) => ((1 + b / 100) / (1 + a / 100) - 1) * 100;

describe('Amendment B: the rebuilt samples', () => {
  it('every shake fact gives each line\'s percent change between its two closes, not their difference (IB-1)', () => {
    let shakes = 0;
    let apart = 0;
    for (const { file, view } of SAMPLES) {
      for (const pin of view.pins.filter((p) => p.kind === 'shake')) {
        const at = (i) => view.chart.points.find((p) => p.i === i);
        const [from, to] = [at(pin.from), at(pin.to)];
        const fell = -changePct(from.idea, to.idea);
        const move = changePct(from.context, to.context);
        const [, fellText, word, moveText] = pin.fact.match(/ · fell ([\d.]+)% · [A-Z]+ (fell|rose) ([\d.]+)%$/);
        expect(fellText, file).toBe(fell.toFixed(1));
        expect(word, file).toBe(move < 0 ? 'fell' : 'rose');
        expect(moveText, file).toBe(Math.abs(move).toFixed(1));
        shakes += 1;
        if ((from.idea - to.idea).toFixed(1) !== fellText) apart += 1;
      }
    }
    expect(shakes).toBe(9);
    // The control: on 3 of the 9, the difference of the two points would print another figure.
    expect(apart).toBe(3);
  });
  it('a sale\'s and a delisting\'s pin fact begin with the date of its end, as its night is dated (IB-4)', () => {
    const events = SAMPLES.flatMap(({ view }) => view.pins.filter((p) => p.kind !== 'shake').map((p) => [p, view.nights[p.night]]));
    expect(events.length).toBe(5);
    for (const [pin, night] of events) {
      expect(night.i).toBe(pin.to);
      expect(pin.fact.startsWith(`${night.label} · `), pin.fact).toBe(true);
    }
    expect(viewOf(3).pins[1].fact).toBe('12 Nov · KQZT sold at its line by code');
    expect(viewOf(9).pins[0].fact).toBe('2 Nov · ZVQN delisted · code sells it when a price comes');
    expect(viewOf(11).pins[1].fact).toBe('10 Nov · XQJL closed by its delisting');
  });
  it('every thesis is headed "The thesis, as written", and every chart key names the idea "This idea" (IB-5, IB-6)', () => {
    let charts = 0;
    for (const { file, view } of SAMPLES) {
      expect(view.thesis.label, file).toBe('The thesis, as written');
      if (view.chart !== null) { charts += 1; expect(view.chart.key.idea.label, file).toBe('This idea'); }
    }
    expect(charts).toBe(10);
  });
  it('sample 8 alone, the one selling, sends the selling line the book sends for an Exit that settled (IB-6)', () => {
    expect(SAMPLES.filter((s) => s.view.selling !== undefined).map((s) => s.file)).toEqual(['ideaView.08.selling-and-waiting.json']);
    expect(viewOf(8).state).toBe('selling');
    expect(viewOf(8).selling).toEqual({ word: 'Exit', rest: 'sells at the next session’s first window' });
  });
  it('sample 10 says QPXW closed below its line on the night it first did, and not the night before (IB-27)', () => {
    const v = viewOf(10);
    expect(v.names.find((n) => n.symbol === 'QPXW').state).toBe('line_hit');
    const words = (i) => v.nights.find((n) => n.i === i).call.text;
    expect(words(19)).toContain('QPXW closed below its line');
    expect(words(18)).not.toContain('below its line');
    expect(v.foot.day).toBe(19);
  });
  it('sample 2 says the idea dipped on night 8, the day it fell, and not that its names rose (IB-27)', () => {
    const v = viewOf(2);
    const at = (i) => v.chart.points.find((p) => p.i === i).idea;
    expect(at(8)).toBeLessThan(at(7));
    const words = v.nights.find((n) => n.i === 8).call.text;
    expect(words).toContain('A dip today');
    expect(words).not.toMatch(/\bup\b/);
  });
});

// ── AMENDMENT D: THE REBUILT SAMPLES ────────────────────────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/**
 * A session's date, read from the view itself: the first night at or after the session, stepped back one weekday per
 * session between. The samples' sessions are the weekdays of Oct and Nov 2026, before any holiday.
 */
function sessionDate(view, i) {
  const night = view.nights.find((n) => n.i >= i);
  const [day, month] = night.label.split(' ');
  const date = new Date(Date.UTC(2026, MONTHS.indexOf(month), Number(day)));
  for (let k = night.i; k > i; k -= 1) {
    do date.setUTCDate(date.getUTCDate() - 1); while (date.getUTCDay() === 0 || date.getUTCDay() === 6);
  }
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

describe('Amendment D: the rebuilt samples', () => {
  it('the key is dated "As of" the last final close in samples 5, 8 and 9 alone, after its two figures (IE-1)', () => {
    const dated = {};
    for (const [k, { view }] of SAMPLES.entries()) {
      if (view.chart === null) continue;
      const { points, key } = view.chart;
      if (points[points.length - 1].final) { expect(key, `sample ${k + 1}`).not.toHaveProperty('asOf'); continue; }
      const lastFinal = points.filter((p) => p.final).pop();
      expect(key.asOf, `sample ${k + 1}`).toBe(`As of ${sessionDate(view, lastFinal.i)}`);
      expect(Object.keys(key), `sample ${k + 1}`).toEqual(['idea', 'context', 'asOf']);
      dated[k + 1] = key.asOf;
    }
    expect(dated).toEqual({ 5: 'As of 16 Nov', 8: 'As of 12 Nov', 9: 'As of 30 Oct' });
    // The control on the reading: sample 9's last final close has no night of its own, so its date is stepped back.
    expect(viewOf(9).nights.map((n) => n.i)).not.toContain(9);
  });
  it('the first mark\'s second figure reads "Gap to" its fund, and no line says "Against" (IE-2)', () => {
    const gaps = SAMPLES.filter(({ view }) => view.soFar && view.soFar.against).map(({ view }) => view.soFar.against.label);
    expect(gaps).toEqual(['Gap to XLI', 'Gap to its fixed basket', 'Gap to XLB', 'Gap to XLE', 'Gap to XLK', 'Gap to XLP', 'Gap to XLI']);
    for (const { file, view } of SAMPLES) for (const line of stringsOf(view)) expect(line, file).not.toMatch(/\bAgainst\b/);
  });
  it('a held name above its line reads "above its line", and no distance reads "away" (IE-3)', () => {
    const above = [];
    const below = [];
    for (const { file, view } of SAMPLES) {
      for (const name of view.names) {
        if (!name.distance) continue;
        if (/^\d+\.\d% above its line$/.test(name.distance.text)) above.push(name.distance.text);
        else { expect(name.distance.text, file).toMatch(/^\d+\.\d% below its line$/); below.push(name.distance.text); }
      }
      // A desk's call may say "away" in its own words (sample 1's does); no line of a name says a percent is away.
      for (const line of stringsOf(view.names)) expect(line, file).not.toMatch(/%\s*away\b/);
    }
    expect(above).toHaveLength(13);
    expect(below).toHaveLength(1);
  });
  it('sample 11\'s failed night reads that the desk could not complete that night\'s check, not the book\'s line (IE-4)', () => {
    const failed = SAMPLES.flatMap(({ view }) => view.nights.filter((n) => n.kind === 'failed'));
    expect(failed.map((n) => n.text)).toEqual(['Pellow’s desk could not complete that night’s check.']);
    // The book's sentence, which the hub and the stored note keep, is another line.
    expect(FAILED_CHECK.sentence('Pellow’s desk')).not.toBe(failed[0].text);
    expect(FAILED_CHECK.sentence('Pellow’s desk')).toContain('today');
  });
});

/**
 * Every line `NEW_LINES` can write: its texts at any depth, and each of its lines that takes words, called with each of
 * the probe's values in every place. Those reach each branch of today's lines (a count of 0, 1 or more, a move below
 * 0 or not), and reach past them, small and large, whole and part, either side of 0, so a branch whose edge lies
 * between two of them is read too. No fixed probe passes every edge: a new line whose branch turns on a value the probe
 * does not straddle, or on a word, needs that value here. Each member read is counted, so a walk that passes a member by
 * is seen.
 */
const PROBE = [0, 1, 2, -1, -2, 0.5, -0.5, 7, -7, 100, -100, 1e6, -1e6];
function linesOf(lines) {
  const out = [];
  let members = 0;
  const walk = (value) => {
    if (typeof value === 'string') { members += 1; out.push(value); }
    else if (typeof value === 'function') {
      members += 1;
      for (const v of PROBE) out.push(String(value(...Array.from({ length: value.length }, () => v))));
    } else for (const x of Object.values(value)) walk(x);
  };
  walk(lines);
  return { out, members };
}

describe('Amendment E: the builder\'s apostrophes', () => {
  it('no line of NEW_LINES holds a straight apostrophe: each is the curly ’ (IF-2)', () => {
    const { out, members } = linesOf(NEW_LINES);
    // Every member of NEW_LINES is read: its 22 lines, and the six thesis labels and three legend entries in its two groups.
    expect(members).toBe(Object.keys(NEW_LINES).length - 2 + 6 + 3);
    expect(members).toBe(31);
    for (const line of out) expect(line).not.toContain("'");
    expect(out).toContain('If it doesn’t');
    expect(out).toContain('1 could not complete that night’s check.');
    // The control: a straight apostrophe planted in a text at depth, and in a line that takes words, is seen.
    const planted = (patch) => linesOf({ ...NEW_LINES, ...patch }).out.some((line) => line.includes("'"));
    expect(planted({ thesisParts: { ...NEW_LINES.thesisParts, ifItDoesnt: "If it doesn't" } })).toBe(true);
    expect(planted({ failedNight: (desk) => `${desk} could not complete that night's check.` })).toBe(true);
    expect(planted({ held: (n) => (n === 2 ? "Held through 2 shakes, it's" : NEW_LINES.held(n)) })).toBe(true);
    // A straight apostrophe past an edge of a line's own, a move below -1 or a count of 50 or more, is read too.
    expect(planted({ shakeFact: (r, f, s, move) => (move < -1 ? "fell'" : NEW_LINES.shakeFact(r, f, s, move)) })).toBe(true);
    expect(planted({ held: (n) => (n >= 50 ? "Held through 50 shakes'" : NEW_LINES.held(n)) })).toBe(true);
    expect(planted({})).toBe(false);
  });
  it('the two lines it changed reach the samples, sample 9\'s thesis label and sample 11\'s failed night, and no sample holds a straight apostrophe (IF-2)', () => {
    expect(viewOf(9).thesis.ifItDoesnt.label).toBe('If it doesn’t');
    expect(viewOf(11).nights.filter((n) => n.kind === 'failed').map((n) => n.text)).toEqual(['Pellow’s desk could not complete that night’s check.']);
    for (const { file, view } of SAMPLES) for (const line of stringsOf(view)) expect(line, file).not.toContain("'");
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
  // Amendment C (ID-27): the usage line is stderr's first line. A newer Node may write a warning of its own after it.
  it('run from the command line: --check exits 0, and anything else exits 2 with the usage line first', () => {
    const ok = spawnSync(process.execPath, [BUILDER, '--check'], { encoding: 'utf8' });
    expect(ok.status, ok.stderr).toBe(0);
    expect(ok.stdout.trim()).toBe(`All ${SAMPLES.length} sample views match.`);
    const bad = spawnSync(process.execPath, [BUILDER, '--bogus'], { encoding: 'utf8' });
    expect(bad.status).toBe(2);
    expect(bad.stderr.split(/\r?\n/)[0]).toBe(USAGE);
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
