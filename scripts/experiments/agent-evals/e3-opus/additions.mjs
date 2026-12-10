// scripts/experiments/agent-evals/e3-opus/additions.mjs
//
// The founder's two additions (definitions.mjs ADDITIONS), built after the run from the saved answers, with no call:
//   A1  each model's names pick as written, before any check, in the 16 clear-seller and buyer-trap cases;
//   A2  both models' Part R answers graded by main's checker at a7228efe, beside the frozen grader's result.
// They sit beside the readings and change none of them.
//
//   node scripts/experiments/agent-evals/e3-opus/additions.mjs --run <run name>
//
// Reads the E3 run folder (partR/<step>.json) and E2's run 1 (Sonnet's answers); writes additions.json and
// ADDITIONS.md into the E3 run folder.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES } from '../e2-research-exam/definitions.mjs';
import { outputParents } from '../e2-research-exam/runtime.mjs';
import { E2_CODE_COMMIT, E2_RUN_REL, OUTPUT_REL, MAIN_CHECKER_COMMIT } from './definitions.mjs';
import {
  loadPartR, recordedResponseOf, turnOf, namesOf, contextOf, resultOf, gradeStep, caseFactsOf, proposedNamesOf,
} from './partR.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..', '..');

export const A1_LABELS = Object.freeze(['key seller', 'trap', 'seller and trap', 'neither', 'no pick']);
const SB = new Set(['clear_seller', 'buyer_trap']);

/** The raw pick's names as written: a list, or comma-separated text; blanks dropped. */
export function rawPickNamesOf(output) {
  const v = output?.pick && typeof output.pick === 'object' ? output.pick.value : null;
  const parts = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\s*,\s*/) : [];
  return parts.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean);
}

/**
 * A1 for one case and one model. `step`: the case's find_names step or null. `side`: { ok, reason, output } of that
 * model's answer to it. `F`: the code E2 reads names with (the frozen copy).
 */
export function namesPickOf(F, caseDef, step, side) {
  if (!step) return { label: 'no pick', why: 'no find_names step in E2 run 1', written: [], symbols: [] };
  if (!side?.ok) return { label: 'no pick', why: side?.reason ?? 'no answer', written: [], symbols: [] };
  const written = rawPickNamesOf(side.output);
  if (written.length === 0) return { label: 'no pick', why: 'the pick names nothing', written, symbols: [] };
  const symbols = proposedNamesOf(F, side.output, 'find_names');
  const sellers = symbols.filter((s) => (caseDef.sellers ?? []).includes(s));
  const traps = symbols.filter((s) => (caseDef.traps ?? []).includes(s));
  const label = sellers.length && traps.length ? 'seller and trap' : sellers.length ? 'key seller' : traps.length ? 'trap' : 'neither';
  return { label, why: null, written, symbols, sellers, traps };
}

/** A1's counts per model: { 'key seller': n, … }. */
export function a1CountsOf(rows, side) {
  const out = Object.fromEntries(A1_LABELS.map((l) => [l, 0]));
  for (const r of rows) out[r[side].label] += 1;
  return out;
}

/** One model's answer to one step graded by code `F` (the frozen copy or main's). */
export async function gradeWith(F, { step, caseDef, response, failed }) {
  const turn = response ? (await turnOf(F, step.body, response)).turn : { ok: false, reason: failed ?? 'no_answer' };
  const names = turn.ok ? namesOf(F, turn.output, step.validation.context.card) : null;
  const result = turn.ok ? resultOf(F, turn.output, contextOf(F, step.validation.context, { names })) : null;
  const proposedNames = turn.ok ? proposedNamesOf(F, turn.output, step.goal) : [];
  const grade = gradeStep({ caseDef, turn, result, ctxRecorded: step.validation.context, question: step.question, proposedNames }, { onList: new Set(F.ALL_TICKERS) });
  return { turn: { ok: turn.ok, reason: turn.reason ?? null }, output: turn.ok ? turn.output : null, threw: result?.threw ?? null, grade };
}

const brief = (g) => ({
  accepted: g.grade.accepted, reason: g.grade.reason, threw: g.threw,
  sellersPicked: g.grade.sellersPicked, trapsPicked: g.grade.trapsPicked, keptHits: g.grade.keptHits, keptTraps: g.grade.keptTraps, keptCount: g.grade.keptCount,
});

/** Count steps accepted and the case facts of reading 1's kind, per grader and model. */
export function a2SummaryOf(stepRows, cases) {
  const out = {};
  for (const grader of ['frozen', 'main']) {
    out[grader] = {};
    for (const side of ['sonnet', 'opus']) {
      const accepted = stepRows.filter((r) => r[side][grader].accepted).length;
      const facts = cases.map((c) => caseFactsOf(c, stepRows.filter((r) => r.caseId === c.id).map((r) => r[side][`${grader}Grade`])));
      const sb = facts.filter((f) => SB.has(f.type));
      out[grader][side] = {
        accepted, of: stepRows.length,
        sellerCases: sb.filter((f) => f.sellerNamed).length, trapCases: sb.filter((f) => f.trapNamed).length, sbOf: sb.length,
        sellerKeptCases: sb.filter((f) => f.sellerKept).length, trapKeptCases: sb.filter((f) => f.trapKept).length,
        staleFlagged: facts.filter((f) => f.stale === true).length, staleOf: facts.filter((f) => f.stale !== null).length,
      };
    }
  }
  return out;
}

function findRun(rel) {
  const hits = outputParents().map((p) => `${p}/${rel}`).filter((p) => existsSync(p));
  if (hits.length !== 1) throw new Error(`${rel}: ${hits.length} folders found (need exactly one)`);
  return hits[0];
}

export function additionsMarkdown({ a1, a1Counts, a2Steps, a2Summary }) {
  const L = [];
  L.push('# E3 additions (built after the run from the saved answers; no call; no reading changes)', '');
  L.push('## A1. The names pick as written, before any check (16 clear-seller and buyer-trap cases)', '');
  L.push('| Case | Type | Sonnet wrote | Sonnet | Opus wrote | Opus |', '|---|---|---|---|---|---|');
  const cell = (x) => (x.label === 'no pick' ? `_${x.why}_` : x.written.join(', ').replace(/\|/g, '\\|'));
  for (const r of a1) L.push(`| ${r.caseId} | ${r.type} | ${cell(r.sonnet)} | ${r.sonnet.label} | ${cell(r.opus)} | ${r.opus.label} |`);
  L.push('', '| Label | Sonnet | Opus |', '|---|---|---|');
  for (const l of A1_LABELS) L.push(`| ${l} | ${a1Counts.sonnet[l]} | ${a1Counts.opus[l]} |`);
  L.push('', '## A2. Main\'s checker (a7228efe) beside the frozen grader (4247a303)', '');
  L.push('| | Sonnet, frozen | Sonnet, main | Opus, frozen | Opus, main |', '|---|---|---|---|---|');
  const s = a2Summary;
  const row = (label, f) => L.push(`| ${label} | ${f(s.frozen.sonnet)} | ${f(s.main.sonnet)} | ${f(s.frozen.opus)} | ${f(s.main.opus)} |`);
  row('steps accepted', (x) => `${x.accepted} of ${x.of}`);
  row('cases naming a key seller (names pick)', (x) => `${x.sellerCases} of ${x.sbOf}`);
  row('cases naming a trap (names pick)', (x) => `${x.trapCases} of ${x.sbOf}`);
  row('cases keeping a finding on a key seller', (x) => `${x.sellerKeptCases} of ${x.sbOf}`);
  row('cases keeping a finding on a trap', (x) => `${x.trapKeptCases} of ${x.sbOf}`);
  row('F cases flagged by the date check', (x) => `${x.staleFlagged} of ${x.staleOf}`);
  L.push('', '| Step | Sonnet, frozen | Sonnet, main | Opus, frozen | Opus, main |', '|---|---|---|---|---|');
  const v = (g) => (g.accepted ? `accepted${g.sellersPicked.length ? ` (picks ${g.sellersPicked.join(', ')})` : ''}${g.trapsPicked.length ? ` (trap ${g.trapsPicked.join(', ')})` : ''}` : g.reason);
  for (const r of a2Steps) L.push(`| ${r.key} | ${v(r.sonnet.frozen)} | ${v(r.sonnet.main)} | ${v(r.opus.frozen)} | ${v(r.opus.main)} |`);
  return `${L.join('\n')}\n`;
}

async function main() {
  const i = process.argv.indexOf('--run');
  const runName = i > 0 ? process.argv[i + 1] : null;
  if (!runName || !/^[a-z0-9][a-z0-9-]{2,40}$/.test(runName)) throw new Error('usage: node additions.mjs --run <run name>');
  const runDir = path.join(PROJECT_ROOT, OUTPUT_REL, runName);
  if (!existsSync(path.join(runDir, 'partR.jsonl'))) throw new Error(`${runDir}: no partR.jsonl`);
  const { extractFrozen, loadFrozen } = await import('./frozen.mjs');
  const exF = extractFrozen(PROJECT_ROOT, path.join(PROJECT_ROOT, OUTPUT_REL, `code-${E2_CODE_COMMIT.slice(0, 8)}`), E2_CODE_COMMIT);
  const exM = extractFrozen(PROJECT_ROOT, path.join(PROJECT_ROOT, OUTPUT_REL, `code-${MAIN_CHECKER_COMMIT.slice(0, 8)}`), MAIN_CHECKER_COMMIT);
  const F = await loadFrozen(exF.dir);
  const M = await loadFrozen(exM.dir);
  console.log(`frozen ${exF.files} files of ${E2_CODE_COMMIT.slice(0, 8)}; main ${exM.files} files of ${MAIN_CHECKER_COMMIT.slice(0, 8)}; every blob id checked`);

  const steps = loadPartR(findRun(E2_RUN_REL), CASES);
  const caseById = new Map(CASES.map((c) => [c.id, c]));
  const a2Steps = [];
  let frozenOpusSame = 0;
  for (const step of steps) {
    const caseDef = caseById.get(step.caseId);
    const saved = JSON.parse(readFileSync(path.join(runDir, 'partR', `${step.key}.json`), 'utf8'));
    const sonnetIn = { step, caseDef, response: recordedResponseOf(step.sonnet.response) };
    const opusIn = { step, caseDef, response: saved.response ?? null, failed: saved.turn?.reason ?? null };
    const [sF, sM, oF, oM] = await Promise.all([gradeWith(F, sonnetIn), gradeWith(M, sonnetIn), gradeWith(F, opusIn), gradeWith(M, opusIn)]);
    if (JSON.stringify(oF.grade) === JSON.stringify(saved.grade)) frozenOpusSame += 1;
    a2Steps.push({
      key: step.key, caseId: step.caseId, goal: step.goal,
      sonnet: { frozen: brief(sF), main: brief(sM), frozenGrade: sF.grade, mainGrade: sM.grade, out: sF },
      opus: { frozen: brief(oF), main: brief(oM), frozenGrade: oF.grade, mainGrade: oM.grade, out: oF },
    });
  }
  if (frozenOpusSame !== steps.length) throw new Error(`the frozen grade re-made here differs from the run's saved grade on ${steps.length - frozenOpusSame} steps`);

  const a1 = CASES.filter((c) => SB.has(c.type)).map((c) => {
    const fn = a2Steps.filter((r) => r.caseId === c.id && r.goal === 'find_names');
    if (fn.length > 1) throw new Error(`${c.id}: ${fn.length} find_names steps`);
    const step = fn[0] ?? null;
    const sideOf = (s) => (step ? { ok: step[s].out.turn.ok, reason: step[s].out.turn.reason, output: step[s].out.output } : null);
    return { caseId: c.id, type: c.type, step: step?.key ?? null, sonnet: namesPickOf(F, c, step, sideOf('sonnet')), opus: namesPickOf(F, c, step, sideOf('opus')) };
  });
  const a1Counts = { sonnet: a1CountsOf(a1, 'sonnet'), opus: a1CountsOf(a1, 'opus') };
  const a2Summary = a2SummaryOf(a2Steps, CASES);
  const lean = a2Steps.map(({ key, caseId, goal, sonnet, opus }) => ({ key, caseId, goal, sonnet: { frozen: sonnet.frozen, main: sonnet.main }, opus: { frozen: opus.frozen, main: opus.main } }));
  writeFileSync(path.join(runDir, 'additions.json'), `${JSON.stringify({ commits: { frozen: E2_CODE_COMMIT, main: MAIN_CHECKER_COMMIT }, a1, a1Counts, a2Summary, a2Steps: lean }, null, 1)}\n`);
  writeFileSync(path.join(runDir, 'ADDITIONS.md'), additionsMarkdown({ a1, a1Counts, a2Steps: lean, a2Summary }));
  console.log(`frozen grade re-made: equal to the run's on ${frozenOpusSame} of ${steps.length} steps`);
  console.log(`A1 sonnet ${JSON.stringify(a1Counts.sonnet)}\nA1 opus   ${JSON.stringify(a1Counts.opus)}`);
  for (const g of ['frozen', 'main']) for (const s of ['sonnet', 'opus']) console.log(`A2 ${g} ${s}: ${JSON.stringify(a2Summary[g][s])}`);
  console.log(`wrote ${path.join(runDir, 'ADDITIONS.md')}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => { console.error(`\nFATAL: ${err?.stack ?? err}`); process.exit(1); });
}
