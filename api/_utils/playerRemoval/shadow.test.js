// api/_utils/playerRemoval/shadow.test.js
//
// The by-hand removal's shadow log part (shadow.js) on a storage double (__fixtures__/removalDoubles.js): the constants
// pinned against the logger's own source, the days, what a file holds, the plan that reads and writes nothing else,
// the cap, and the deletes tied to the generation that was read. Only this player's research files go.

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  SHADOW_BUCKET, SHADOW_PROJECT_ID, SHADOW_STREAM, SHADOW_PREFIX, RESEARCH_GAME_MODE, WINDOW_PAD_MS, SHADOW_READ_MAX, SHADOW_DAYS_MAX,
  dayKeyOf, isDayKey, daysFrom, parseDaysArg, shadowDaysOf, classifyShadowText, listShadowFiles, planShadow, deleteShadowFiles, recountShadow,
} from './shadow.js';
import { makeShadowBucket, shadowLine, PLAYER_WORDS } from './__fixtures__/removalDoubles.js';

const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const research = (uid, extra = {}) => shadowLine({ userId: uid, gameMode: 'shared_research', battleId: null, sessionId: 's1', validationNotes: [], ...extra });
const game = (uid, gameMode) => shadowLine({ userId: uid, gameMode, battleId: 'b1', userMessage: PLAYER_WORDS });
const repoText = (rel) => readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');

describe('the constants are the logger\'s own', () => {
  it('the bucket, its project, the stream and the path\'s shape, as shadowLogger.js writes them', () => {
    const src = repoText('api/_utils/shadowLogger.js');
    expect(src).toContain(`const BUCKET_NAME = '${SHADOW_BUCKET}';`);
    expect(src).toContain(`projectId: '${SHADOW_PROJECT_ID}',`);
    expect(src).toContain(`export const logConversation      = (r) => appendToStream('${SHADOW_STREAM}', r);`);
    expect(src).toContain('const dateKey = now.toISOString().slice(0, 10);');
    expect(src).toContain('const filePath = `shadow/${stream}/${dateKey}/${eventId}.jsonl`;');
    expect(src).toMatch(/JSON\.stringify\(\{\s*\.\.\.record,/); // the record's own fields, userId and gameMode, are the line's
    expect(SHADOW_PREFIX).toBe(`shadow/${SHADOW_STREAM}/`);
  });
  it('the research route logs with logConversation, its uid as userId and its gameMode', () => {
    const src = repoText('api/forge/shared-research.js');
    expect(src).toContain("import { logConversation } from '../_utils/shadowLogger.js';");
    expect(src).toContain('userId: uid,');
    expect(src).toContain(`gameMode: '${RESEARCH_GAME_MODE}',`);
  });
  it('a day is a UTC day; a pad of one hour; a cap on files and on days', () => {
    expect(dayKeyOf(Date.parse('2026-12-19T23:59:59.999Z'))).toBe('2026-12-19');
    expect(dayKeyOf(Date.parse('2026-12-20T00:00:00.000Z'))).toBe('2026-12-20');
    expect(WINDOW_PAD_MS).toBe(3_600_000);
    expect(SHADOW_READ_MAX).toBeGreaterThan(0);
    expect(SHADOW_DAYS_MAX).toBe(366);
  });
});

describe('the days', () => {
  it('a real UTC day key only', () => {
    expect(isDayKey('2026-12-19')).toBe(true);
    for (const bad of ['2026-02-30', '2026-13-01', '2026-1-01', '20261219', '', null, 7]) expect(isDayKey(bad), String(bad)).toBe(false);
  });
  it('every day from the first to the last, both included; a reversed or overlong span throws', () => {
    expect(daysFrom('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(daysFrom('2026-12-19', '2026-12-19')).toEqual(['2026-12-19']);
    expect(() => daysFrom('2026-12-20', '2026-12-19')).toThrow(/after/);
    expect(() => daysFrom('2026-01-01', '2027-01-02')).toThrow(/at most/);
    expect(daysFrom('2026-01-01', '2027-01-01')).toHaveLength(366);
  });
  it('--days FROM..TO, and nothing else', () => {
    expect(parseDaysArg('2026-12-18..2026-12-19')).toEqual(['2026-12-18', '2026-12-19']);
    for (const bad of ['2026-12-18', '2026-12-18...2026-12-19', '2026-12-18..', 'x..y', undefined]) expect(() => parseDaysArg(bad), String(bad)).toThrow();
  });
  it('the activity\'s days, padded an hour each side: a line written just after midnight is searched', () => {
    expect(shadowDaysOf({ first: '2026-12-19T00:30:00.000Z', last: '2026-12-19T23:30:00.000Z' })).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']);
    expect(shadowDaysOf({ first: '2026-12-19T09:00:00.000Z', last: '2026-12-19T16:00:00.000Z' })).toEqual(['2026-12-19']);
    expect(shadowDaysOf(null)).toEqual([]);
    expect(shadowDaysOf({ first: 'x', last: 'y' })).toEqual([]);
  });
});

describe('what a file holds, for this uid', () => {
  it('this player\'s research line: research (deleted)', () => {
    expect(classifyShadowText(research(A), A)).toEqual({ kind: 'research' });
  });
  it('this player\'s game line: game, by its gameMode code (kept); free text in the mode is never repeated', () => {
    expect(classifyShadowText(game(A, 'set_analysis'), A)).toEqual({ kind: 'game', modes: ['set_analysis'] });
    expect(classifyShadowText(game(A, 'Some Free Text!'), A)).toEqual({ kind: 'game', modes: ['other'] });
    expect(classifyShadowText(shadowLine({ userId: A }), A)).toEqual({ kind: 'game', modes: ['other'] });
  });
  it('someone else\'s line: other; this player\'s beside someone else\'s: mixed (refused)', () => {
    expect(classifyShadowText(research(B), A)).toEqual({ kind: 'other' });
    expect(classifyShadowText(`${research(A)}${research(B)}`, A)).toEqual({ kind: 'mixed' });
    expect(classifyShadowText(`${research(A)}${shadowLine([A])}`, A)).toEqual({ kind: 'mixed' });
  });
  it('the uid inside a value is not the owner: only userId equal to it, exactly', () => {
    expect(classifyShadowText(shadowLine({ userId: B, gameMode: 'shared_research', sessionId: A }), A)).toEqual({ kind: 'other' });
    expect(classifyShadowText(shadowLine({ userId: `${A}x`, gameMode: 'shared_research' }), A)).toEqual({ kind: 'other' });
  });
  it('an empty file or a line that is not JSON: unreadable (it refuses the removal until it can be read)', () => {
    expect(classifyShadowText('', A)).toEqual({ kind: 'unreadable' });
    expect(classifyShadowText('\n\n', A)).toEqual({ kind: 'unreadable' });
    expect(classifyShadowText(`${research(A)}{not json\n`, A)).toEqual({ kind: 'unreadable' });
  });
});

const DAY = '2026-12-19';
const at = (day, name) => `${SHADOW_PREFIX}${day}/${name}.jsonl`;
const bucketAB = (extra = {}) => makeShadowBucket({
  [at(DAY, 'a1')]: research(A),
  [at(DAY, 'a2')]: research(A, { validationNotes: ['withheld'] }),
  [at(DAY, 'b1')]: research(B),
  [at(DAY, 'ag')]: game(A, 'workshop'),
  [at(DAY, 'bg')]: game(B, 'research'),
  [at('2026-12-20', 'a3')]: research(A),
  [at('2026-12-21', 'a4')]: research(A), // a day outside the window: never listed
  [`shadow/decisions/${DAY}/a5.jsonl`]: shadowLine({ userId: A }), // another stream: never listed
  ...extra,
});

describe('the plan: the days listed, every file read and sorted; nothing written', () => {
  it('only this player\'s research files are marked; the game\'s counted by mode and kept; others passed over', async () => {
    const bucket = bucketAB();
    const plan = await planShadow(bucket, A, [DAY, '2026-12-20']);
    expect(bucket.calls.lists).toEqual([`${SHADOW_PREFIX}${DAY}/`, `${SHADOW_PREFIX}2026-12-20/`]);
    expect(plan.listed).toBe(6);
    expect(plan.names).toEqual(bucket.names().filter((n) => n.startsWith(`${SHADOW_PREFIX}${DAY}/`) || n.startsWith(`${SHADOW_PREFIX}2026-12-20/`)));
    expect(plan.perDay).toEqual({ [DAY]: 5, '2026-12-20': 1 });
    expect(plan.research.map((f) => f.name)).toEqual([at(DAY, 'a1'), at(DAY, 'a2'), at('2026-12-20', 'a3')]);
    expect(plan.game.map((f) => f.name)).toEqual([at(DAY, 'ag')]);
    expect(plan.modes).toEqual({ workshop: 1 });
    expect(plan.mixed).toEqual([]);
    expect(plan.unreadable).toEqual([]);
    expect(bucket.calls.deletes).toEqual([]);
    expect(plan.overCap).toBe(false);
  });
  it('a file that cannot be downloaded is unreadable, not research', async () => {
    const bucket = makeShadowBucket({ [at(DAY, 'a1')]: research(A) }, { failDownload: [at(DAY, 'a1')] });
    const plan = await planShadow(bucket, A, [DAY]);
    expect(plan.research).toEqual([]);
    expect(plan.unreadable.map((f) => f.name)).toEqual([at(DAY, 'a1')]);
  });
  it('a mixed file is marked to refuse', async () => {
    const plan = await planShadow(bucketAB({ [at(DAY, 'mx')]: `${research(A)}${research(B)}` }), A, [DAY]);
    expect(plan.mixed.map((f) => f.name)).toEqual([at(DAY, 'mx')]);
  });
  it('more files than one sitting reads: the count, and none read', async () => {
    const bucket = bucketAB();
    const plan = await planShadow(bucket, A, [DAY, '2026-12-20'], { readMax: 5 });
    expect(plan.overCap).toBe(true);
    expect(plan.listed).toBe(6);
    expect(plan.research).toEqual([]);
    expect(bucket.calls.downloads).toEqual([]);
  });
  it('no days: nothing listed', async () => {
    const plan = await planShadow(null, A, []);
    expect(plan.listed).toBe(0);
    expect(plan.research).toEqual([]);
  });
  it('each file keeps the generation it was listed at', async () => {
    const files = await listShadowFiles(bucketAB(), [DAY]);
    expect(files.every((f) => typeof f.generation === 'string' && f.generation.length > 0)).toBe(true);
  });
});

describe('the delete: this player\'s research files only, each at the generation that was read', () => {
  it('only A\'s research files go; B\'s, the game\'s, the other days\' and the other stream\'s stay', async () => {
    const bucket = bucketAB();
    const before = bucket.names();
    const plan = await planShadow(bucket, A, [DAY, '2026-12-20']);
    expect(await deleteShadowFiles(plan.research)).toBe(3);
    expect(bucket.calls.deletes).toEqual([at(DAY, 'a1'), at(DAY, 'a2'), at('2026-12-20', 'a3')]);
    expect(bucket.names()).toEqual(before.filter((n) => !bucket.calls.deletes.includes(n)));
    expect(await recountShadow(bucket, A, plan)).toEqual({ left: 0, late: 0 });
    const again = await planShadow(bucket, A, [DAY, '2026-12-20']);
    expect(again.research).toEqual([]);
  });
  it('a file rewritten since it was read is not deleted (the generation no longer matches)', async () => {
    const bucket = bucketAB();
    const plan = await planShadow(bucket, A, [DAY]);
    bucket.rewrite(at(DAY, 'a2'), research(B));
    await expect(deleteShadowFiles(plan.research)).rejects.toThrow(/412/);
    expect(bucket.has(at(DAY, 'a2'))).toBe(true);
    expect(await recountShadow(bucket, A, plan)).toEqual({ left: 1, late: 0 });
  });
  it('the recount lists the days again: a file of this player\'s logged since the plan is late; a game file or another player\'s is not', async () => {
    const bucket = bucketAB();
    const plan = await planShadow(bucket, A, [DAY]);
    await deleteShadowFiles(plan.research);
    bucket.rewrite(at(DAY, 'n1'), research(A));
    bucket.rewrite(at(DAY, 'n2'), research(B));
    bucket.rewrite(at(DAY, 'n3'), game(A, 'workshop'));
    bucket.rewrite(at(DAY, 'n4'), `${research(A)}${research(B)}`);
    bucket.rewrite(at(DAY, 'n5'), '');
    const downloads = bucket.calls.downloads.length;
    expect(await recountShadow(bucket, A, plan)).toEqual({ left: 0, late: 3 });
    // only the files listed since the plan are read again
    expect(bucket.calls.downloads.slice(downloads).sort()).toEqual([at(DAY, 'n1'), at(DAY, 'n2'), at(DAY, 'n3'), at(DAY, 'n4'), at(DAY, 'n5')]);
    expect(bucket.calls.lists.at(-1)).toBe(`${SHADOW_PREFIX}${DAY}/`);
  });
  it('a new file that cannot be downloaded counts as late (it may be this player\'s)', async () => {
    const files = { [at(DAY, 'a1')]: research(A) };
    const first = makeShadowBucket(files);
    const plan = await planShadow(first, A, [DAY]);
    const later = makeShadowBucket({ ...files, [at(DAY, 'n1')]: research(B) }, { failDownload: [at(DAY, 'n1')] });
    expect(await recountShadow(later, A, plan)).toEqual({ left: 1, late: 1 });
  });
  it('a file with no generation is never deleted blind', async () => {
    const bucket = bucketAB();
    const plan = await planShadow(bucket, A, [DAY]);
    const blind = [{ ...plan.research[0], generation: null }];
    await expect(deleteShadowFiles(blind)).rejects.toThrow(/no generation/);
    expect(bucket.calls.deletes).toEqual([]);
  });
});

describe('no line leaves the module', () => {
  it('the plan holds names, counts and codes: never a line, never what a player typed', async () => {
    const plan = await planShadow(bucketAB(), A, [DAY, '2026-12-20']);
    const shown = JSON.stringify({ ...plan, research: plan.research.map((f) => f.name), game: plan.game.map((f) => f.name) });
    expect(shown).not.toContain(PLAYER_WORDS);
    expect(shown).not.toContain('withheld');
  });
});
