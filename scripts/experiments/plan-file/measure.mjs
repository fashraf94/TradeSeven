// scripts/experiments/plan-file/measure.mjs
//
// Beta task 2.1, the plan file: THE MEASUREMENT (build prompt section 4; rulings R1 and R10). It runs the plan's builder
// (api/_utils/ideaPlans/model.js planOf) over saved research forms, at no cost: no model call, no search, no network,
// nothing written. It reads only each record's case `type` and what the route stored for it (`stored.session`, the form
// session, and `stored.record`, its research record, which ruling R1 made a builder input). It never opens a key, blind,
// marks or cases file, and it reads no directions folder. Each run folder is named on the command line; nothing is
// globbed.
//
//   node scripts/experiments/plan-file/measure.mjs count <sitting>=<run folder> [...]
//       the plans the forms would start: how many, refused by code, entries per plan (fewest, middle, most), plans with
//       at least one map peer, entries by kind, map peers due for re-check; each plan built at its form's own last
//       update (form.updatedAt), the time the form finished
//   node scripts/experiments/plan-file/measure.mjs compare <sitting>=<folder A>,<folder B> [...]
//       form by form, A then B: every form whose END STATE differs (complete, incomplete with a chosen stock, waiting at
//       the choice, blocked, incomplete with no choice), listed by sitting apart from the map-peer counts; and whether
//       each form is the same once its server-minted ids are numbered in order (the same-counts proof of ruling R1)

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { planOf } from '../../../api/_utils/ideaPlans/model.js';
import { PEER_MAP_META } from '../../../api/_utils/sharedResearch/peerMapData.js';
import { etDateOf } from '../../../api/_utils/sharedResearch/session.js';

const RECORD_FILE = /^[A-Z]\d-r[12]\.json$/;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** One run folder's forms: { id, type, session, record }, by file name. Only `type` and `stored` are read. */
export function formsIn(folder) {
  return readdirSync(path.join(folder, 'records')).filter((f) => RECORD_FILE.test(f)).sort().map((f) => {
    const { type, stored } = JSON.parse(readFileSync(path.join(folder, 'records', f), 'utf8'));
    return { id: f.replace('.json', ''), type, session: stored?.session ?? null, record: stored?.record ?? null };
  });
}

/** A form's end state, in the Phase 0 report's classes. */
export function endStateOf(form) {
  if (!form) return 'no_form';
  if (form.state === 'complete') return 'complete';
  if (form.choice && form.state === 'incomplete') return 'incomplete_with_choice';
  if (form.choice) return `running_with_choice:${form.next}`;
  if (form.next === 'choose') return form.blocked ? `no_choice_blocked:${form.blocked}` : (form.candidates?.length ? 'waiting_at_choice' : 'no_choice_no_candidate');
  if (form.state === 'incomplete') return `incomplete_no_choice${form.blocked ? `:${form.blocked}` : ''}`;
  return `other:${form.state}/${form.next}`;
}

const tally = (xs) => xs.reduce((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {});
const middleOf = (sorted) => (sorted.length ? sorted[Math.floor(sorted.length / 2)] : null);

/** The plan a form would start, built at the form's own finish time. */
export function planOfForm({ session, record }) {
  return planOf({ session, record, userId: session.userId, nowIso: session.form.updatedAt });
}

/** Sessions where one link carries two different publication dates across the steps' searches (ruling R1's date). */
function linksWithTwoDates(session) {
  const seen = new Map();
  const two = new Set();
  for (const e of Array.isArray(session?.exchanges) ? session.exchanges : []) {
    if (e?.who !== 'partner' || e.kind !== 'step') continue;
    for (const it of e.retrieval?.items ?? []) {
      if (typeof it?.url !== 'string' || typeof it.publishedDate !== 'string' || !it.publishedDate) continue;
      if (seen.has(it.url) && seen.get(it.url) !== it.publishedDate) two.add(it.url);
      seen.set(it.url, it.publishedDate);
    }
  }
  return two.size;
}

export function countOf(sets) {
  const rows = sets.flatMap(([sitting, folder]) => formsIn(folder).map((f) => ({ sitting, ...f })));
  const built = rows.map((r) => ({ ...r, out: planOfForm(r) }));
  const plans = built.filter((r) => r.out.ok).map((r) => ({ ...r, plan: r.out.plan }));
  const perPlan = plans.map((r) => r.plan.known.length).sort((a, b) => a - b);
  const kindOf = (k) => (k.kind === 'fact' ? 'fact' : `peer_${k.source.from === 'map' ? 'map' : 'research'}`);
  const entries = plans.flatMap((r) => r.plan.known.map(kindOf));
  const mapPeersOnForms = plans.flatMap((r) => (r.plan.research.fields.peers.items ?? []).filter((p) => p.from === 'map'));
  const days = rows.map((r) => r.session.form.updatedAt).sort();
  return {
    forms: rows.length,
    bySitting: tally(rows.map((r) => r.sitting)),
    endStates: tally(rows.map((r) => endStateOf(r.session.form))),
    plans: plans.length,
    refused: tally(built.filter((r) => !r.out.ok).map((r) => r.out.code)),
    entriesPerPlan: { fewest: perPlan[0] ?? null, middle: middleOf(perPlan), most: perPlan.at(-1) ?? null, counts: tally(perPlan) },
    plansWithAMapPeer: plans.filter((r) => r.plan.known.some((k) => k.source.from === 'map')).length,
    entriesByKind: tally(entries),
    mapPeersOnTheForms: mapPeersOnForms.length,
    mapPeersDueForRecheck: mapPeersOnForms.filter((p) => p.dueForRecheck === true).length,
    mapPeerEntriesDueForRecheck: plans.reduce((n, r) => {
      const due = new Set((r.plan.research.fields.peers.items ?? []).filter((p) => p.from === 'map' && p.dueForRecheck === true).map((p) => p.linkId));
      return n + r.plan.known.filter((k) => k.source.from === 'map' && due.has(k.source.linkId)).length;
    }, 0),
    researchPeersOnPlans: plans.reduce((n, r) => n + (r.plan.research.fields.peers.items ?? []).filter((p) => p.from !== 'map').length, 0),
    sessionsWithALinkOfTwoDates: rows.filter((r) => linksWithTwoDates(r.session) > 0).length,
    mapPeerExpiresOn: tally(mapPeersOnForms.map((p) => p.expiresOn ?? 'none')),
    // the clock: a replay sets it to each saved request's own time, so the route's "today" (US Eastern) is the sitting's
    clockBySitting: Object.fromEntries(Object.keys(tally(rows.map((r) => r.sitting))).map((s) => {
      const t = rows.filter((r) => r.sitting === s).map((r) => r.session.form.updatedAt).sort();
      return [s, { firstFinished: t[0], lastFinished: t.at(-1), etDays: Object.keys(tally(t.map(etDateOf))).sort() }];
    })),
    formsFinished: { first: days[0] ?? null, last: days.at(-1) ?? null },
  };
}

/** A form with its server-minted ids numbered by first appearance: two replays of one form compare equal. */
const canonical = (form) => {
  const ids = new Map();
  return JSON.stringify(form).replace(UUID, (x) => { if (!ids.has(x)) ids.set(x, `id${ids.size + 1}`); return ids.get(x); });
};
const mapPeersOf = (form) => (form?.fields?.peers?.items ?? []).filter((p) => p.from === 'map').map((p) => p.symbol);

export function compareOf(pairs) {
  return pairs.map(([sitting, a, b]) => {
    const A = new Map(formsIn(a).map((f) => [f.id, f]));
    const B = new Map(formsIn(b).map((f) => [f.id, f]));
    const ids = [...new Set([...A.keys(), ...B.keys()])].sort();
    const changed = [];
    const mapPeerChanges = [];
    let same = 0;
    for (const id of ids) {
      const fa = A.get(id)?.session?.form ?? null;
      const fb = B.get(id)?.session?.form ?? null;
      const ea = endStateOf(fa);
      const eb = endStateOf(fb);
      if (ea !== eb || (fa?.choice?.symbol ?? null) !== (fb?.choice?.symbol ?? null)) changed.push({ id, type: (B.get(id) ?? A.get(id)).type, from: ea, to: eb, choiceFrom: fa?.choice?.symbol ?? null, choiceTo: fb?.choice?.symbol ?? null });
      const ma = mapPeersOf(fa).join(' ');
      const mb = mapPeersOf(fb).join(' ');
      if (ma !== mb) mapPeerChanges.push({ id, from: ma || '-', to: mb || '-' });
      if (fa && fb && canonical(fa) === canonical(fb)) same += 1;
    }
    return { sitting, forms: ids.length, sameOnceIdsAreNumbered: same, endStateChanges: changed, mapPeerChanges };
  });
}

const parseSet = (arg) => {
  const i = arg.indexOf('=');
  if (i <= 0) throw new Error(`measure: give each set as <sitting>=<folder>, not ${arg}`);
  return [arg.slice(0, i), ...arg.slice(i + 1).split(',')];
};

const [mode, ...args] = process.argv.slice(2);
if (mode === 'count' || mode === 'compare') {
  const sources = PEER_MAP_META.sources.map((s) => ({ id: s.id, file: s.file, revision: s.revision, revisedOn: s.revisedOn ?? null, asOf: s.asOf ?? null }));
  const out = mode === 'count' ? countOf(args.map(parseSet)) : compareOf(args.map(parseSet));
  console.log(JSON.stringify({ mode, peerMapSources: sources, result: out }, null, 2));
}
