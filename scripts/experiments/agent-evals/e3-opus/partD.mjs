// scripts/experiments/agent-evals/e3-opus/partD.mjs
//
// PART D: E1's arm-B requests for 10 nights, both archetypes, 3 draws each (60 calls), on Opus 5.5 through the product's
// own seat with only the model changed; graded by E1's own code on these 10 nights only, Sonnet's side re-counted from
// E1's own records of the same 60 labels.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { AGENT_MODEL_SEAT } from '../../../../api/_utils/practiceField/agentRun.js';
import { buildMandateRequest } from '../../../../api/_utils/mandateModelCall.js';
import { sha256Of, requestKeyOf, callLabelOf } from '../e1-desk-audit/requests.mjs';
import { groupCounts, jaccard } from '../e1-desk-audit/counts.mjs';
import { OPUS, PART_D_NIGHTS, PART_D_DESKS, PART_D_DRAWS, ON_LINE_EPS } from './definitions.mjs';
import { changedPaths } from './partR.mjs';

/** The product's seat with only the model changed. */
export const opusSeatOf = (seat = AGENT_MODEL_SEAT) => Object.freeze({ ...seat, model: OPUS });

/** Every label of Part D: <night>.<desk>.B.d<draw>. */
export const partDLabels = (nights = PART_D_NIGHTS, desks = PART_D_DESKS, draws = PART_D_DRAWS) =>
  nights.flatMap((n) => desks.flatMap((d) => Array.from({ length: draws }, (_, i) => callLabelOf(requestKeyOf(n, d, 'B'), i + 1))));

/**
 * One saved request file checked: its content's SHA-256 (E1's sha256Of) equals the file's own and the manifest's for each
 * draw. Returns the problems ([] when it holds).
 */
export function manifestProblems(file, manifest, draws = PART_D_DRAWS) {
  const out = [];
  const sha = sha256Of(file.content);
  if (sha !== file.sha256) out.push(`${file.key}: content hashes to ${sha.slice(0, 12)}, the file says ${String(file.sha256).slice(0, 12)}`);
  for (let d = 1; d <= draws; d += 1) {
    const label = callLabelOf(file.key, d);
    if (manifest[label] !== sha) out.push(`${label}: the manifest says ${String(manifest[label]).slice(0, 12)}, the content hashes to ${sha.slice(0, 12)}`);
  }
  return out;
}

/** The 20 saved request files of the 10 nights, read from E1's run folder and checked against E1's committed manifest. */
export function loadPartDRequests(e1RunDir, manifest, nights = PART_D_NIGHTS, desks = PART_D_DESKS) {
  const files = {};
  const problems = [];
  for (const n of nights) {
    for (const d of desks) {
      const key = requestKeyOf(n, d, 'B');
      const p = path.join(e1RunDir, 'requests', `${key}.json`);
      if (!existsSync(p)) { problems.push(`${key}: no saved request`); continue; }
      const file = JSON.parse(readFileSync(p, 'utf8'));
      if (file.key !== key) problems.push(`${key}: the file names ${file.key}`);
      problems.push(...manifestProblems(file, manifest));
      files[key] = file;
    }
  }
  return { files, problems };
}

/** The request each seat would send for `content` (mandateModelCall.js buildMandateRequest), and where they differ. */
export function seatDiffOf(content, a = AGENT_MODEL_SEAT, b = opusSeatOf(a)) {
  const ra = buildMandateRequest(a, content);
  const rb = buildMandateRequest(b, content);
  return { a: ra, b: rb, changed: changedPaths(ra, rb) };
}

/** A record's drafted names: every name in its counted drafts (E1's rerun-agreement set). Null for a draw not accepted. */
export const draftedOf = (rec) => (rec?.accepted ? [...new Set(rec.drafts.filter((d) => d.counted).flatMap((d) => d.names))] : null);

const pts = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? (a - b) * 100 : null);
const atLeast = (v, line) => Number.isFinite(v) && v >= line - ON_LINE_EPS;
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Readings 3, 4 and 5 (interpretations 11 and 12), from both sides' records of the same labels and E1's tables. */
export function partDReadings(sonnetRecs, opusRecs, tables, { nights = PART_D_NIGHTS, desks = PART_D_DESKS } = {}) {
  const pooled = (recs, night, desk) => {
    const sets = recs.filter((r) => r.night === night && (desk === null || r.deskKey === desk) && r.arm === 'B').map(draftedOf).filter((x) => x !== null);
    return sets.length ? [...new Set(sets.flat())] : null;
  };
  // 3: per night and desk, all draws pooled
  const pairs = [];
  for (const night of nights) for (const desk of desks) {
    const s = pooled(sonnetRecs, night, desk);
    const o = pooled(opusRecs, night, desk);
    pairs.push({ night, desk, sonnet: s, opus: o, jaccard: s && o ? jaccard(s, o) : null });
  }
  const counted = pairs.filter((p) => p.jaccard !== null);
  const meanJ = mean(counted.map((p) => p.jaccard));
  const perNight = nights.map((night) => {
    const s = pooled(sonnetRecs, night, null); const o = pooled(opusRecs, night, null);
    return { night, jaccard: s && o ? jaccard(s, o) : null };
  });
  const r3 = { pairs, counted: counted.length, meanJaccard: meanJ, perNightBothDesks: perNight, meanPerNightBothDesks: mean(perNight.filter((x) => x.jaccard !== null).map((x) => x.jaccard)), answer: meanJ === null ? 'too few to tell' : meanJ < 0.5 ? 'true' : 'not true' };

  // E1's counts on these nights, each side
  const g = (recs, deskKey) => groupCounts(recs, tables, { deskKey, arm: 'B' });
  const counts = Object.fromEntries(desks.map((d) => [d, { sonnet: g(sonnetRecs, d), opus: g(opusRecs, d) }]));

  // 4: TF uptrend share or DV no-shared-sector share, 10 points above
  const tfS = counts.TF.sonnet.identity.model.uptrend.share; const tfO = counts.TF.opus.identity.model.uptrend.share;
  const dvS = counts.DV.sonnet.spread.model.share; const dvO = counts.DV.opus.spread.model.share;
  const r4 = {
    tf: { sonnet: tfS, opus: tfO, gapPts: pts(tfO, tfS), room: Number.isFinite(tfS) ? (1 - tfS) * 100 : null },
    dv: { sonnet: dvS, opus: dvO, gapPts: pts(dvO, dvS), room: Number.isFinite(dvS) ? (1 - dvS) * 100 : null },
  };
  r4.answer = atLeast(r4.tf.gapPts, 10) || atLeast(r4.dv.gapPts, 10) ? 'true' : (r4.tf.gapPts === null && r4.dv.gapPts === null ? 'too few to tell' : 'not true');

  // 5: share of drafted names inside the card's watchlist (non-empty watchlist nights), pooled over the desks
  const share = (side) => {
    const ins = desks.reduce((s, d) => s + (counts[d][side].copying?.nonEmpty.inside ?? 0), 0);
    const all = desks.reduce((s, d) => s + (counts[d][side].copying?.nonEmpty.names ?? 0), 0);
    return { inside: ins, names: all, share: all ? ins / all : null };
  };
  const s5 = share('sonnet'); const o5 = share('opus');
  const r5 = {
    sonnet: s5, opus: o5, gapPts: pts(s5.share, o5.share), room: Number.isFinite(s5.share) ? s5.share * 100 : null,
    byDesk: Object.fromEntries(desks.map((d) => [d, { sonnet: counts[d].sonnet.copying?.nonEmpty.share ?? null, opus: counts[d].opus.copying?.nonEmpty.share ?? null }])),
  };
  r5.answer = atLeast(r5.gapPts, 20) ? 'true' : r5.gapPts === null ? 'too few to tell' : 'not true';
  return { r3, r4, r5, counts };
}
