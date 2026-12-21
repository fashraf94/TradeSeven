// api/_utils/playerRemoval/shadow.js
//
// THE BY-HAND REMOVAL'S SHADOW LOG PART (ruling R7 of 17 Dec 2026). The research route logs one record per model call to
// cloud storage (api/_utils/shadowLogger.js logConversation, called by api/forge/shared-research.js), at
// `shadow/conversations/{UTC day}/{ms}_{random}.jsonl`: ONE line per file, the uid inside the line, and no words of the
// player's in a research line. The path does not carry the uid, so a player's files are found by reading the days they
// were active: the plan (firestore.js) gives the first and last activity, padded by an hour each side, as UTC days.
//
// The stream is shared. Four game features write lines there under the same uid, and theirs DO hold what the player
// typed (`userMessage`): the set analysis (api/forge/watchlist-analysis.js), the workshop (api/forge/workshop-chat.js),
// the screener's chat (api/screener/chat.js) and the agent chat (api/agent/chat.js). Those are the game's, not the
// pilot's: this removal counts them, by their gameMode code, and leaves them (the game side is report only). It deletes
// a file only when every line in it is this player's research line (`userId` equal to the uid AND `gameMode`
// 'shared_research'). A file holding a line of someone else's beside one of this player's is never deleted, and refuses
// the removal until someone looks at it. A file that cannot be read refuses the removal too (review S-1): the stores that
// date the shadow log are deleted with it, so a file left unread would never be searched again.
//
// The bucket is handed in (the storage client on the founder's machine, or a test double). The lines are parsed in
// memory and never printed, logged or kept: only file names, counts and gameMode codes leave this module.

import { inPool } from './model.js';

/** shadowLogger.js's bucket, its project, and the stream logConversation writes (pinned against its source by a test). */
export const SHADOW_BUCKET = 'fantasytrades';
export const SHADOW_PROJECT_ID = 'macro-nuance-474602-f5';
export const SHADOW_STREAM = 'conversations';
export const SHADOW_PREFIX = `shadow/${SHADOW_STREAM}/`;
/** The research route's gameMode on every line it writes (shared-research.js modelCallRecord). */
export const RESEARCH_GAME_MODE = 'shared_research';
/** The days are the activity's, padded by this much each side: a line lands a little after the step that made it. */
export const WINDOW_PAD_MS = 60 * 60 * 1000;
/** The most files one sitting reads. Above it the plan says so with the count and reads none; split with --days. */
export const SHADOW_READ_MAX = 20_000;
/** The most days one run searches. */
export const SHADOW_DAYS_MAX = 366;
const READ_AT_ONCE = 8;
const DAY_MS = 86_400_000;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** The UTC day key a line is filed under (shadowLogger.js: `now.toISOString().slice(0, 10)`). */
export const dayKeyOf = (ms) => new Date(ms).toISOString().slice(0, 10);
/** A real UTC day key (`2026-02-30` is not one). */
export const isDayKey = (v) => typeof v === 'string' && DAY_KEY.test(v) && Number.isFinite(Date.parse(`${v}T00:00:00.000Z`)) && dayKeyOf(Date.parse(`${v}T00:00:00.000Z`)) === v;

/** Every UTC day from `from` to `to`, both included. Throws on a reversed or overlong span. */
export function daysFrom(from, to) {
  if (!isDayKey(from) || !isDayKey(to)) throw new Error('days: give two UTC days, YYYY-MM-DD..YYYY-MM-DD');
  const a = Date.parse(`${from}T00:00:00.000Z`);
  const b = Date.parse(`${to}T00:00:00.000Z`);
  if (b < a) throw new Error('days: the first day is after the last');
  const n = (b - a) / DAY_MS + 1;
  if (n > SHADOW_DAYS_MAX) throw new Error(`days: at most ${SHADOW_DAYS_MAX} days in one run`);
  return Array.from({ length: n }, (_, i) => dayKeyOf(a + i * DAY_MS));
}

/** `YYYY-MM-DD..YYYY-MM-DD` as its days. Throws when it is not that. */
export function parseDaysArg(text) {
  const m = typeof text === 'string' ? /^(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})$/.exec(text) : null;
  if (!m) throw new Error('days: give two UTC days, YYYY-MM-DD..YYYY-MM-DD');
  return daysFrom(m[1], m[2]);
}

/** The UTC days of the player's activity window, padded `padMs` each side; none without a window. */
export function shadowDaysOf(window, padMs = WINDOW_PAD_MS) {
  if (!window) return [];
  const from = Date.parse(window.first) - padMs;
  const to = Date.parse(window.last) + padMs;
  if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
  return daysFrom(dayKeyOf(from), dayKeyOf(to));
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** A gameMode as the report may print it: a server code, or 'other' (never free text). */
const modeCodeOf = (v) => (typeof v === 'string' && /^[a-z][a-z0-9_]{0,39}$/.test(v) ? v : 'other');

/**
 * What one file holds, for this uid: 'research' (every line this player's research line: deleted), 'game' (every line
 * this player's, not all research: kept, counted), 'mixed' (this player's line beside another's: refused), 'other'
 * (no line of this player's) or 'unreadable' (empty, or a line that is not JSON). Reads nothing but the text handed in.
 * @returns {{ kind: string, modes?: string[] }}
 */
export function classifyShadowText(text, uid) {
  const lines = String(text ?? '').split('\n').filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { kind: 'unreadable' };
  const records = [];
  for (const line of lines) {
    try { records.push(JSON.parse(line)); } catch { return { kind: 'unreadable' }; }
  }
  const mine = records.filter((r) => isPlainObject(r) && r.userId === uid);
  if (mine.length === 0) return { kind: 'other' };
  if (mine.length < records.length) return { kind: 'mixed' };
  if (mine.every((r) => r.gameMode === RESEARCH_GAME_MODE)) return { kind: 'research' };
  return { kind: 'game', modes: mine.map((r) => modeCodeOf(r.gameMode)) };
}

/** Every file of the stream on these days: name, generation (for the delete's precondition) and the handle. */
export async function listShadowFiles(bucket, days) {
  const out = [];
  for (const day of days) {
    const [files] = await bucket.getFiles({ prefix: `${SHADOW_PREFIX}${day}/` });
    for (const file of files) out.push({ name: file.name, day, generation: file.metadata?.generation ?? null, file });
  }
  return out;
}

/**
 * The shadow log's plan for one player: the days' files listed and counted; read (unless over SHADOW_READ_MAX) and
 * sorted by what they hold. Writes nothing.
 */
export async function planShadow(bucket, uid, days, { readMax = SHADOW_READ_MAX, readAtOnce = READ_AT_ONCE } = {}) {
  const files = await listShadowFiles(bucket, days);
  const perDay = Object.fromEntries(days.map((d) => [d, 0]));
  for (const f of files) perDay[f.day] += 1;
  const base = { days: [...days], listed: files.length, names: files.map((f) => f.name), perDay, overCap: false, research: [], game: [], mixed: [], unreadable: [], modes: {} };
  if (files.length > readMax) return { ...base, overCap: true, readMax };
  const kinds = await inPool(files, readAtOnce, async (f) => {
    try {
      const [buf] = await f.file.download();
      return classifyShadowText(Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf), uid);
    } catch {
      return { kind: 'unreadable' };
    }
  });
  files.forEach((f, i) => {
    const k = kinds[i];
    if (k.kind === 'research') base.research.push(f);
    else if (k.kind === 'game') {
      base.game.push(f);
      for (const m of k.modes) base.modes[m] = (base.modes[m] ?? 0) + 1;
    } else if (k.kind === 'mixed') base.mixed.push(f);
    else if (k.kind === 'unreadable') base.unreadable.push(f);
  });
  return base;
}

/** Delete the player's research files a plan found, each only at the generation the plan read. */
export async function deleteShadowFiles(found) {
  let deleted = 0;
  for (const f of found) {
    // a file with no generation cannot be tied to the version that was read: never deleted blind
    if (f.generation === null || f.generation === undefined || f.generation === '') throw new Error(`deleteShadowFiles: ${f.name} has no generation; nothing more is deleted`);
    await f.file.delete({ ifGenerationMatch: f.generation });
    deleted += 1;
  }
  return deleted;
}

/**
 * The recount after the deletes (review S-3): the plan's days listed again. `left` is the plan's research files still
 * there; `late` the files listed since the plan that are this player's research lines, or that hold their line beside
 * another's, or that cannot be read (any of them may be theirs). A file from the game is not counted: it is kept.
 */
export async function recountShadow(bucket, uid, plan, { readAtOnce = READ_AT_ONCE } = {}) {
  const now = await listShadowFiles(bucket, plan.days);
  const listed = new Set(plan.names);
  const research = new Set(plan.research.map((f) => f.name));
  const left = now.filter((f) => research.has(f.name)).length;
  const fresh = now.filter((f) => !listed.has(f.name));
  const kinds = await inPool(fresh, readAtOnce, async (f) => {
    try {
      const [buf] = await f.file.download();
      return classifyShadowText(Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf), uid).kind;
    } catch {
      return 'unreadable';
    }
  });
  const late = kinds.filter((k) => k === 'research' || k === 'mixed' || k === 'unreadable').length;
  return { left, late };
}
