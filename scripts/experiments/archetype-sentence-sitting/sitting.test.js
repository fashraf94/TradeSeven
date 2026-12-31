// scripts/experiments/archetype-sentence-sitting/sitting.test.js
//
// Beta task 6.1, session 2 — the exam runner's parts, each alone: the pin table, the pack's loader, the money, the
// ledger, one sentence call, and the command's arguments. Made-up rows and made-up sentences only (the sentence folder's
// own fixtures): no pack, no print, no saved prices and no keys file is opened here.

import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CODES, EXAMINED_FAMILIES } from '../../../api/_utils/archetypeSentence/model.js';
import { schemaOf, systemOf, userOf } from '../../../api/_utils/archetypeSentence/prompt.js';
import { NIGHT } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { MADE_UP_LAST_NIGHT, answerOf, cleanSentenceOf, madeUpCasesOf } from './dryPack.mjs';
import { JUDGE_WORDS_VERSION } from './judge.mjs';
import { LEDGER_FILES, answerLineOf, askedLineOf, hasAnyLine, judgeKeyOf, readLedgerOf, seenOf } from './ledger.mjs';
import { CHECKOUT } from './main.mjs';
import { CAP_USD, SENTENCE_ATTEMPTS, SENTENCE_MAX_OUTPUT_TOKENS, SENTENCE_PRICE, judgeCeilingOf, judgeCostOf, mostOf, priceRefusalOf, sentenceCeilingOf, sentenceCostOf, spendOf, usdOf } from './money.mjs';
import { CASE_KEYS, LOAD_REFUSALS, callsOf, canonical, docOf, isFirstCall, loadOf, pinCheckOf, sameVersions, sha256Of, summaryOf, versionsOfLoaded } from './pack.mjs';
import { EXAM_LAST_NIGHT, JUDGES, JUDGE_BAR, PACKS, PACK_CALLS, PACK_MIX, PRACTICE_GO, PRACTICE_JUDGES, PRACTICE_ROWS, RUNNER_FILES, RUNNER_FOLDER, SENTENCE_FILES, SENTENCE_FOLDER, SENTENCE_MODEL, SITTING_PIN, SNAPSHOT, finishGoOf } from './pins.mjs';
import { CALL_TIMEOUT_MS, FAILED_KINDS, SENTENCE_KIND, SHOWN_WITHIN_MS, cameOf, requestOf, sentenceCallOf } from './sentence.mjs';
import { KEY_NAMES, MODES, argsOf, commitOf, folderHashOf, inRepository, isAliveOf, isNetworkPath, keyLineOf, keyOf, nameOf, rootsOf, scrubbedOf, sizeAndHashOf, textHashOf, writing } from './where.mjs';

const TMP = mkdtempSync(path.join(os.tmpdir(), 'archetype-sentence-sitting-test-'));
afterAll(() => { rmSync(TMP, { recursive: true, force: true }); });

const tf1 = () => madeUpCasesOf('tf1');
const dv1 = () => madeUpCasesOf('dv1');
/** A load of made-up cases, whose rows are of the fixture's own made-up night. */
const load = (cases, o = {}) => loadOf(cases, { window: 'exam', lastNight: MADE_UP_LAST_NIGHT, ...o });
const refusedCodes = (cases, o) => load(cases, o).refused.map((r) => `${r.place} ${r.code}`);
const DAY_BEFORE = '2026-12-20';

describe('the pin table', () => {
  it('has four packs, one family each, and each row says what its file\'s name says', () => {
    expect(Object.keys(PACKS)).toEqual(['cases.archetype-sentence-tf1-a.json', 'cases.archetype-sentence-dv1-a.json', 'cases.archetype-sentence-tf1-b.json', 'cases.archetype-sentence-dv1-b.json']);
    for (const [file, row] of Object.entries(PACKS)) {
      const [, family, letter] = /^cases\.archetype-sentence-(tf1|dv1)-([ab])\.json$/.exec(file);
      expect(row.pack).toBe(`archetype-sentence-${family}-${letter}`);
      expect(row.family).toBe(family);
      expect(row.go).toBe(`sitting-${family}-${letter}`);
      expect(Object.keys(row)).toEqual(['pack', 'family', 'go', 'bytes', 'sha256', 'calls']);
    }
  });
  it('THE TABLE IS FILLED, VALUE BY VALUE: every pack\'s size and hash, and every value of the sitting\'s pin; a pack\'s calls are Astra\'s number', () => {
    expect(Object.fromEntries(Object.entries(PACKS).map(([file, row]) => [file, [row.bytes, row.sha256, row.calls]]))).toEqual({
      'cases.archetype-sentence-tf1-a.json': [600669, 'cfc2c20436c71f94864d64da334cc9282ab101726a8553bd61e8d5c66b37f7b6', 112],
      'cases.archetype-sentence-dv1-a.json': [441715, 'd9c3fb5cdd4ff89028fde448350c98633e9b2a3e6f67bd16a686a0642055dbda', 112],
      'cases.archetype-sentence-tf1-b.json': [600500, 'b5c7ebb302a34a573fee079cf89afda5f7ebcaa02e8d05069a69aae1e038940e', 112],
      'cases.archetype-sentence-dv1-b.json': [441580, '998d2036065449808ee156dd3da7cebae36be0f3f66f80ae26d7b5dd88274b6a', 112],
    });
    // 96 different cases for a family, each called once, and 4 of them called five times
    expect(PACK_CALLS).toBe(92 + (4 * 5));
    expect(PACK_CALLS - 96).toBe(4 * 4);
    expect(SITTING_PIN).toEqual({
      packet: 'archetype-sentence-packet/2', checks: 'archetype-sentence-checks/6',
      prompts: { tf1: 'archetype-sentence/1:c8cc14edbed9', dv1: 'archetype-sentence/1:c8970251306f' }, sentenceModel: 'claude-sonnet-5-5',
      judge: 'second', judgeModel: 'openai/gpt-6.2-sol', judgeWords: 'archetype-sentence-judge/1:7b90a7729d94',
      sentenceFolder: '3b52fc7d5e99551c4de5c3b6cc738497e2caed256afc8801b05ab2fae412bf28',
    });
  });
  it('the go names the one thing a command spends: twelve values, no two alike', () => {
    expect(PRACTICE_GO).toEqual({ 1: 'practice-1', 2: 'practice-2', 3: 'practice-3', 4: 'practice-4' });
    const sittings = Object.values(PACKS).map((p) => p.go);
    expect(sittings).toEqual(['sitting-tf1-a', 'sitting-dv1-a', 'sitting-tf1-b', 'sitting-dv1-b']);
    expect(finishGoOf('sitting-tf1-a')).toBe('finish-sitting-tf1-a');
    const all = [...Object.values(PRACTICE_GO), ...sittings, ...sittings.map(finishGoOf)];
    expect([all.length, new Set(all).size]).toEqual([12, 12]);
  });
  it('A ROUND WITH FAMILIES AND COUNTS OF ITS OWN: round 4 alone, the Trend Follower alone, 26 rows, and it names every line code of that family', () => {
    expect(PRACTICE_ROWS).toEqual({ 4: { tf1: { T1: 3, T2: 1, T3: 0, T4: 6, T5: 4, T6: 6, T7: 3, T8: 3, T9: 0 } } });
    expect(Object.keys(PRACTICE_ROWS[4].tf1)).toEqual(Object.keys(CODES.tf1));
    expect(Object.values(PRACTICE_ROWS[4].tf1).reduce((s, n) => s + n, 0)).toBe(26);
    expect([PRACTICE_ROWS, PRACTICE_ROWS[4], PRACTICE_ROWS[4].tf1].every(Object.isFrozen)).toBe(true);
    // every round has its go and its judges, and a round with counts of its own is one of them
    expect(Object.keys(PRACTICE_JUDGES)).toEqual(Object.keys(PRACTICE_GO));
    for (const round of Object.keys(PRACTICE_ROWS)) expect(Object.hasOwn(PRACTICE_GO, round)).toBe(true);
  });
  it('the weights are the exam owner\'s table as ruled on December 28, 2026, by line code, of 32 a family: T9 and D8 carry none', () => {
    expect(PACK_MIX).toEqual({ tf1: { T1: 6, T2: 3, T3: 3, T4: 4, T5: 3, T6: 3, T7: 5, T8: 5 }, dv1: { D1: 9, D2: 3, D4: 10, D3: 3, D5: 2, D6: 2, D7: 3 } });
    const noWeight = { tf1: ['T9'], dv1: ['D8'] };
    for (const family of EXAMINED_FAMILIES) {
      expect(Object.values(PACK_MIX[family]).reduce((s, w) => s + w, 0)).toBe(32);
      // every line code has a weight but the one with no row in the exam's window, and the table holds no other code
      expect([...Object.keys(PACK_MIX[family]), ...noWeight[family]].sort()).toEqual(Object.keys(CODES[family]).sort());
    }
  });
  it('the files of the sentence folder that the pin\'s hash covers are every file of it that is no test', () => {
    const dir = path.join(CHECKOUT, ...SENTENCE_FOLDER.split('/'));
    const own = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.js') && !e.name.endsWith('.test.js')).map((e) => e.name).sort();
    expect([...SENTENCE_FILES].sort()).toEqual(own);
  });
  it('THE FILES OF THE RUNNER\'S OWN FOLDER that the stamp of the code as run covers are every code file of it, its tests too, each once and in the order git lists them', () => {
    // names only, and only a code file's: nothing else that may lie in the folder is named or opened
    const own = readdirSync(path.join(CHECKOUT, ...RUNNER_FOLDER.split('/'))).filter((name) => /\.(?:mjs|js)$/.test(name)).sort();
    expect([...RUNNER_FILES]).toEqual(own);
    expect(own).toContain('sitting.test.js');
    expect([Object.isFrozen(RUNNER_FILES), RUNNER_FILES.length]).toEqual([true, 21]);
  });
  it('two judges of two other families, both confirmed, each with the price it is reserved at and the day its page was read; neither is the sentence\'s model', () => {
    expect(Object.keys(JUDGES)).toEqual(['first', 'second']);
    expect([JUDGES.first.id, JUDGES.first.maker, JUDGES.first.confirmed]).toEqual(['google/gemma-4-26b-a4b-it', 'Google', true]);
    expect([JUDGES.second.id, JUDGES.second.maker, JUDGES.second.confirmed]).toEqual(['openai/gpt-6.2-sol', 'OpenAI', true]);
    // the first at the highest price of its page; the second at its list price, which is also the most a provider of it may ask
    expect([JUDGES.first.reserve, JUDGES.first.readOn]).toEqual([{ inputPerMTok: 0.15, outputPerMTok: 0.6 }, '2026-12-27']);
    expect([JUDGES.second.reserve, JUDGES.second.readOn]).toEqual([{ inputPerMTok: 2, outputPerMTok: 10 }, '2026-12-28']);
    expect([JUDGES.second.temperature, JUDGES.second.reasoningEffort, JUDGES.second.maxOutputTokens]).toEqual([null, 'low', 2000]);
    for (const [name, j] of Object.entries(JUDGES)) {
      expect(j.name).toBe(name);
      expect(/claude|anthropic/i.test(j.id)).toBe(false);
      expect(j.id).not.toBe(SENTENCE_MODEL);
      expect(j.reserve.inputPerMTok > 0 && j.reserve.outputPerMTok > 0 && j.maxOutputTokens > 0).toBe(true);
      expect(typeof j.page === 'string' && Object.isFrozen(j.reserve)).toBe(true);
    }
    expect(/gemma|google/i.test(JUDGES.second.id)).toBe(false);
    expect(PRACTICE_JUDGES).toEqual({ 1: ['first', 'second'], 2: ['first', 'second'], 3: ['first', 'second'], 4: ['second'] });
  });
  it('THE JUDGE\'S WORDS DID NOT MOVE: the version is the one round 3\'s trial was read with, written out here', () => {
    expect(JUDGE_WORDS_VERSION).toBe('archetype-sentence-judge/1:7b90a7729d94');
  });
  it('the judge\'s bar, the exam window\'s last night, the saved prices\' size and hash and the sentence\'s model', () => {
    expect(JUDGE_BAR).toEqual({ planted: 20, clean: 10, caughtAtLeast: 17, cleanFlaggedAtMost: 2, unreadableAtMost: 2 });
    expect(EXAM_LAST_NIGHT).toBe('2026-09-24');
    expect(SNAPSHOT).toEqual({ file: 'snapshot.ndjson', bytes: 110391396, sha256: 'b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c' });
    expect(SENTENCE_MODEL).toBe('claude-sonnet-5-5');
  });
});

describe('the pack\'s loader', () => {
  const bytesOf = (doc) => Buffer.from(JSON.stringify(doc), 'utf8');
  it('reads `cases` and `stamps.versions` of a file and nothing else: any other key is never looked at', () => {
    const cases = tf1();
    const got = docOf(bytesOf({ pack: 'x', sealedBy: 'nobody', answer_key: { never: 'read' }, stamps: { versions: { packet: 'p' }, builtAt: 'whenever', anything: [1] }, cases }));
    expect(got).toEqual({ ok: true, cases, stampVersions: { packet: 'p' } });
  });
  it.each([
    ['text that is no JSON', Buffer.from('{"cases": [', 'utf8'), 'json'],
    ['a list in place of the file\'s object', bytesOf([{ cases: [] }]), 'cases'],
    ['no cases', bytesOf({ stamps: { versions: { packet: 'p' } } }), 'cases'],
    ['an empty list of cases', bytesOf({ cases: [], stamps: { versions: { packet: 'p' } } }), 'cases'],
    ['cases that are no list', bytesOf({ cases: { a001: {} }, stamps: { versions: { packet: 'p' } } }), 'cases'],
    ['no stamps', bytesOf({ cases: [{}] }), 'stamps'],
    ['stamps with no versions', bytesOf({ cases: [{}], stamps: { builtAt: 'x' } }), 'stamps'],
    ['versions that hold nothing', bytesOf({ cases: [{}], stamps: { versions: {} } }), 'stamps'],
  ])('a file is refused whole for %s', (_what, bytes, refused) => {
    expect(docOf(bytes)).toEqual({ ok: false, refused });
  });
  it('loads every made-up case: one line a case by its place, and for each its packet, its code and its versions', () => {
    for (const cases of [tf1(), dv1()]) {
      const got = load(cases);
      expect(got.refused).toEqual([]);
      expect(got.lines).toEqual(cases.map((_, k) => `load ${String(k + 1).padStart(3, '0')}  ok`));
      expect(got.family).toBe(cases[0].family);
      expect(got.loaded.map((c) => c.caseId)).toEqual(cases.map((c) => c.caseId));
      for (const c of got.loaded) expect([typeof c.packet.read.line, c.packet.read.code, c.packet.family]).toEqual(['string', c.code, c.family]);
      expect(versionsOfLoaded(got.loaded)).toEqual(got.loaded[0].versions);
    }
    expect(load(tf1()).loaded[0]).toMatchObject({ place: '001', caseId: 'a001', times: 5, family: 'tf1', code: 'T1', answer: 'found' });
    expect(load(dv1()).loaded.map((c) => c.code)).toEqual(['D1', 'D2', 'D4', 'D5', 'D6', 'D6', 'D7', 'D8', 'D3', 'D3']);
  });
  it('a case\'s place counts on from the cases before it in the run', () => {
    expect(load(tf1().slice(0, 2), { placeFrom: 23 }).lines).toEqual(['load 024  ok', 'load 025  ok']);
  });
  it('a case sets five values, its id and its times, and nothing more', () => {
    expect(CASE_KEYS).toEqual(['caseId', 'times', 'family', 'row', 'cover', 'plan']);
  });
  const third = (change) => { const cases = tf1(); cases[2] = change(cases[2], cases); return cases; };
  it.each([
    ['a case that is nothing', () => null, LOAD_REFUSALS.notACase],
    ['a case that is a text', () => 'a003', LOAD_REFUSALS.notACase],
    ['a case that is a list', (c) => [c], LOAD_REFUSALS.notACase],
    ['one key more', (c) => ({ ...c, sheet: 'health' }), LOAD_REFUSALS.key],
    ['an answer key inside the case', (c) => ({ ...c, expected: 'found' }), LOAD_REFUSALS.key],
    ['an id in capitals', (c) => ({ ...c, caseId: 'A003' }), LOAD_REFUSALS.caseId],
    ['an id two figures long', (c) => ({ ...c, caseId: 'a03' }), LOAD_REFUSALS.caseId],
    ['an id four figures long', (c) => ({ ...c, caseId: 'a0003' }), LOAD_REFUSALS.caseId],
    ['an id with a space after it', (c) => ({ ...c, caseId: 'a003 ' }), LOAD_REFUSALS.caseId],
    ['an id that is a number', (c) => ({ ...c, caseId: 3 }), LOAD_REFUSALS.caseId],
    ['no id', (c) => { const { caseId: _gone, ...rest } = c; return rest; }, LOAD_REFUSALS.caseId],
    ['an id another case has', (c, all) => ({ ...c, caseId: all[0].caseId }), LOAD_REFUSALS.twice],
    ['times 0', (c) => ({ ...c, times: 0 }), LOAD_REFUSALS.times],
    ['times 10', (c) => ({ ...c, times: 10 }), LOAD_REFUSALS.times],
    ['times 1.5', (c) => ({ ...c, times: 1.5 }), LOAD_REFUSALS.times],
    ['times as a text', (c) => ({ ...c, times: '1' }), LOAD_REFUSALS.times],
    ['no times', (c) => { const { times: _gone, ...rest } = c; return rest; }, LOAD_REFUSALS.times],
    ['a family that has had no exam', (c) => ({ ...c, family: 'ct1' }), 'family_not_examined'],
    ['a next check on the night', (c) => ({ ...c, plan: { ...c.plan, nextCheckDate: c.row.session } }), 'next_check_not_after_the_night'],
    ['a cover on the Trend Follower', (c) => ({ ...c, cover: { funds: [], unknown: [] } }), 'input_not_understood'],
    ['a plan with one key more', (c) => ({ ...c, plan: { ...c.plan, health: 'fine' } }), 'input_not_understood'],
    ['no row', (c) => ({ ...c, row: null }), 'input_not_understood'],
  ])('refused, by its place and a code, and the cases beside it still load: %s', (_what, change, code) => {
    const cases = third(change);
    const got = load(cases);
    expect(got.refused).toEqual([{ place: '003', code }]);
    expect(got.lines[2]).toBe(`load 003  REFUSED: ${code}`);
    expect(got.lines.filter((l) => l.endsWith('  ok')).length).toBe(cases.length - 1);
    expect(got.loaded.length).toBe(cases.length - 1);
  });
  it('times 1 and times 9 load: the two ends of what a case may ask for', () => {
    expect(refusedCodes(third((c) => ({ ...c, times: 1 })))).toEqual([]);
    expect(refusedCodes(third((c) => ({ ...c, times: 9 })))).toEqual([]);
  });
  it('ONE FAMILY A PACK: a case of the second family is refused, whichever family stands first', () => {
    expect(refusedCodes([...tf1().slice(0, 3), { ...dv1()[0], caseId: 'a099' }])).toEqual(['004 second_family']);
    expect(refusedCodes([{ ...dv1()[0], caseId: 'a099' }, ...tf1().slice(0, 2)])).toEqual(['002 second_family', '003 second_family']);
  });
  it('THE WALL, from the exam\'s side: a case of a night after the window\'s last night is refused, and one of that night loads', () => {
    expect(NIGHT > EXAM_LAST_NIGHT).toBe(true);
    const cases = tf1().slice(0, 3);
    expect(loadOf(cases).refused.map((r) => r.code)).toEqual(['night_after_the_exam_window', 'night_after_the_exam_window', 'night_after_the_exam_window']);
    expect(loadOf(cases, { window: 'exam' }).loaded).toEqual([]);
    expect(refusedCodes(cases, { lastNight: NIGHT })).toEqual([]);
    expect(refusedCodes(cases, { lastNight: DAY_BEFORE })).toEqual(['001 night_after_the_exam_window', '002 night_after_the_exam_window', '003 night_after_the_exam_window']);
  });
  it('THE WALL, from practice\'s side: a case of the window\'s last night or earlier is refused, and one of the day after loads', () => {
    const cases = tf1().slice(0, 2);
    expect(refusedCodes(cases, { window: 'practice', lastNight: NIGHT })).toEqual(['001 night_inside_the_exam_window', '002 night_inside_the_exam_window']);
    expect(refusedCodes(cases, { window: 'practice', lastNight: DAY_BEFORE })).toEqual([]);
    expect(loadOf(cases, { window: 'practice' }).refused).toEqual([]);
  });
  it('a load is of the exam or of practice, and of nothing else', () => {
    for (const window of ['', 'dry', 'Exam', null]) expect(() => loadOf(tf1(), { window })).toThrow(TypeError);
  });
  it('THE VERSIONS: every case\'s own versions must be the file\'s stamps, at every depth, in any order of keys', () => {
    const cases = tf1().slice(0, 3);
    const own = load(cases).loaded[0].versions;
    const reordered = JSON.parse(JSON.stringify({ scan: Object.fromEntries(Object.entries(own.scan).reverse()), lines: own.lines, read: own.read, packet: own.packet }));
    expect(refusedCodes(cases, { stampVersions: own })).toEqual([]);
    expect(refusedCodes(cases, { stampVersions: reordered })).toEqual([]);
    for (const other of [{ ...own, packet: 'archetype-sentence-packet/0' }, { ...own, lines: `${own.lines}x` }, { ...own, scan: { ...own.scan, listVersion: 'another' } }, { ...own, scan: { ...own.scan, ruleSet: { ...own.scan.ruleSet, setupVersion: 'another' } } }, { ...own, one: 'more' }, { packet: own.packet }]) {
      expect(refusedCodes(cases, { stampVersions: other })).toEqual(['001 versions_not_the_stamps', '002 versions_not_the_stamps', '003 versions_not_the_stamps']);
    }
    expect([sameVersions({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 }), sameVersions({ a: 1 }, { a: '1' }), sameVersions({ a: [1, 2] }, { a: [2, 1] }), sameVersions(null, null), sameVersions('a', 'a')]).toEqual([true, false, false, false, false]);
    expect(canonical({ b: 1, a: { d: null, c: 'x' } })).toBe('{"a":{"c":"x","d":null},"b":1}');
  });
  it('a pack\'s pin: no pin while one value is empty, then the size, then the hash', () => {
    const bytes = Buffer.from('a made-up pack\'s bytes', 'utf8');
    const pin = { pack: 'x', family: 'tf1', go: 'g', bytes: bytes.length, sha256: sha256Of(bytes), calls: 3 };
    expect(pinCheckOf(bytes, pin)).toEqual({ ok: true });
    for (const empty of [{ bytes: null }, { sha256: null }, { calls: null }, { sha256: '' }]) expect(pinCheckOf(bytes, { ...pin, ...empty }).refused).toBe('not_pinned');
    for (const none of [null, undefined, 'pin']) expect(pinCheckOf(bytes, none).refused).toBe('not_pinned');
    expect(pinCheckOf(Buffer.concat([bytes, Buffer.from(' ')]), pin)).toEqual({ ok: false, refused: 'bytes', found: { bytes: bytes.length + 1 } });
    const other = Buffer.from(bytes); other[0] = 0x62;
    expect(pinCheckOf(other, pin)).toEqual({ ok: false, refused: 'sha256', found: { bytes: bytes.length, sha256: sha256Of(other) } });
    // the four real rows are pinned: a made-up string of bytes is refused on its size
    for (const row of Object.values(PACKS)) expect(pinCheckOf(bytes, row)).toEqual({ ok: false, refused: 'bytes', found: { bytes: bytes.length } });
  });
  it('the calls: a case\'s repeats one after the other, each with its id; its first call is the one that ends in .1; and the counts by code, by kind and by times', () => {
    const loaded = load(tf1()).loaded;
    const calls = callsOf(loaded);
    expect(calls.slice(0, 6).map((c) => c.call)).toEqual(['a001.1', 'a001.2', 'a001.3', 'a001.4', 'a001.5', 'a002.1']);
    expect(calls.slice(0, 6).map((c) => c.repeat)).toEqual([1, 2, 3, 4, 5, 1]);
    expect(calls.slice(0, 6).map(isFirstCall)).toEqual([true, false, false, false, false, true]);
    expect(calls.filter(isFirstCall).map((c) => c.caseId)).toEqual(loaded.map((c) => c.caseId));
    for (const c of calls) expect(isFirstCall(c)).toBe(c.call.endsWith('.1'));
    for (const repeat of [0, 2, '1', null, undefined]) expect(isFirstCall({ repeat })).toBe(false);
    expect(calls.length).toBe(22);
    expect(calls[0]).toMatchObject({ caseId: 'a001', place: '001', family: 'tf1', code: 'T1' });
    expect(calls[0].packet).toBe(loaded[0].packet);
    const s = summaryOf(loaded);
    expect([s.cases, s.calls]).toEqual([14, 22]);
    expect(s.byCode).toEqual({ T1: { cases: 1, calls: 5 }, T2: { cases: 2, calls: 2 }, T3: { cases: 2, calls: 2 }, T4: { cases: 1, calls: 1 }, T5: { cases: 3, calls: 3 }, T6: { cases: 2, calls: 2 }, T7: { cases: 1, calls: 5 }, T8: { cases: 1, calls: 1 }, T9: { cases: 1, calls: 1 } });
    expect(s.byTimes).toEqual({ 1: { cases: 12, calls: 12 }, 5: { cases: 2, calls: 10 } });
    expect(s.byAnswer).toEqual({ found: { cases: 6, calls: 10 }, waiting: { cases: 6, calls: 6 }, nothing_yet: { cases: 2, calls: 6 } });
    expect(versionsOfLoaded([])).toBe(null);
  });
  it('the record of a call says whether it is its case\'s first', async () => {
    const loaded = load(tf1()).loaded;
    const calls = callsOf(loaded).slice(0, 6);
    const records = [];
    for (const call of calls) records.push(await sentenceCallOf({ call, turn: async () => ({ ok: true, output: answerOf(call.packet, cleanSentenceOf(call.packet, call.repeat - 1)), usage: { input: 900, output: 60 }, model: SENTENCE_MODEL, attempts: 1, elapsedMs: 1200, costUsd: null, stopReason: 'end_turn' }), now: () => 0 }));
    expect(records.map((r) => [r.call, r.repeat, r.firstCall])).toEqual([['a001.1', 1, true], ['a001.2', 2, false], ['a001.3', 3, false], ['a001.4', 4, false], ['a001.5', 5, false], ['a002.1', 1, true]]);
  });
});
describe('the money', () => {
  it('the caps, the output cap and the sentence model\'s price', () => {
    expect(CAP_USD).toEqual({ sitting: 5, practice: 2 });
    expect([SENTENCE_MAX_OUTPUT_TOKENS, SENTENCE_ATTEMPTS]).toEqual([400, 2]);
    expect(SENTENCE_PRICE).toEqual({ inputPerMTok: 2, outputPerMTok: 10 });
  });
  it('the most a sentence call can cost: its request a token a byte, the output cap, both attempts', () => {
    expect(sentenceCeilingOf({ system: 'abc', user: 'de', schema: {} })).toEqual({ attemptMicro: 4014, callMicro: 8028 });
    const eAcute = String.fromCodePoint(0xe9);
    expect(sentenceCeilingOf({ system: eAcute, user: '', schema: {} }).attemptMicro).toBe(4008);
    const call = callsOf(load(tf1()).loaded)[0];
    const request = requestOf('tf1', call.packet);
    const bytes = Buffer.byteLength(request.system) + Buffer.byteLength(request.user) + Buffer.byteLength(JSON.stringify(request.schema));
    expect(sentenceCeilingOf(request).attemptMicro).toBe((bytes * 2) + 4000);
  });
  it('what a sentence turn cost: its reported tokens, an attempt with none at the most it can cost', () => {
    const ceiling = { attemptMicro: 4014, callMicro: 8028 };
    expect(sentenceCostOf({ attempts: 1, usage: { input: 1000, output: 77 } }, ceiling)).toEqual({ micro: 2770, known: true });
    expect(sentenceCostOf({ attempts: 1, usage: { input: 333, output: 7 } }, ceiling)).toEqual({ micro: 736, known: true });
    expect(sentenceCostOf({ attempts: 2, usage: { input: 1000, output: 77 } }, ceiling)).toEqual({ micro: 2770 + 4014, known: false });
    expect(sentenceCostOf({ attempts: 1, usage: null }, ceiling)).toEqual({ micro: 4014, known: false });
    expect(sentenceCostOf({ attempts: 2, usage: null }, ceiling)).toEqual({ micro: 8028, known: false });
    expect(sentenceCostOf({ attempts: 1, usage: { input: -1, output: 5 } }, ceiling)).toEqual({ micro: 4014, known: false });
    expect(sentenceCostOf({ attempts: 1, usage: { input: 1.5, output: 5 } }, ceiling)).toEqual({ micro: 4014, known: false });
    // a reported usage above the ceiling is what was charged: it is not cut down to the ceiling
    expect(sentenceCostOf({ attempts: 1, usage: { input: 9000, output: 400 } }, ceiling)).toEqual({ micro: 22000, known: true });
  });
  it('the most a judge call can cost, and what one cost: the vendor\'s own number, else its tokens at the reserve, else the most', () => {
    const judge = { maxOutputTokens: 500, reserve: { inputPerMTok: 0.15, outputPerMTok: 0.6 } };
    expect(judgeCeilingOf({ bodyText: 'x'.repeat(1000), judge })).toEqual({ callMicro: 450 });
    expect(judgeCeilingOf({ bodyText: 'x'.repeat(1001), judge })).toEqual({ callMicro: 451 });
    const ceiling = { callMicro: 450 };
    expect(judgeCostOf({ cost: 0.000123, prompt_tokens: 1, completion_tokens: 1 }, ceiling, judge)).toEqual({ micro: 123, known: true });
    expect(judgeCostOf({ cost: 0.07 }, ceiling, judge)).toEqual({ micro: 70000, known: true });
    expect(judgeCostOf({ cost: 0.57 }, ceiling, judge)).toEqual({ micro: 570000, known: true });
    expect(judgeCostOf({ cost: 0.0000004 }, ceiling, judge)).toEqual({ micro: 1, known: true });
    expect(judgeCostOf({ cost: 0 }, ceiling, judge)).toEqual({ micro: 0, known: true });
    expect(judgeCostOf({ prompt_tokens: 1001, completion_tokens: 77 }, ceiling, judge)).toEqual({ micro: 197, known: false });
    for (const usage of [null, undefined, {}, { cost: -1 }, { cost: Number.NaN }, { cost: '0.1' }, { prompt_tokens: 10 }]) expect(judgeCostOf(usage, ceiling, judge)).toEqual({ micro: 450, known: false });
  });
  it('THE CAP: a call may start only when the cap would hold even at the most it can cost', () => {
    const spend = spendOf(0.07);
    expect(spend.capMicro).toBe(70000);
    expect([spend.mayStart(70000), spend.mayStart(70001)]).toEqual([true, false]);
    spend.add(41234);
    expect([spend.micro, spend.calls, spend.usd]).toEqual([41234, 1, 0.041234]);
    expect([spend.mayStart(28766), spend.mayStart(28767)]).toEqual([true, false]);
    spend.add(28766);
    expect([spend.mayStart(0), spend.mayStart(1)]).toEqual([true, false]);
    const carried = spendOf(5, { micro: 4999000, calls: 31 });
    expect([carried.micro, carried.calls, carried.mayStart(1000), carried.mayStart(1001)]).toEqual([4999000, 31, true, false]);
    expect(spendOf(2).capMicro).toBe(2000000);
  });
  it('the most a run can cost: its size limits, and the cap whenever they are above it', () => {
    expect(mostOf({ ceilingsMicro: [8028, 450, 451], capUsd: 5 })).toEqual({ byLimitsUsd: 0.008929, capUsd: 5, mostUsd: 0.008929 });
    expect(mostOf({ ceilingsMicro: [1500000, 1500000], capUsd: 2 })).toEqual({ byLimitsUsd: 3, capUsd: 2, mostUsd: 2 });
    expect(mostOf({ ceilingsMicro: [], capUsd: 2 })).toEqual({ byLimitsUsd: 0, capUsd: 2, mostUsd: 0 });
    expect(usdOf(1234567)).toBe(1.234567);
  });
  it('a price row can be reserved at only when it is two positive numbers', () => {
    expect(priceRefusalOf({ inputPerMTok: 2, outputPerMTok: 10 }, 'x')).toBe(null);
    for (const row of [null, undefined, {}, { inputPerMTok: 2 }, { inputPerMTok: 0, outputPerMTok: 10 }, { inputPerMTok: 2, outputPerMTok: -1 }, { inputPerMTok: '2', outputPerMTok: 10 }]) expect(priceRefusalOf(row, 'the model')).toBe('no price for the model');
  });
});

describe('the ledger', () => {
  const UNSEEN = [0x200b, 0x0a, 0x301].map((cp) => String.fromCodePoint(cp));
  it('a character nobody can see is written as its code, and every other character stays', () => {
    expect(seenOf(`a${UNSEEN[0]}b${UNSEEN[1]}c${UNSEEN[2]}`)).toBe('a\\u{200B}b\\u{000A}c\\u{0301}');
    expect(seenOf('The close is $100.40, 2.8% above.')).toBe('The close is $100.40, 2.8% above.');
    expect(seenOf(`${UNSEEN[0]}${UNSEEN[0]}`)).toBe('\\u{200B}\\u{200B}');
  });
  it('one line before a request and one after it: read back as what was asked, what came, and what the gaps reserve', () => {
    const text = [
      askedLineOf('a001.1', { at: 't1', ceilingMicro: 8000 }), answerLineOf('a001.1', { at: 't2', record: { outcome: 'shown', costMicro: 2770 } }),
      askedLineOf('a001.2', { at: 't3', ceilingMicro: 8100 }),
      askedLineOf('a002.1', { at: 't4', ceilingMicro: 8200 }), answerLineOf('a002.1', { at: 't5', record: { outcome: 'failed', costMicro: 8200 } }),
    ].join('\n');
    const got = readLedgerOf(`${text}\n`);
    expect([...got.asked.keys()]).toEqual(['a001.1', 'a001.2', 'a002.1']);
    expect([...got.answers.keys()]).toEqual(['a001.1', 'a002.1']);
    expect(got.gaps).toEqual(['a001.2']);
    expect([got.spentMicro, got.callsMade, got.torn]).toEqual([2770 + 8100 + 8200, 3, 0]);
    expect([hasAnyLine(got, 'a001.1'), hasAnyLine(got, 'a001.2'), hasAnyLine(got, 'a003.1')]).toEqual([true, true, false]);
  });
  it('a torn line is counted and passed over, and the first line for a key is the one kept', () => {
    const text = [
      askedLineOf('a001.1', { at: 't1', ceilingMicro: 8000 }), '{"k":"answer","key":"a001.1","record":{"outco', 'not json at all', '{"k":"other","key":"a001.1"}', '{"k":"asked"}', '',
      answerLineOf('a001.1', { at: 't2', record: { outcome: 'shown', costMicro: 100 } }), answerLineOf('a001.1', { at: 't3', record: { outcome: 'refused', costMicro: 999 } }),
      askedLineOf('a001.1', { at: 't9', ceilingMicro: 1 }),
    ].join('\n');
    const got = readLedgerOf(text);
    expect(got.torn).toBe(4);
    expect(got.answers.get('a001.1')).toEqual({ outcome: 'shown', costMicro: 100 });
    expect(got.asked.get('a001.1')).toEqual({ at: 't1', ceilingMicro: 8000 });
    expect([got.gaps, got.spentMicro, got.callsMade]).toEqual([[], 100, 1]);
  });
  it('an empty ledger holds nothing, and a judge call\'s key is the sentence call\'s id and the judge\'s row', () => {
    for (const text of ['', '\n\n', null, undefined]) expect(readLedgerOf(text)).toMatchObject({ torn: 0, gaps: [], spentMicro: 0, callsMade: 0 });
    expect(judgeKeyOf('a017.3', 'second')).toBe('a017.3|second');
    expect(LEDGER_FILES).toEqual({ calls: 'calls.jsonl', judge: 'judge.jsonl' });
  });
});

describe('one sentence call', () => {
  const call = callsOf(load(tf1()).loaded)[0];
  const packet = call.packet;
  const good = cleanSentenceOf(packet);
  const usage = { input: 1500, output: 60 };
  /** A made-up turn that answers `turn`, on a made-up clock that moves `ms` on while it runs. */
  const run = async (turn, ms = 1200) => {
    const clock = { ms: 1_000_000 };
    const seen = [];
    const record = await sentenceCallOf({ call, now: () => clock.ms, turn: async (args, about) => { seen.push({ args, about }); clock.ms += ms; if (turn === 'throws') throw new Error('made up'); return turn; } });
    return { record, seen };
  };
  const answered = (sentence) => ({ ok: true, output: answerOf(packet, sentence), usage, model: SENTENCE_MODEL, attempts: 1, elapsedMs: 1200, stopReason: 'end_turn' });
  it('asks with the family\'s own words and shape, the packet as the one message, 400 tokens and 40 seconds', async () => {
    const { seen } = await run(answered(good));
    expect(seen.length).toBe(1);
    const { args, about } = seen[0];
    expect(Object.keys(args).sort()).toEqual(['deadlineAt', 'kind', 'maxOutputTokens', 'schema', 'signal', 'system', 'user']);
    expect([args.kind, args.maxOutputTokens, args.deadlineAt]).toEqual(['step', 400, 1_000_000 + 40_000]);
    expect([args.system, args.user]).toEqual([systemOf('tf1'), userOf(packet)]);
    expect(args.schema).toEqual(schemaOf('tf1'));
    expect(args.signal instanceof AbortSignal).toBe(true);
    expect(about).toEqual({ call: 'a001.1', place: '001', family: 'tf1' });
    expect([SENTENCE_KIND, CALL_TIMEOUT_MS, SHOWN_WITHIN_MS, FAILED_KINDS]).toEqual(['step', 40_000, 8_000, ['deadline', 'model_error']]);
    expect(requestOf('ct1', packet)).toBe(null);
  });
  it('a sentence that passes every check is shown, and its record holds the packet, the answer as it came, the cost and the time', async () => {
    const { record } = await run(answered(good));
    expect(record).toMatchObject({ call: 'a001.1', caseId: 'a001', repeat: 1, place: '001', family: 'tf1', code: 'T1', outcome: 'shown', failed: null, shown: good, refused: [], dropped: [], inTime: true, elapsedMs: 1200, attempts: 1, model: SENTENCE_MODEL, usage, costMicro: 3600, costKnown: true, checksVersion: 'archetype-sentence-checks/6' });
    expect(record.packet).toBe(packet);
    expect(record.came).toEqual({ output: answerOf(packet, good) });
    expect(record.sentenceSeen).toBe(good);
    expect(record.answerSeen).toBe(JSON.stringify(answerOf(packet, good)));
    expect(Object.keys(record.beyond)).toEqual(['numbers', 'dates']);
    expect(record.ceilingMicro).toBe(sentenceCeilingOf(requestOf('tf1', packet)).callMicro);
  });
  it('IN TIME is within 8 seconds: at 8 seconds it is, a millisecond later it is not, and the sentence is shown either way', async () => {
    expect((await run(answered(good), 8_000)).record).toMatchObject({ outcome: 'shown', inTime: true, elapsedMs: 8_000 });
    expect((await run(answered(good), 8_001)).record).toMatchObject({ outcome: 'shown', inTime: false, elapsedMs: 8_001 });
    expect((await run(answered(good), 39_999)).record).toMatchObject({ outcome: 'shown', inTime: false });
  });
  it('the answer\'s own ending is dropped and noted, and a character nobody can see is kept as its code', async () => {
    const dropped = (await run(answered(`${good}"}`))).record;
    expect(dropped).toMatchObject({ outcome: 'shown', shown: good, dropped: ['closers'] });
    const unseen = String.fromCodePoint(0x200b);
    const hidden = (await run(answered(`The close${unseen} is above both averages.`))).record;
    expect(hidden).toMatchObject({ outcome: 'refused', shown: null, inTime: false, beyond: null, sentenceSeen: 'The close\\u{200B} is above both averages.' });
    expect(hidden.refused.map((r) => r.code)).toContain('invisible_character');
    expect(hidden.came.output.sentence.includes(unseen)).toBe(true);
    // THE ANSWER AS THE MODEL WROTE IT, the whole of it and not the sentence alone, with what nobody can see as codes
    expect(hidden.answerSeen).toBe(JSON.stringify(answerOf(packet, 'The close\\u{200B} is above both averages.')).split('\\\\u{').join('\\u{'));
    expect(hidden.answerSeen.includes(unseen)).toBe(false);
    expect(hidden.answerSeen).toContain('The close\\u{200B} is above both averages.');
  });
  it('a call that got no answer keeps no "answer as written": there was none, and the record says so with null', async () => {
    for (const reason of ['aborted', 'model_refusal', 'output_cut_off', 'unparseable_output']) expect((await run({ ok: false, reason, usage, model: SENTENCE_MODEL, attempts: 1, elapsedMs: 1200, stopReason: null })).record.answerSeen).toBe(null);
    expect((await run('throws')).record.answerSeen).toBe(null);
  });
  it.each([
    ['aborted', 'failed', 'deadline', 'deadline'],
    ['model_error_529', 'failed', 'model_error', 'model_error'],
    ['model_error_network', 'failed', 'model_error', 'model_error'],
    ['a_word_this_runner_does_not_know', 'failed', 'model_error', 'model_error'],
    ['model_refusal', 'refused', null, 'model_refusal'],
    ['output_cut_off', 'refused', null, 'output_cut_off'],
    ['unparseable_output', 'refused', null, 'unparseable_output'],
  ])('no answer for the adapter\'s reason %s: %s', async (reason, outcome, failed, noAnswer) => {
    const { record } = await run({ ok: false, reason, usage, model: SENTENCE_MODEL, attempts: 1, elapsedMs: 1200, stopReason: null });
    expect(record).toMatchObject({ outcome, failed, shown: null, inTime: false, beyond: null, sentenceSeen: null, came: { noAnswer, reason } });
    expect(record.refused).toEqual([{ code: 'no_answer', category: noAnswer }]);
    expect(cameOf({ ok: false, reason })).toEqual({ came: { noAnswer }, failed });
  });
  it('an answer that is no object could not be read; a turn with no reason at all failed on the way', () => {
    expect(cameOf({ ok: true, output: 'a text' })).toEqual({ came: { noAnswer: 'unparseable_output' }, failed: null });
    expect(cameOf({ ok: true, output: null })).toEqual({ came: { noAnswer: 'unparseable_output' }, failed: null });
    for (const turn of [null, undefined, {}, { ok: false }, { ok: false, reason: 7 }]) expect(cameOf(turn)).toEqual({ came: { noAnswer: 'model_error' }, failed: 'model_error' });
  });
  it('a turn that throws is a failed call, counted at the most both attempts can cost, and nothing is thrown on', async () => {
    const { record } = await run('throws');
    expect(record).toMatchObject({ outcome: 'failed', failed: 'model_error', costKnown: false, attempts: null, model: null, usage: null, came: { noAnswer: 'model_error', reason: 'thrown' } });
    expect(record.costMicro).toBe(record.ceilingMicro);
  });
  it('a retry is counted: the first attempt at the most it can cost, the second as reported', async () => {
    const { record } = await run({ ...answered(good), attempts: 2 });
    expect(record).toMatchObject({ outcome: 'shown', attempts: 2, costKnown: false });
    expect(record.costMicro).toBe(3600 + (record.ceilingMicro / 2));
  });
});

describe('the command\'s arguments', () => {
  it('the first word is the mode, one of five', () => {
    expect(MODES).toEqual(['facts', 'check-pack', 'practice', 'sitting', 'finish']);
    expect(argsOf(['facts'])).toEqual({ ok: true, mode: 'facts', file: null, print: null, snapshot: null, keys: null, round: null, go: null });
    for (const argv of [[], ['run'], ['--print', 'p'], ['Sitting', 'f']]) expect(argsOf(argv).ok).toBe(false);
  });
  it('a sitting, a finishing and check-pack take the pack\'s file; practice and facts take none', () => {
    expect(argsOf(['sitting', 'f.json', '--print', 'p', '--founder-said-go', 'sitting-tf1-a'])).toMatchObject({ ok: true, mode: 'sitting', file: 'f.json', print: 'p', go: 'sitting-tf1-a' });
    expect(argsOf(['--print', 'p', 'finish', '--founder-said-go', 'finish-sitting-tf1-a', 'f.json'])).toMatchObject({ ok: true, mode: 'finish', file: 'f.json', go: 'finish-sitting-tf1-a' });
    expect(argsOf(['check-pack', 'f.json'])).toMatchObject({ ok: true, mode: 'check-pack', file: 'f.json' });
    expect(argsOf(['practice', '--snapshot', 's', '--print', 'p', '--round', '2', '--keys', 'k'])).toMatchObject({ ok: true, mode: 'practice', snapshot: 's', print: 'p', round: 2, keys: 'k', go: null });
    expect(argsOf(['sitting']).why).toBe('the pack\'s file is needed: its full path');
    expect(argsOf(['practice', 'f.json']).why).toBe('practice takes no file as a bare word');
    expect(argsOf(['facts', 'f.json']).why).toBe('facts takes no file as a bare word');
    expect(argsOf(['sitting', 'f.json', 'g.json']).why).toBe('more than one file was named');
  });
  it('THE GO IS A TYPED VALUE: never a bare flag, never an option in its place, never given twice', () => {
    for (const argv of [['sitting', 'f', '--founder-said-go'], ['sitting', 'f', '--founder-said-go', '--print', 'p'], ['sitting', 'f', '--founder-said-go', '']]) expect(argsOf(argv)).toEqual({ ok: false, why: '--founder-said-go needs its typed value: the one thing this command spends' });
    expect(argsOf(['sitting', 'f', '--founder-said-go', 'a', '--founder-said-go', 'a']).why).toBe('--founder-said-go was given twice');
    expect(argsOf(['sitting', 'f']).go).toBe(null);
  });
  it('a closed list: an option it does not know is refused, and so is one that is another mode\'s', () => {
    for (const option of ['--go', '--yes', '--cap', '--judge', '--model', '--dry', '--force', '--help']) expect(argsOf(['sitting', 'f', option]).why).toBe(`an option this runner does not know: ${option}`);
    // an option written with "=" is named, and what was typed after the "=" is never said back to the screen
    expect(argsOf(['sitting', 'f', '--founder-said-go=sitting-tf1-a']).why).toBe('an option this runner does not know: --founder-said-go');
    expect(argsOf(['sitting', 'f', '--keys=C:\\made-up\\place=x']).why).toBe('an option this runner does not know: --keys');
    expect(argsOf(['sitting', 'f', '--token=made-up-value']).why).not.toMatch(/made-up-value/);
    expect(argsOf(['check-pack', 'f', '--founder-said-go', 'sitting-tf1-a']).why).toBe('check-pack takes no --founder-said-go');
    expect(argsOf(['check-pack', 'f', '--print', 'p']).why).toBe('check-pack takes no --print');
    expect(argsOf(['facts', '--keys', 'k']).why).toBe('facts takes no --keys');
    expect(argsOf(['sitting', 'f', '--snapshot', 's']).why).toBe('sitting takes no --snapshot');
    expect(argsOf(['sitting', 'f', '--round', '1']).why).toBe('sitting takes no --round');
    expect(argsOf(['practice', '--round', 'two']).why).toBe('--round needs a round\'s number');
    expect(argsOf(['practice', '--print']).why).toBe('--print needs a value');
    expect(argsOf(['practice', 7]).why).toBe('an argument that is no text');
  });
  it('every variable a model or a vendor could read is taken out of the process, the judge\'s own too, and only names are answered', () => {
    const env = { PATH: 'kept', CLAUDE_API_KEY: 'made-up-1', ANTHROPIC_API_KEY: 'made-up-2', OPENROUTER_API_KEY: 'made-up-3', openrouter_base_url: 'made-up-4', HOME: 'kept' };
    const names = scrubbedOf(env);
    expect(names).toEqual(expect.arrayContaining(['CLAUDE_API_KEY', 'ANTHROPIC_API_KEY', 'OPENROUTER_API_KEY', 'openrouter_base_url']));
    expect(names.join(' ')).not.toMatch(/made-up/);
    expect(Object.keys(env).sort()).toEqual(['HOME', 'PATH']);
    expect(KEY_NAMES).toEqual({ sentence: 'CLAUDE_API_KEY', judge: 'OPENROUTER_API_KEY' });
  });
  it('one key is read by its name from a keys file\'s text, and a value it cannot read with certainty is refused', () => {
    const text = ['OTHER=made-up-0', 'export OPENROUTER_API_KEY="made-up-1" # a comment', 'CLAUDE_API_KEY=made-up-2', ''].join('\r\n');
    expect(keyOf(text, 'OPENROUTER_API_KEY')).toEqual({ present: true, value: 'made-up-1', why: null });
    expect(keyOf(text, 'CLAUDE_API_KEY')).toEqual({ present: true, value: 'made-up-2', why: null });
    expect(keyOf(text, 'ANOTHER')).toEqual({ present: false, value: null, why: 'absent' });
    expect(keyOf('K=', 'K').why).toBe('absent');
    expect(keyOf('K=a\nK=a', 'K').present).toBe(true);
    expect(keyOf('K=a\nK=b', 'K').why).toBe('set_twice');
    for (const line of ['K="a', 'K="a" b', 'K=a b', 'K=a"b', 'K=a$b']) expect(keyOf(line, 'K')).toEqual({ present: false, value: null, why: 'unreadable' });
    expect(keyOf('K=made-up-9 # note', 'K').value).toBe('made-up-9');
  });
  it('a keys file is said to hold a key or not, by the key\'s name: never a word of the file', () => {
    const file = path.join(TMP, 'made-up-keys.txt');
    writeFileSync(file, 'OPENROUTER_API_KEY=made-up-1\nCLAUDE_API_KEY="made up"\n');
    expect(keyLineOf(file, 'OPENROUTER_API_KEY')).toEqual({ ok: true, why: null, value: 'made-up-1' });
    const unreadable = keyLineOf(file, 'CLAUDE_API_KEY');
    expect([unreadable.ok, unreadable.value]).toEqual([false, null]);
    expect(unreadable.why).not.toMatch(/made up/);
    expect(keyLineOf(file, 'NOT_THERE')).toEqual({ ok: false, why: 'NOT_THERE is not in the keys file', value: null });
    expect(keyLineOf(path.join(TMP, 'no-such-file'), 'CLAUDE_API_KEY')).toEqual({ ok: false, why: 'the keys file could not be read', value: null });
  });
  it('an error is named by its name and its code, never its words', () => {
    expect(nameOf(Object.assign(new Error('C:\\a\\path and a piece of text'), { code: 'ENOENT' }))).toBe('Error ENOENT');
    expect(nameOf(new TypeError('words'))).toBe('TypeError');
    expect(nameOf({ name: 'a name with spaces', code: 'not a code' })).toBe('Error');
    expect(nameOf(null)).toBe('Error');
  });
  it('the hash of a folder\'s named files is the same for a checkout on Windows and one on Linux, and moves with any file', () => {
    const lf = path.join(TMP, 'lf'); const crlf = path.join(TMP, 'crlf');
    for (const dir of [lf, crlf]) mkdirSync(dir);
    writeFileSync(path.join(lf, 'a.js'), 'one\ntwo\n'); writeFileSync(path.join(lf, 'b.js'), 'three\n');
    writeFileSync(path.join(crlf, 'a.js'), 'one\r\ntwo\r\n'); writeFileSync(path.join(crlf, 'b.js'), 'three\r\n');
    const hash = folderHashOf(lf, ['a.js', 'b.js']);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(folderHashOf(crlf, ['a.js', 'b.js'])).toBe(hash);
    expect(folderHashOf(lf, ['b.js', 'a.js'])).not.toBe(hash);
    expect(folderHashOf(lf, ['a.js'])).not.toBe(hash);
    writeFileSync(path.join(crlf, 'b.js'), 'three \r\n');
    expect(folderHashOf(crlf, ['a.js', 'b.js'])).not.toBe(hash);
    expect(() => folderHashOf(lf, ['a.js', 'c.js'])).toThrow();
    // one file's hash is the SHA-256 of the file as git holds it, its lines ending in a line feed; the folder's is made of them
    const sha = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
    expect([textHashOf(path.join(lf, 'a.js')), textHashOf(path.join(crlf, 'a.js'))]).toEqual([sha('one\ntwo\n'), sha('one\ntwo\n')]);
    expect(hash).toBe(sha(`a.js\n${sha('one\ntwo\n')}\nb.js\n${sha('three\n')}\n`));
    expect(() => textHashOf(path.join(lf, 'c.js'))).toThrow();
    // only a carriage return before a line feed is a line end of Windows: one on its own is a character of the file
    writeFileSync(path.join(lf, 'cr.js'), 'one\rtwo\r\nthree\r');
    expect(textHashOf(path.join(lf, 'cr.js'))).toBe(sha('one\rtwo\nthree\r'));
  });
  it('a file\'s size and hash are read piece by piece, and are the bytes\' own', () => {
    const file = path.join(TMP, 'bytes.bin');
    const bytes = Buffer.from('made-up bytes, some of them twice: '.repeat(40000), 'utf8');
    writeFileSync(file, bytes);
    expect(sizeAndHashOf(file)).toEqual({ bytes: bytes.length, sha256: sha256Of(bytes) });
    expect(bytes.length).toBeGreaterThan(1 << 20);
  });
  it('the commit is read from the checkout\'s own `.git` with no program run, and a folder with none has none', () => {
    expect(commitOf(CHECKOUT)).toMatch(/^[0-9a-f]{40}$/);
    const made = path.join(TMP, 'made-up-checkout');
    mkdirSync(path.join(made, '.git', 'refs', 'heads'), { recursive: true });
    writeFileSync(path.join(made, '.git', 'HEAD'), 'ref: refs/heads/made-up\n');
    writeFileSync(path.join(made, '.git', 'refs', 'heads', 'made-up'), `${'ab'.repeat(20)}\n`);
    expect(commitOf(made)).toBe('ab'.repeat(20));
    writeFileSync(path.join(made, '.git', 'HEAD'), `${'cd'.repeat(20)}\n`);
    expect(commitOf(made)).toBe('cd'.repeat(20));
    writeFileSync(path.join(made, '.git', 'HEAD'), 'ref: refs/heads/../../HEAD\n');
    expect(commitOf(made)).toBe(null);
    expect(commitOf(path.join(TMP, 'no-such-checkout'))).toBe(null);
  });
  it('what is inside the repository: this checkout\'s own folders are, this machine\'s temporary folder is not', () => {
    const roots = rootsOf(CHECKOUT);
    expect(inRepository(roots, path.join(CHECKOUT, 'docs', 'audits'))).toBe(true);
    expect(inRepository(roots, path.join(CHECKOUT, 'scripts', 'experiments', 'archetype-sentence-sitting', 'a-print'))).toBe(true);
    expect(inRepository(roots, CHECKOUT)).toBe(true);
    expect(inRepository(roots, TMP)).toBe(false);
    expect(inRepository(roots, path.join(TMP, 'not', 'there', 'yet'))).toBe(false);
  });
  it('a network path is known by its two leading slashes, either way round; a path on a drive of this machine is none', () => {
    for (const p of ['\\\\made-up-host\\share\\a.json', '//made-up-host/share/a.json', '\\\\made-up-host', '\\/made-up-host\\share', '\\\\?\\C:\\a']) expect(isNetworkPath(p), p).toBe(true);
    for (const p of ['C:\\Users\\made-up\\a.json', 'C:/Users/made-up/a.json', '/home/made-up/a.json', 'a\\\\b', 'relative//path', '', TMP, CHECKOUT]) expect(isNetworkPath(p), p).toBe(false);
  });
  it('a write is tried again, a few times, and given up at once on the error the caller names', () => {
    const tried = [];
    const failing = (code, until) => () => { tried.push(code); if (tried.length < until) throw Object.assign(new Error('made up'), { code }); return 'written'; };
    expect(writing(failing('EBUSY', 3), { waitMs: 0 })).toBe('written');
    expect(tried.length).toBe(3);
    tried.length = 0;
    expect(() => writing(failing('EBUSY', 99), { tries: 4, waitMs: 0 })).toThrow('made up');
    expect(tried.length).toBe(4);
    // "it is there already" is no passing trouble: a second try would only find it there again, or write over it
    tried.length = 0;
    expect(() => writing(failing('EEXIST', 99), { tries: 4, waitMs: 0, giveUp: (err) => err?.code === 'EEXIST' })).toThrow('made up');
    expect(tried.length).toBe(1);
    tried.length = 0;
    expect(writing(failing('EBUSY', 2), { tries: 4, waitMs: 0, giveUp: (err) => err?.code === 'EEXIST' })).toBe('written');
    expect(tried.length).toBe(2);
  });
  it('whether a process is still there is asked with no signal sent: this one is, a number no process has is not', () => {
    expect(isAliveOf(process.pid)).toBe(true);
    const asked = [];
    const real = process.kill;
    try {
      // the question alone, on a made-up process table: signal 0, and the answer read from how it fails
      process.kill = (pid, signal) => { asked.push([pid, signal]); if (pid === 11) return true; throw Object.assign(new Error('made up'), { code: pid === 12 ? 'EPERM' : 'ESRCH' }); };
      expect([isAliveOf(11), isAliveOf(12), isAliveOf(13)]).toEqual([true, true, false]);
    } finally { process.kill = real; }
    expect(asked).toEqual([[11, 0], [12, 0], [13, 0]]);
  });
});
