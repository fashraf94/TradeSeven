// scripts/experiments/plan-check-sitting/dryPack.mjs
//
// Beta task 3.2, session 3: A MADE-UP PACK FOR THE DRY RUN, from the build's own replay cases
// (api/_utils/planChecks/__fixtures__/replayCases.js: 33 cases, 54 nights), and a made-up model turn that answers
// what each night's case wrote down. No model, no network, no key: the dry run costs nothing.
//
// Each night of each replay case becomes one case of the pack's shape, standing by itself: the plan and "what the last
// check left" are the ones the replay itself carried to that night. Its id is the replay case's id and the night's
// number, "r19-n3".

import { createHash } from 'node:crypto';
import { REPLAY_CASES } from '../../../api/_utils/planChecks/__fixtures__/replayCases.js';
import { hasText } from '../../../api/_utils/planChecks/model.js';
import { cannedPaidStepOf, lineOfCase, runCase, runChain } from '../../../api/_utils/planChecks/replay.js';
import { MODELS } from '../../../api/_utils/sharedResearch/modelTurn.js';
import { utf8BytesOf } from '../../../api/_utils/sharedResearch/formSpend.js';

/** The bytes of a made-up pack file holding these cases, with the pin a runner would hold for it. */
export function packFileOf(cases, { reachAModel = null, note = 'A made-up pack for the dry run. This note is never read.' } = {}) {
  const bytes = Buffer.from(JSON.stringify({ pack: 'made-up: the build\'s own replay cases', note, cases }), 'utf8');
  return { bytes, expected: { file: 'dry-pack.json', sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length, cases: cases.length, reachAModel } };
}

/**
 * The made-up pack.
 * @returns {Promise<{ cases: object[], answers: Map<string, object>, baseline: Map<string, object>, reach: number, steps: number, bytes: Buffer, expected: object }>}
 *   answers   for each case id, what the made-up model answers at each step, and the pages a search "found"
 *   baseline  for each case id, the replay's own answer with its canned step (replay.js lineOfCase): what the sitting's
 *             path must give too
 *   reach     how many cases the replay's canned step answered for at least once (the ledger did not refuse)
 *   steps     how many steps it answered for, over all cases: the model turns one pass makes
 */
export async function dryPackOf() {
  const cases = [];
  const answers = new Map();
  for (const def of REPLAY_CASES) {
    const rows = await runChain(def);
    rows.forEach((row, k) => {
      const caseId = `r${def.id}-n${k + 1}`;
      // through JSON, as a file would hold it
      cases.push(JSON.parse(JSON.stringify({ ...row.c, caseId })));
      const canned = def.nights[k].canned ?? {};
      answers.set(caseId, { one: canned.one, two: canned.two, found: canned.found ?? null });
    });
  }
  const baseline = new Map();
  let reach = 0;
  let steps = 0;
  for (const c of cases) {
    const a = answers.get(c.caseId);
    const { paidStep, calls } = cannedPaidStepOf({ budget: c.budget, canned: { one: a.one, two: a.two, found: a.found ?? undefined } });
    baseline.set(c.caseId, lineOfCase(c, await runCase(c, paidStep)));
    const answered = calls.filter((x) => x.refused === undefined).length;
    steps += answered;
    if (answered > 0) reach += 1;
  }
  return { cases, answers, baseline, reach, steps, ...packFileOf(cases, { reachAModel: reach }) };
}

/** What a case hands in for a search: the pages its night wrote down, else nothing. */
export const dryFoundOf = (answers) => (c) => answers.get(c.caseId)?.found ?? null;

/**
 * A made-up model turn, in the model adapter's own shape (modelTurn.js runTurn). It answers what the case wrote down
 * for the step; a step with no written answer throws, so a case that should pay nothing fails loudly if it asks.
 * The token counts are made up from the request's size. `made` lists the calls.
 */
export function dryTurnOf(answers) {
  const made = [];
  const turn = async ({ kind, system, user }, about) => {
    made.push({ ...about });
    const answer = answers.get(about.caseId)?.[about.step];
    if (answer === undefined) throw new Error('the dry run was asked for a step its case has no answer for');
    const model = MODELS[kind];
    const usage = { input: Math.max(1, Math.ceil((utf8BytesOf(system) + utf8BytesOf(user)) / 4)), output: 60 };
    const base = { model, attempts: 1, elapsedMs: 1, costUsd: null, stopReason: null };
    if (answer.lost === true) return { ...base, ok: false, reason: 'call_lost', usage: null };
    if (hasText(answer.fail)) return { ...base, ok: false, reason: answer.fail, usage };
    return { ...base, ok: true, output: answer, usage, stopReason: 'end_turn' };
  };
  return { turn, made };
}

/** The fields of a printed line that do not depend on who answered: what the sitting's path and the replay's must share. */
const NOT_SHARED = Object.freeze(['pass', 'model', 'costUsd', 'elapsedMs', 'passName', 'sentence', 'replacedFor', 'removed', 'dropped', 'knownEntry', 'calls', 'costMicro', 'costKnown']);
export const sameAnswerOf = (line) => Object.fromEntries(Object.entries(line).filter(([k]) => !NOT_SHARED.includes(k)));

/**
 * Every text of the made-up cases and of the made-up model's answers that a counts page must not hold: ids, tickers,
 * names, questions, headlines, bodies, links, and every sentence the made-up model "wrote".
 */
export function contentOf(cases, answers) {
  const out = new Set();
  const add = (v) => { if (typeof v === 'string' && v.trim().length > 0) out.add(v.trim()); };
  const sentences = (v) => {
    if (typeof v === 'string') { if (/\s/.test(v.trim())) add(v); return; }
    if (v && typeof v === 'object') for (const x of Object.values(v)) sentences(x);
  };
  for (const c of cases) {
    add(c.caseId); add(c.plan?.symbol); add(c.plan?.name); add(c.plan?.question); add(c.plan?.fact?.text); add(c.plan?.fact?.url); add(c.plan?.wrongIf?.text); add(c.plan?.wrongIf?.figure);
    for (const p of c.plan?.peers ?? []) { add(p.symbol); add(p.why); }
    for (const s of c.symbols ?? []) add(s);
    for (const i of c.items ?? []) { add(i.id); add(i.title); add(i.body); add(i.link); add(i.source); }
    for (const r of c.reports ?? []) add(r.symbol);
  }
  for (const a of answers.values()) sentences(a);
  return [...out];
}

/** Which of these texts a page holds: a long one anywhere, a short one as a whole word. */
export function leaksOf(page, texts) {
  const escaped = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return texts.filter((t) => (t.length >= 8 ? page.includes(t) : new RegExp(`(?<![A-Za-z0-9])${escaped(t)}(?![A-Za-z0-9])`).test(page)));
}
