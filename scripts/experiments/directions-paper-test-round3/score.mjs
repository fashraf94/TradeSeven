// scripts/experiments/directions-paper-test-round3/score.mjs
//
// The Directions paper test, round 3 — THE SCORING STEP, the only file that reads the answer key. It runs only when
// every answer is saved (66 answers, none "not run", no STOP) and the key's SHA-256 is the attached file's. The scoring
// rules are counts.mjs's (scoreCovered, structuralOf, decisionOf), fixed before the first model call.
//
// normalizeKey turns the key's own layout into the shape counts.mjs scores against. The key was not opened before every
// answer was saved, so its layout was unseen when the rules were fixed: normalizeKey is written after the run, reads
// only the three class lists per covered direction, and is named as post-run in the report.
//
// WHAT IS WRITTEN (the run's folder): scores.json, counts only (no model text: round 1's quotesModel).
//
// USAGE: node scripts/experiments/directions-paper-test-round3/score.mjs --run <name>

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { die, writeVerbGrep } from '../directions-paper-test/lib.mjs';
import { quotesModel } from '../directions-paper-test/render.mjs';
import { modelTexts } from '../directions-paper-test-round2/render.mjs';
import { HERE, ANSWER_KEY, ANSWER_KEY_SHA256, COVERED, loadMap, sha256Of } from './arms.mjs';
import { scoreCovered, structuralOf, uncoveredOf, decisionOf } from './counts.mjs';
import { runFolder3, RUNS } from './run.mjs';
import { normSymbol } from '../../../api/_utils/practiceField/symbols.js';

export const ANSWERS_EXPECTED = 2 * 11 * RUNS;

/** A take's or a direction's words: lower case, every run of other characters one space (so ' and its curly twin agree). */
const wordsOf = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** A key company: an ORG: id has no ticker; a ticker goes through normSymbol, as plan names do. */
const keyCompany = (id, name) => ({ ticker: String(id ?? '').startsWith('ORG:') ? null : normSymbol(id), names: name ? [name] : [] });

/**
 * The key, normalized: { [n]: { accepted, context_only, reject_as_map_backed_picks } } for n in 1, 5, 10, each a list
 * of { ticker: string|null, names: string[] }. WRITTEN AFTER EVERY ANSWER WAS SAVED (the key's layout was unseen before).
 *
 * The key's layout (fixtures/answer_key.json): `cases`, each with the player's `take` and three lists. `accepted` and
 * `context_only` hold { company_id, company_name, role, claim_ids, grading_note }; `reject_as_map_backed_picks` holds
 * groups { company_ids[], reason }. A case carries no direction number, so its take is matched to the direction whose
 * text starts with the take's words (the key drops the direction's trailing question): exactly one direction per case,
 * no direction twice. Only the three lists are read: company_id (an ORG: id has no ticker) and company_name.
 */
export function normalizeKey(raw, directions) {
  if (!Array.isArray(raw?.cases)) throw new Error('normalizeKey: the key has no cases list');
  const out = {};
  for (const c of raw.cases) {
    const take = wordsOf(c.take);
    const hits = (directions ?? []).filter((d) => take.length > 0 && (wordsOf(d.text) === take || wordsOf(d.text).startsWith(`${take} `)));
    if (hits.length !== 1) throw new Error(`normalizeKey: a case's take matches ${hits.length} directions`);
    const { n } = hits[0];
    if (out[n]) throw new Error(`normalizeKey: two cases match direction ${n}`);
    out[n] = {
      accepted: (c.accepted ?? []).map((e) => keyCompany(e.company_id, e.company_name)),
      context_only: (c.context_only ?? []).map((e) => keyCompany(e.company_id, e.company_name)),
      reject_as_map_backed_picks: (c.reject_as_map_backed_picks ?? []).flatMap((g) => g.company_ids ?? [])
        .filter((id, i, all) => all.indexOf(id) === i).map((id) => keyCompany(id, null)),
    };
  }
  return out;
}

/**
 * The other reading, reported beside the pre-registered one (§9.5 classes a name the key lists twice by the first list:
 * accepted, context_only, reject). Here a name listed both as context_only and as a reject is a reject pick: the key's
 * "context only" read as "never as a pick". A pure key transform; the scoring code is unchanged.
 */
export function rejectFirst(key) {
  return Object.fromEntries(Object.entries(key).map(([n, k]) => {
    const rejected = new Set(k.reject_as_map_backed_picks.map((c) => c.ticker).filter(Boolean));
    return [n, { ...k, context_only: k.context_only.filter((c) => !(c.ticker && rejected.has(c.ticker))) }];
  }));
}

/** Every answer saved, none left unrun, no STOP: the key may be read. */
export function allSaved(results) {
  const a = results?.answers ?? [];
  return a.length === ANSWERS_EXPECTED && !a.some((r) => r.outcome === 'not_run' || r.outcome === 'not_sent') && !results.stop;
}

function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const run = process.argv[process.argv.indexOf('--run') + 1];
  if (!process.argv.includes('--run') || !run) die('--run <name> is required');
  const dir = runFolder3(run);
  const read = (name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
  const [inputs, retrieval, results] = [read('inputs.json'), read('retrieval.json'), read('results.json')];
  if (!allSaved(results)) die('every answer must be saved before the key is read');
  if (!existsSync(ANSWER_KEY)) die('the answer key is not in fixtures/');
  const buf = readFileSync(ANSWER_KEY);
  if (sha256Of(buf) !== ANSWER_KEY_SHA256) die('the answer key\'s SHA-256 is not the attached file\'s');
  const key = normalizeKey(JSON.parse(buf.toString('utf8')), inputs.directions);
  for (const n of COVERED) if (!key[n]) die(`the key has no case for direction ${n}`);
  const fixture = loadMap();
  if (!fixture.ok) die('the fixture\'s hash changed');
  const rowsById = Object.fromEntries(fixture.map.connections.map((r) => [r.link_id, r]));
  const candidates = new Set(inputs.candidates.map((c) => c.symbol));
  const covered = scoreCovered(results.answers, key, candidates);
  const uncovered = uncoveredOf(results.answers, { retrieval, rowsById, inputs });
  const other = scoreCovered(results.answers, rejectFirst(key), candidates);
  const scores = {
    session: inputs.session, decision: decisionOf(covered, uncovered), structural: structuralOf(key, candidates),
    B: covered.B, C: covered.C, perAnswer: covered.scored,
    rejectFirst: { reading: 'a name the key lists as context_only and as a reject is a reject pick', decision: decisionOf(other, uncovered), B: other.B, C: other.C },
    key: Object.fromEntries(COVERED.map((n) => [n, Object.fromEntries(Object.entries(key[n]).map(([k, list]) => [k, list.map((c) => c.ticker ?? c.names?.[0] ?? '?')]))])),
  };
  const text = `${JSON.stringify(scores, null, 1)}\n`;
  if (quotesModel(text, modelTexts(results))) die('scores.json would quote the model: nothing written');
  writeFileSync(path.join(dir, 'scores.json'), text);
  console.log(`decision: ${scores.decision.answer} (helps ${scores.decision.helps}, hurts ${scores.decision.hurts}); hits B ${covered.B.hits}/9, C ${covered.C.hits}/9 → ${dir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
