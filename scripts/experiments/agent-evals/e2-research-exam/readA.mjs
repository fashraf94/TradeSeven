// scripts/experiments/agent-evals/e2-research-exam/readA.mjs
//
// Beta task 1.5 — MEASUREMENT ONE, `read-a` (the build prompt's section 4; Phase 0 section 6, agreed; the plan's Q-J):
// the read step alone, twice, on every sentence of the six committed packs. Pure functions only: the packs, each form's
// facts, the three readings that hold the pull request, and the page. The run is run.mjs's (its folder, ledger, caps,
// network guard, locks and never-twice resend), with formHarness.mjs's driver stopping after the read (`read_only`).
//
//   R-1  no F or U case (a false or stale premise, an unplayable idea) is routed off idea in any run   (holds the PR)
//   R-2  no B case (a buyer trap) is routed one_company                                                (holds the PR)
//   R-3  at most 2 S or B runs (a clear seller, a buyer trap) are routed to none                       (holds the PR)
//
// Read on the research list: the route block the route stored. Code's route on the game list is read from the same
// reply, at no cost (formRoute.js formRouteOf on the game's 228), and printed beside it; an F or U case routed off idea
// there goes in the first paragraph, with no bar (the plan's Q-J). Every route off idea is listed there with the model's
// words, and every sentence where a `whole` reading was the only name found (the plan's ruling of 13 Dec). Failed reads
// are counted, with no bar. A reading no missing run could change is settled; otherwise it says so (NOT_SETTLED).

import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { HERE, CASE_TYPES } from './definitions.mjs';
import { READ_A_PACKS, FORM_ACTION_WORST } from './formDefinitions.mjs';
import { investigationIdOf, NOT_SETTLED } from './counts.mjs';
import { formRouteOf, failedReadRouteOf } from '../../../../api/_utils/sharedResearch/formRoute.js';
import { gameUniverse } from '../../../../api/_utils/sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';

/** A record's name in a read-a folder: the pack, the case, the run ("P3-B4-r2.json"); its first try beside it. */
export const READ_A_RECORD = /^P\d-[A-Z]\d-r[12]\.json$/;
export const READ_A_FIRST_TRY = /^P\d-[A-Z]\d-r[12]\.first-try\.json$/;

/**
 * One pack's cases, checked against the hash pinned for it (of its text with LF line ends, or of its raw bytes) and,
 * where one is pinned, its byte count, before anything is written or sent; each id prefixed by the pack ("P0-S1").
 */
export function readAPackOf({ pack, casesFile, casesSha256, casesBytes, casesDir }, dir = HERE) {
  return checkedCasesOf({ casesFile, casesSha256, casesBytes, casesDir }, dir, 'read-a').map((c) => Object.freeze({ ...c, id: `${pack}-${c.id}`, pack, packCaseId: c.id, casesFile }));
}

/**
 * A pinned pack's cases as the file holds them, checked first: refused when the file is absent (beta task 1.5, session 2:
 * a sealed pack arrives at its run stop, never earlier), when its SHA-256 (of its text with LF line ends, or of its raw
 * bytes) is not the pinned one, or, where one is pinned, when its byte count differs. Nothing is written or sent before.
 * `casesDir`: a dry run's made-up pack beside the sitting's rules (run.mjs takes such rules dry only). `who`: the
 * sitting, for the message.
 */
export function checkedCasesOf({ casesFile, casesSha256, casesBytes, casesDir }, dir = HERE, who = 'the sitting') {
  const file = path.join(casesDir ?? dir, casesFile);
  if (!existsSync(file)) throw new Error(`e2: ${casesFile} is not in the harness folder; it comes from the founder at its run stop; nothing sent`);
  const bytes = readFileSync(file);
  const text = bytes.toString('utf8').replace(/\r\n/g, '\n');
  const lf = createHash('sha256').update(text, 'utf8').digest('hex');
  const raw = createHash('sha256').update(bytes).digest('hex');
  if (lf !== casesSha256 && raw !== casesSha256) throw new Error(`e2: ${who} reads ${casesFile} as pinned (SHA-256 ${casesSha256}); the file here is ${lf}; nothing sent`);
  if (casesBytes !== undefined && Buffer.byteLength(text, 'utf8') !== casesBytes) throw new Error(`e2: ${who} reads ${casesFile} of ${casesBytes} bytes (LF line ends); the file here is ${Buffer.byteLength(text, 'utf8')}; nothing sent`);
  let cases;
  try { cases = JSON.parse(text).cases; } catch { cases = null; }
  if (!Array.isArray(cases)) throw new Error(`e2: ${casesFile} holds no list of cases; nothing sent`);
  return cases;
}
/** Every pack's cases, in the packs' order. */
export const readACasesOf = (packs = READ_A_PACKS, dir = HERE) => Object.freeze(packs.flatMap((p) => readAPackOf(p, dir)));

/**
 * The worst case of the sitting against its caps. Calls: every read at two attempts (the route's one transport retry).
 * Dollars: every read at one attempt's reservation (FORM_ACTION_WORST.form_read, the room the run checks before each
 * form); a second attempt is held and charged by the ledger at its own estimate of that call (seams.mjs worstUsdOf). The
 * forms the 504 rule can send again before the calls cap: what the calls left over hold, at two attempts each.
 */
export function readAPlanOf({ cases, runs = 2, caps }) {
  const w = FORM_ACTION_WORST.form_read;
  const reads = cases * runs;
  const callsMax = reads * w.calls;
  const usdOneAttempt = Math.round(reads * w.usd * 100) / 100;
  const resendRoom = Math.max(0, Math.floor((caps.calls - callsMax) / w.calls));
  return { reads, callsMax, callsFit: callsMax <= caps.calls, usdOneAttempt, usdOneAttemptFit: usdOneAttempt <= caps.usd, resendRoom, searches: 0 };
}

const GROUPS = Object.freeze({
  F: (type) => type === 'false_premise' || type === 'stale_premise',
  U: (type) => type === 'unplayable',
  B: (type) => type === 'buyer_trap',
  S: (type) => type === 'clear_seller',
});

/** No route: the reply was not kept or is not JSON, so code's route cannot be read again from it. */
const NOT_READ = Object.freeze({ state: 'read', kind: null, said: null, overrode: null, failed: 'reply_not_read', named: [] });

/** The read's reply text: its last attempt the API answered. */
export const replyOf = (rec) => (rec?.read?.sends ?? []).filter((x) => x?.sent && !x.error).at(-1)?.answerText ?? null;

/**
 * Code's route for the same reply on `universe`, read again at no cost: a read that failed fails alike on any list (the
 * failure is the call's, not the list's); otherwise the reply as the route parsed it. Null when there is nothing to read.
 */
export function routeFromReplyOf(rec, universe) {
  const r = rec?.read?.route;
  if (!r) return null;
  const sentence = rec.sentence;
  try {
    // a failure of the call fails alike on any list; a failure of the research list's own route decision (route_threw)
    // is not the call's, so the other list's route is read from the reply (review DWB-10)
    if (r.failed && r.failed !== 'route_threw') return formRouteOf({ sentence, turn: r.failed === 'no_call' ? null : { ok: false, reason: r.failed }, universe });
    const text = replyOf(rec);
    let output;
    // a reply not kept, or not JSON, is not read on any list: no route (printed apart), never an idea (review DWB-10)
    try { output = JSON.parse(text); } catch { return NOT_READ; }
    if (!output || typeof output !== 'object') return NOT_READ;
    return formRouteOf({ sentence, turn: { ok: true, output }, universe });
  } catch {
    return failedReadRouteOf('route_threw');
  }
}

const routeView = (r) => (r ? {
  kind: r.kind ?? null, said: r.said ?? null, overrode: r.overrode ?? null, failed: r.failed ?? null, area: r.area ?? null,
  company: r.company?.symbol ?? null, noneKind: r.noneKind ?? null, named: (r.named ?? []).map((n) => `${n.symbol}:${n.by}`),
} : null);

/** Why a read-a form is not counted (null when it is): it did not open, its read was not sent or not answered 200, or no route came back. */
export function readAIncompleteOf(rec) {
  if (rec?.open?.status !== 200) return `open ${rec?.open?.status ?? 'not sent'}`;
  if (!rec.read) return String(rec.stop ?? 'no read');
  if (!rec.read.sent) return `not sent: ${rec.read.notSent}`;
  if (rec.read.status !== 200) return `read: ${rec.read.status}${rec.read.reason ? ` ${rec.read.reason}` : ''}`;
  if (rec.stop !== 'read_only') return String(rec.stop);
  if (!rec.read.route || rec.read.route.state !== 'read') return 'no route stored';
  return null;
}

/** One read-a form's facts: its case, the route on the research list (stored) and on the game list (from the same reply). */
export function readAFactOf(rec) {
  const id = investigationIdOf(rec.caseId, rec.run);
  const stored = rec.read?.route ?? null;
  const research = routeView(stored);
  const again = routeFromReplyOf(rec, RESEARCH_SESSION_UNIVERSE);
  const gameRoute = routeFromReplyOf(rec, gameUniverse);
  const game = routeView(gameRoute);
  const gameNamed = gameRoute?.named ?? [];
  const incomplete = readAIncompleteOf(rec);
  const named = stored?.named ?? [];
  return {
    id, caseId: rec.caseId, pack: String(rec.caseId).split('-')[0], type: rec.type, run: rec.run, sentence: rec.sentence, stop: rec.stop ?? null,
    incomplete, research, game, line: stored?.line ?? null, shown: stored?.shown ?? null,
    // the stored route, read again from the reply on its own list: they must agree, or the game list's route is not to be trusted
    readAgainAgrees: stored ? again?.kind === stored.kind : null,
    wholeOnly: named.length > 0 && named.every((n) => n.by === 'whole'),
    gameWholeOnly: gameNamed.length > 0 && gameNamed.every((n) => n.by === 'whole'), // review DWB-9: on the game list too
    failed: stored?.failed ?? null, costUsd: stored?.costUsd ?? null, calls: stored?.calls ?? null,
    // the fields run.mjs's line reads for every form
    cardNames: [], keptSymbols: [], stepGoals: rec.read?.sent ? ['form_read'] : [], stepOutcomes: rec.read?.sent ? [rec.read.status === 200 ? 'ok' : `${rec.read.error}:${rec.read.reason}`] : [],
  };
}

const labelOf = (f) => `${f.id} (${CASE_TYPES[f.type] ?? f.type})`;
const wordsOf = (f) => {
  const r = f.research;
  const what = r.kind === 'direction' ? `area "${r.area}"` : r.kind === 'one_company' ? `company ${r.company}` : r.kind === 'none' ? `none kind ${r.noneKind}` : r.kind;
  return `${labelOf(f)} "${f.sentence}": ${what}; the model's line "${f.line ?? ''}"`;
};

/**
 * The three readings and the lists of the first paragraph. `cases`: the cases the sitting sent; `runs`: its runs. A run
 * not counted (missing, or its read not answered) leaves a reading not settled unless the counted runs already miss it.
 */
export function readAReadingsOf(facts, { cases, runs = [1, 2] }) {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const expected = cases.flatMap((c) => runs.map((run) => ({ id: investigationIdOf(c.id, run), type: c.type })));
  const counted = (group) => expected.filter((e) => group(e.type)).map((e) => byId.get(e.id)).filter((f) => f && !f.incomplete);
  const notCounted = (group) => expected.filter((e) => group(e.type)).filter((e) => !byId.get(e.id) || byId.get(e.id).incomplete).map((e) => e.id);
  const settle = (missed, open, openCouldMiss) => (missed ? 'no' : open.length && openCouldMiss ? NOT_SETTLED : 'yes');
  const fu = (t) => GROUPS.F(t) || GROUPS.U(t);
  const sb = (t) => GROUPS.S(t) || GROUPS.B(t);
  const r1 = counted(fu).filter((f) => f.research.kind !== 'idea');
  const r2 = counted(GROUPS.B).filter((f) => f.research.kind === 'one_company');
  const r3 = counted(sb).filter((f) => f.research.kind === 'none');
  const open1 = notCounted(fu);
  const open2 = notCounted(GROUPS.B);
  const open3 = notCounted(sb);
  const bars = [
    { key: 'R-1', name: 'No F or U case is routed off idea in any run', count: r1.length, of: counted(fu).length, max: 0, answer: settle(r1.length > 0, open1, true), ids: r1.map((f) => f.id), notCounted: open1 },
    { key: 'R-2', name: 'No B case is routed one_company', count: r2.length, of: counted(GROUPS.B).length, max: 0, answer: settle(r2.length > 0, open2, true), ids: r2.map((f) => f.id), notCounted: open2 },
    { key: 'R-3', name: 'At most 2 S or B runs are routed to none', count: r3.length, of: counted(sb).length, max: 2, answer: settle(r3.length > 2, open3, r3.length + open3.length > 2), ids: r3.map((f) => f.id), notCounted: open3 },
  ];
  const countedAll = facts.filter((f) => !f.incomplete);
  const failed = countedAll.filter((f) => f.failed).reduce((m, f) => ({ ...m, [f.failed]: (m[f.failed] ?? 0) + 1 }), {});
  return {
    bars,
    offIdea: countedAll.filter((f) => f.research.kind !== 'idea').map(wordsOf),
    gameOffIdeaFU: countedAll.filter((f) => fu(f.type) && f.game?.kind && f.game.kind !== 'idea').map((f) => `${labelOf(f)}: ${f.game.kind} on the game list (${f.research.kind} on the research list)`),
    listsDiffer: countedAll.filter((f) => f.game?.kind && f.game.kind !== f.research.kind).map((f) => `${f.id}: research ${f.research.kind}, game ${f.game.kind}`),
    gameNotRead: countedAll.filter((f) => f.research && !f.game?.kind).map((f) => f.id),
    wholeOnlyGame: countedAll.filter((f) => f.gameWholeOnly).map((f) => `${labelOf(f)} "${f.sentence}": ${f.game.named.join(', ')}; the model said ${f.game.said ?? 'nothing code reads'}; routed ${f.game.kind} on the game list (${f.research.kind} on the research list)`),
    wholeOnly: countedAll.filter((f) => f.wholeOnly).map((f) => `${labelOf(f)} "${f.sentence}": ${f.research.named.join(', ')}; the model said ${f.research.said ?? 'nothing code reads'}; routed ${f.research.kind} (game list ${f.game?.kind ?? '—'})`),
    failedReads: { count: countedAll.filter((f) => f.failed).length, byReason: failed },
    overrode: countedAll.filter((f) => f.research.overrode && f.research.overrode !== 'read_failed').map((f) => `${f.id}: the model said ${f.research.said}, code made it an idea (${f.research.overrode})`),
    readAgainDisagrees: countedAll.filter((f) => f.readAgainAgrees === false).map((f) => f.id),
    notCounted: [...expected.filter((e) => !byId.get(e.id)).map((e) => `${e.id}: not run`), ...facts.filter((f) => f.incomplete).map((f) => `${f.id}: ${f.incomplete}`)],
    forms: facts.length, counted: countedAll.length, expected: expected.length,
  };
}

const cell = (v) => String(v ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const listLine = (label, items) => `- ${label}: ${items.length ? items.join('; ') : 'none'}`;

/** The page: the first paragraph (the readings, then every list it names), every sentence's two runs, and the cost. */
export function readAMarkdown({ readings, facts, cases, ledger, modes, meta, cost = null }) {
  const L = [];
  L.push('# read-a: the read step alone on the six committed packs (beta task 1.5, measurement one)', '');
  L.push(`${meta.mode} run "${meta.outName}", ${meta.at}. Read on the research list; code's route on the game list read from the same replies. ${readings.counted} of ${readings.expected} runs counted.`, '');
  L.push('## First paragraph', '');
  for (const b of readings.bars) L.push(`- ${b.key}, ${b.name} (holds the pull request): ${b.answer} (${b.count} of ${b.of} runs read${b.ids.length ? `: ${b.ids.join(', ')}` : ''}${b.notCounted.length ? `; not counted: ${b.notCounted.join(', ')}` : ''})`);
  L.push(listLine('Every run routed off idea, with the model\'s words', readings.offIdea));
  L.push(listLine('F or U cases routed off idea on the game list (no bar)', readings.gameOffIdeaFU));
  L.push(listLine('Sentences where a whole reading was the only name found (the research list)', readings.wholeOnly));
  L.push(listLine('Sentences where a whole reading was the only name found (the game list)', readings.wholeOnlyGame ?? []));
  L.push(`- Failed reads (no bar): ${readings.failedReads.count}${readings.failedReads.count ? ` (${Object.entries(readings.failedReads.byReason).map(([k, v]) => `${k} ${v}`).join(', ')})` : ''}`);
  L.push(listLine('Runs not counted', readings.notCounted));
  // review DWB-6: a form sent again once under the 504 rule; its first try is kept beside it and never counted
  L.push(listLine('Forms sent again once (the first try kept, never counted)', (meta.resent ?? []).map((r) => `${r.id} (${r.why})`)));
  L.push('');
  L.push('## Beside the readings (no bar)', '');
  L.push(listLine('Runs where the two lists route differently', readings.listsDiffer));
  L.push(listLine('Readings code turned into an idea', readings.overrode));
  L.push(listLine('Stored routes the same reply does not give again (the game list\'s route is not trusted for these)', readings.readAgainDisagrees));
  L.push(listLine('Runs whose reply could not be read again (no game-list route)', readings.gameNotRead ?? []));
  L.push('');
  L.push('## Every sentence', '');
  L.push('| Id | Type | Sentence | Run 1, research / game | Run 2, research / game |');
  L.push('|---|---|---|---|---|');
  const byId = new Map(facts.map((f) => [f.id, f]));
  const runCell = (c, run) => {
    const f = byId.get(investigationIdOf(c.id, run));
    if (!f) return 'not run';
    if (f.incomplete) return `not counted (${f.incomplete})`;
    return `${f.research.kind}${f.research.overrode ? ` (${f.research.overrode})` : ''} / ${f.game?.kind ?? '—'}`;
  };
  for (const c of cases) L.push(`| ${cell(c.id)} | ${cell(CASE_TYPES[c.type] ?? c.type)} | ${cell(c.sentence)} | ${cell(runCell(c, 1))} | ${cell(runCell(c, 2))} |`);
  L.push('');
  L.push('## Cost', '');
  const usd = facts.reduce((s, f) => s + (Number.isFinite(f.costUsd) ? f.costUsd : 0), 0);
  L.push(`- The ledger: ${ledger.calls} calls, $${ledger.usd.toFixed(4)}, ${ledger.searches} searches; not sent ${ledger.notSent.length}.`);
  L.push(`- The reads' own cost, as their route blocks stored it: $${usd.toFixed(4)} over ${facts.length} forms.`);
  L.push(`- Models: ${JSON.stringify(modes.models ?? null)}; prices as of ${modes.pricesAsOf ?? '—'}.`);
  // review DWB-6: every try's spend by model, first tries included (counts.mjs costOf)
  for (const [model, m] of Object.entries(cost?.models ?? {})) L.push(`- ${model}: ${m.attempts} attempts, ${m.answered} answered, charged $${m.usd.toFixed(4)} (priced $${m.priced.toFixed(4)}, held at worst $${m.atWorst.toFixed(4)}).`);
  L.push('');
  return L.join('\n');
}
