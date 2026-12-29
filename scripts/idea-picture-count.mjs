#!/usr/bin/env node
// scripts/idea-picture-count.mjs
//
// Monitoring in tabs, the screens (the build prompt of 27 Dec 2026, 5.5) — WHICH PICTURES DO THE STORED PLANS CALL? A
// fixed list of words decides which of the 54 approved pictures stand for a plan's idea, and a word with two meanings can
// call a wrong one. This puts that list over every plan's stored row, by the screen's own rule
// (src/components/CommandCenter/hub/monitorPictures.js), and prints how often each picture is called and by which of the
// list's words.
//
// RUN BY THE FOUNDER, BY HAND, AFTER THE PLAN THREAD HAS READ IT. The build that wrote it never ran it: its rows in
// idea-picture-count.test.js run it with a made-up store. READ-ONLY and free: two queries (the rows stored with a finished
// form, and the ids of the plans that were followed), no write, no vendor and no model.
//
// IT PRINTS NO PLAYER, no plan, no stock, and nothing a player or the research wrote: counts, the list's own words and the
// pictures' own names. It asks the store for no player's id.
//
// WHAT IT DOES NOT SAY. Which picture stands for the company (by its symbol or its industry), and how many of the called ones
// a plan has room for: two before the company, or one for a plan without a first part. "First" is therefore the column to
// read first: a picture that is called first is drawn whenever one is.
//
// Usage:
//   node scripts/idea-picture-count.mjs
// Exit codes: 0 done; 1 the plans could not be read; 2 bad arguments; 4 no database.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { PLAN_ROW_SCHEMA, isPlanRow, rowViewOf } from '../api/_utils/directionPlans/row.js';
import { IDEA_PLANS_COLLECTION } from '../api/_utils/ideaPlans/model.js';
import { SESSIONS_COLLECTION, etDateOf } from '../api/_utils/sharedResearch/session.js';
import { picturesCalledFor, wordsThatCall } from '../src/components/CommandCenter/hub/monitorPictures.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_DB: 4 });
/** What is written for a ready-made direction, whose picture is called by its id and by no word. */
export const BY_ITS_ID = 'a ready-made direction';

/**
 * How often each picture is called: `{ none, one, more, pictures }`, the plans by how many pictures they call, and each picture's
 * `{ id, plans, first, followed, by }`, the most called first. `by` counts, for each word of the list, the plans in which it calls
 * the picture. `plans`: each plan's `{ row, followed }`, its row as the screen gets it. Pure.
 */
export function countOf(plans) {
  const pictures = new Map();
  const of = { none: 0, one: 0, more: 0 };
  for (const { row, followed } of plans) {
    const called = picturesCalledFor(row);
    of[called.length === 0 ? 'none' : called.length === 1 ? 'one' : 'more'] += 1;
    const words = [...wordsThatCall(row.direction), ...wordsThatCall(row.idea)];
    for (const [at, id] of called.entries()) {
      const picture = pictures.get(id) ?? { id, plans: 0, first: 0, followed: 0, by: new Map() };
      picture.plans += 1;
      if (at === 0) picture.first += 1;
      if (followed) picture.followed += 1;
      const by = new Set(words.filter((hit) => hit.id === id).map((hit) => hit.word));
      if (row.cameFrom?.offerId === id) by.add(BY_ITS_ID);
      for (const word of by) picture.by.set(word, (picture.by.get(word) ?? 0) + 1);
      pictures.set(id, picture);
    }
  }
  const most = (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
  return {
    ...of,
    pictures: [...pictures.values()].map((picture) => ({ ...picture, by: [...picture.by].sort(most) })).sort((a, b) => most([a.id, a.plans], [b.id, b.plans])),
  };
}

/** The count as it is printed. */
export function linesOf({ none, one, more, pictures }) {
  const wide = Math.max('picture'.length, ...pictures.map((picture) => picture.id.length));
  const line = (name, plans, first, followed, by) => `${name.padEnd(wide)}${[plans, first, followed].map((cell) => String(cell).padStart(10)).join('')}  ${by}`;
  return [
    `Plans that call no picture (the company stands alone): ${none}. One picture: ${one}. Two or more: ${more}.`,
    ...(pictures.length > 0 ? ['', line('picture', 'plans', 'first', 'followed', 'called by (in how many plans)')] : []),
    ...pictures.map((picture) => line(picture.id, picture.plans, picture.first, picture.followed, picture.by.map(([word, plans]) => `${word} ${plans}`).join(', '))),
  ];
}

/** The count. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runPictureCount({ argv, loadEnv, getDb, print, now }) {
  if (argv.length > 0) { print('idea-picture-count: it takes no argument'); return EXIT.BAD_ARGS; }
  await loadEnv();
  let db;
  try {
    db = await getDb();
  } catch {
    print('idea-picture-count: no database (the Firebase settings are not set)');
    return EXIT.NO_DB;
  }
  let rows;
  let followed;
  try {
    // the row alone, never whose it is; and of a followed plan nothing but its own id, which is its form's
    rows = (await db.collection(SESSIONS_COLLECTION).where('planRow.schema', '==', PLAN_ROW_SCHEMA).select('planRow').get()).docs.map((doc) => ({ id: doc.id, stored: doc.data().planRow }));
    followed = new Set((await db.collection(IDEA_PLANS_COLLECTION).select().get()).docs.map((doc) => doc.id));
  } catch {
    print('idea-picture-count: the stored plans could not be read');
    return EXIT.FAILED;
  }
  const todayEt = etDateOf(now().toISOString());
  const plans = rows.filter(({ stored }) => isPlanRow(stored)).map(({ id, stored }) => ({ row: rowViewOf(stored, { todayEt }), followed: followed.has(id) }));
  const known = new Set(rows.map(({ id }) => id));
  print(`Plans with stored words: ${plans.length}, of which ${plans.filter((plan) => plan.followed).length} were followed. Rows that cannot be read: ${rows.length - plans.length}.`);
  print(`Followed plans from before the words were stored (the company stands alone): ${[...followed].filter((id) => !known.has(id)).length}.`);
  for (const line of linesOf(countOf(plans))) print(line);
  return EXIT.OK;
}

/** Is this module the entry point? The full resolved paths, compared (Windows writes a drive letter either way). */
function isDirectRun(moduleUrl, argv1) {
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return typeof argv1 === 'string' && argv1.length > 0 && norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runPictureCount({
    argv: process.argv.slice(2),
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    getDb: async () => {
      const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
      requireFirebaseCreds();
      const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
      return getFirebaseAdmin();
    },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('idea-picture-count: failed\n'); process.exitCode = EXIT.FAILED; });
}
