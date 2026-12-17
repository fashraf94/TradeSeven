// scripts/experiments/agent-evals/e2-research-exam/formReplay.run.mjs
//
// The research form's exam — A REPLAY OF A SAVED SITTING, with no model call and no search (the repair round's Step 2).
// Each investigation of a saved run folder goes through the route again, in dry mode, on the sitting's own driver: every
// model reply and every search result is the one the saved run got, in its order, and the clock reads the saved time of
// each request. The saved replies cite the finding ids minted in their own run, so each reply's ids are mapped to the
// ids this replay minted, by the order the prompts list them.
//
//   E2_REPLAY_FROM=<a saved run folder>  E2_REPLAY_OUT_ROOT=<a scratch folder>  E2_REPLAY_SNAPSHOT=<the saved snapshot>
//   E2_SITTING=form-a2|form-a2-fresh  E2_OUT=<folder name>  [E2_CASES_FILE=cases.fresh-1.json]
//   (a sitting of the form's first words never runs again: its saved replies are replayed under the repair round's
//   sitting on the same cases, form-a2 for form-a and form-a2-fresh for form-a-fresh)
//   [E2_REPLAY_READING=as-saved|event|condition]   (the claim given to every find reply; as-saved changes nothing)
//   [E2_REPLAY_IFRIGHT=gains|as-saved]   (the second repair round: a saved reply carries no `ifRight`, so for the replay
//   only each find candidate and link entry with none is read as gains, the default; as-saved leaves them unmarked, which
//   the product reads as not gaining — review R6-H5)
//   (the second repair round's sittings: form-a2's replies under form-a3, form-a2-fresh's under the replay-only
//   form-a3-fresh, form-a2-fresh2's under form-a3-fresh2)
//   node C:/Users/fashr/portfolio-duel/node_modules/vitest/vitest.mjs run --config <this folder>/vitest.replay.config.mjs
//
// A replay is exact while the route asks for the same kind of step with the same search queries as the saved run. Where
// it asks for anything the saved run never got (another kind of step, a step past the saved ones, another query), that
// form stops there: its step fails as an unanswered request, and the replay's own log names the step.
//
// Beta task 1.5: a sentence form now opens with its read (one request, no search, no step), which no saved run made. The
// replay answers it apart, as an idea at no cost (the form then runs main's steps, rule 3), and never counts it as a
// step: the saved steps keep their numbers and their replies.

import { it, expect, vi } from 'vitest';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import path from 'node:path';

vi.mock('../../../../api/_utils/callRecords/mode.js', async () => (await import('./mocks.mjs')).gateAllowlist());
vi.mock('../../../../api/_utils/hypothesisRecords/gate.js', async () => (await import('./mocks.mjs')).gateIdeaRecords());
vi.mock('../../../../api/_utils/security.js', async () => (await import('./mocks.mjs')).gateSecurity());
vi.mock('../../../../api/_utils/authMiddleware.js', async () => (await import('./mocks.mjs')).auth());
vi.mock('../../../../api/_utils/firebaseAdmin.js', async () => (await import('./mocks.mjs')).store());
vi.mock('../../../../api/_utils/shadowLogger.js', async () => (await import('./mocks.mjs')).shadowLog());
vi.mock('@vercel/functions', async () => (await import('./mocks.mjs')).vercelFunctions());
vi.mock('@anthropic-ai/sdk', async (importOriginal) => (await import('./mocks.mjs')).anthropicSdk(await importOriginal()));
vi.mock('../../../../api/helpers/exaClient.js', async (importOriginal) => (await import('./mocks.mjs')).exaClient(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/thesisSchema.js', async (importOriginal) => (await import('./mocks.mjs')).thesisSchema(await importOriginal()));
vi.mock('../../../../src/config/sharedResearchFlags.js', async (importOriginal) => (await import('./mocks.mjs')).formFlags(await importOriginal()));
vi.mock('../../../../api/_utils/sharedResearch/formMarket.js', async () => (await import('./mocks.mjs')).formMarket());

const { default: routeHandler } = await import('../../../../api/forge/shared-research.js');
const { resetUidRateLimits } = await import('../../../../api/_utils/sharedResearch/gate.js');
const { readInvestigation } = await import('../../../../api/_utils/sharedResearch/store.js');
const modelTurn = await import('../../../../api/_utils/sharedResearch/modelTurn.js');
const flags = await import('../../../../src/config/sharedResearchFlags.js');
const { makeSrFirestore } = await import('../../../../api/_utils/sharedResearch/__fixtures__/srFirestore.js');
const { runExam } = await import('./run.mjs');
const { seam } = await import('./seams.mjs');
const { formKindOfSchema, withMarkOf } = await import('./formSeams.mjs');
const { FORM_RECORD } = await import('./formDefinitions.mjs');

const env = process.env;
const ID_RX = /f_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const READINGS = ['as-saved', 'event', 'condition'];
const IF_RIGHT_READINGS = ['gains', 'as-saved'];
const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const firstIds = (s) => [...new Set(String(s).match(ID_RX) ?? [])];
/** Beta task 1.5: the read no saved run made, answered as an idea (the saved form ran main's steps). */
const READ_AS_IDEA = Object.freeze({ reading: 'idea', area: null, company: null, noneKind: null, plain: 'Replayed: no read was saved.' });

/** The claim a reading gives a find reply (the regrade's two readings); `as-saved` leaves the reply as it was. */
function readingOf(reading, kind, text) {
  if (reading === 'as-saved' || kind !== 'find') return text;
  let out;
  try { out = JSON.parse(text); } catch { return text; }
  if (!out || typeof out !== 'object' || !out.premise || typeof out.premise !== 'object') return text;
  return JSON.stringify({ ...out, premise: { ...out.premise, claim: reading } });
}

it('the research form\'s exam: a saved sitting, replayed', async () => {
  const from = env.E2_REPLAY_FROM;
  const outRoot = env.E2_REPLAY_OUT_ROOT;
  const reading = env.E2_REPLAY_READING || 'as-saved';
  const ifRightReading = env.E2_REPLAY_IFRIGHT || 'gains';
  if (!IF_RIGHT_READINGS.includes(ifRightReading)) throw new Error('replay: E2_REPLAY_IFRIGHT must be gains (the default) or as-saved');
  const ifRight = ifRightReading === 'gains' ? 'gains' : '';
  if (!from || !outRoot || !env.E2_REPLAY_SNAPSHOT || !env.E2_SITTING || !env.E2_OUT) throw new Error('replay: set E2_REPLAY_FROM, E2_REPLAY_OUT_ROOT, E2_REPLAY_SNAPSHOT, E2_SITTING and E2_OUT');
  if (!READINGS.includes(reading)) throw new Error(`replay: E2_REPLAY_READING must be one of ${READINGS.join(', ')}`);
  const snapshot = JSON.parse(readFileSync(env.E2_REPLAY_SNAPSHOT, 'utf8'));
  const savedModes = JSON.parse(readFileSync(path.join(from, 'modes.json'), 'utf8'));
  const ids = readdirSync(path.join(from, 'records')).filter((f) => FORM_RECORD.test(f)).map((f) => f.replace('.json', ''));
  const saved = ids.map((id) => ({
    id,
    record: JSON.parse(readFileSync(path.join(from, 'records', `${id}.json`), 'utf8')),
    requests: JSON.parse(readFileSync(path.join(from, 'requests', `${id}.json`), 'utf8')),
  })).sort((a, b) => a.record.startedAt.localeCompare(b.record.startedAt));
  const logDir = path.join(outRoot, 'replay-log', env.E2_SITTING, env.E2_OUT); // by sitting: two sittings may share a folder name
  mkdirSync(logDir, { recursive: true });
  vi.useFakeTimers({ toFake: ['Date'] });

  let st = null; // the investigation under way
  const at = (iso, ms = 0) => vi.setSystemTime(new Date(Date.parse(iso) + ms));
  const stepTimeOf = (k) => {
    const ts = [...st.requests.model, ...st.requests.search].filter((x) => x.stepN === k).map((x) => x.at).sort();
    return ts[0] ?? null;
  };
  // the read (beta task 1.5): the step request of a form still waiting for its read, answered apart (dryModel)
  const awaitingRead = async (sessionId) => (await seam.db.collection('sharedResearchSessions').doc(String(sessionId)).get()).data()?.form?.route?.state === 'unread';
  const handler = async (req, res) => {
    const b = req.body ?? {};
    if (req.method === 'POST' && b.op === 'open') at(st.record.startedAt);
    if (req.method === 'POST' && b.op === 'step' && await awaitingRead(b.sessionId)) {
      const t = stepTimeOf(st.k + 1);
      if (t) at(t, -500); else at(st.lastAt ?? st.record.startedAt, 500);
      await routeHandler(req, res);
      return;
    }
    if (req.method === 'POST' && b.op === 'step') {
      st.k += 1;
      if (st.diverged) { // the replay stopped: nothing more is asked for this form
        res.status(409).json({ error: 'replay_diverged' });
        return;
      }
      const t = stepTimeOf(st.k);
      if (t) at(t, -250); else at(st.lastAt ?? st.record.startedAt, 1000);
      st.lastAt = new Date().toISOString();
    }
    await routeHandler(req, res);
  };
  const diverge = (why) => {
    if (!st.diverged) st.diverged = { step: st.k, why };
    throw new Error(`replay: diverged at step ${st.k} (${why})`);
  };
  const dryModel = async (body) => {
    const kind = formKindOfSchema(body?.output_config?.format?.schema);
    if (kind === 'read') return { stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 }, content: [{ type: 'text', text: st.readReply ?? JSON.stringify(READ_AS_IDEA) }] };
    const s = st.model.shift();
    if (!s) diverge(`a ${kind} reply the saved run never got`);
    if (s.kind !== kind) diverge(`a ${kind} reply where the saved run got a ${s.kind} one`);
    if (s.stepN !== st.k) diverge(`step ${st.k} asks for the reply of saved step ${s.stepN}`);
    // the ids: the saved body's, in the order its prompt lists them, to this replay's in the same order
    const savedStr = JSON.stringify(s.body);
    const hereStr = JSON.stringify(body);
    const a = firstIds(savedStr);
    const h = firstIds(hereStr);
    a.forEach((x, i) => {
      if (!h[i]) return;
      const was = st.map.get(x);
      if (was && was !== h[i]) st.notes.push({ step: st.k, n: s.n, note: `id ${x} mapped twice` });
      st.map.set(x, h[i]);
    });
    if (a.length !== h.length) st.notes.push({ step: st.k, n: s.n, note: `the prompt lists ${h.length} ids, the saved one ${a.length}` });
    const mapped = savedStr.replace(ID_RX, (x) => st.map.get(x) ?? x);
    if (mapped !== hereStr) {
      let i = 0;
      while (i < mapped.length && mapped[i] === hereStr[i]) i += 1;
      st.bodyDiffs.push({ step: st.k, n: s.n, kind, at: i, saved: mapped.slice(Math.max(0, i - 120), i + 200), here: hereStr.slice(Math.max(0, i - 120), i + 200) });
    } else st.bodySame += 1;
    const text = withMarkOf(ifRight, kind, readingOf(reading, kind, s.response.text.replace(ID_RX, (x) => st.map.get(x) ?? x)));
    const u = s.response.usage;
    return { stop_reason: s.response.stopReason, usage: { input_tokens: u.input, output_tokens: u.output }, content: [{ type: 'text', text }] };
  };
  const drySearch = async (body) => {
    const s = st.search.shift();
    if (!s) diverge('a search the saved run never made');
    if (s.stepN !== st.k) diverge(`step ${st.k} makes the search of saved step ${s.stepN}`);
    if (String(body?.query ?? '') !== String(s.query ?? '')) diverge('another query than the saved one');
    if (JSON.stringify(body) !== JSON.stringify(s.body)) st.notes.push({ step: st.k, note: 'the search body differs beyond its query' });
    return { results: s.results, costDollars: s.costDollars, searchType: 'auto', requestId: `replay-${s.n}` };
  };

  const summary = [];
  for (const sv of saved) {
    st = {
      ...sv, k: 0, lastAt: null, diverged: null, map: new Map(), notes: [], bodyDiffs: [], bodySame: 0,
      // beta task 1.5 (review DWB-4): a saved read is answered apart, with its own saved reply, never from the steps' queue
      model: sv.requests.model.filter((m) => m.sent && m.kind !== 'read').sort((x, y) => x.n - y.n), search: sv.requests.search.filter((x) => x.sent).sort((x, y) => x.n - y.n),
      readReply: sv.requests.model.filter((m) => m.sent && m.kind === 'read' && typeof m.response?.text === 'string').at(-1)?.response.text ?? null,
    };
    at(sv.record.startedAt);
    seam.modelErrorsInARow = {};
    seam.searchErrorsInARow = 0;
    await runExam(
      { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags },
      {
        mode: 'dry', script: savedModes.script, outName: env.E2_OUT, sitting: env.E2_SITTING, outRoot,
        runs: [sv.record.run], caseIds: [sv.record.caseId], dryModel, drySearch, marketSnapshot: snapshot,
        blindRuns: savedModes.blindRuns, bothEmpty: savedModes.bothEmpty, haltAfterUncounted: 1000, log: () => {},
      },
    );
    const left = { model: st.model.length, search: st.search.length };
    const row = {
      id: sv.id, stepsSaved: sv.record.steps.length, stepsHere: st.k, diverged: st.diverged, left, bodySame: st.bodySame,
      bodyDiffs: st.bodyDiffs.length, notes: st.notes, map: Object.fromEntries(st.map),
    };
    writeFileSync(path.join(logDir, `${sv.id}.json`), json({ ...row, bodyDiffDetail: st.bodyDiffs }));
    summary.push(row);
    console.log(`[replay] ${sv.id}: steps ${st.k}/${sv.record.steps.length} bodies same ${st.bodySame} differ ${st.bodyDiffs.length} left ${left.model}m/${left.search}s${st.diverged ? ` DIVERGED step ${st.diverged.step}: ${st.diverged.why}` : ''}`);
  }
  vi.useRealTimers();
  writeFileSync(path.join(logDir, 'summary.json'), json({ from, reading, ifRight: ifRight || null, sitting: env.E2_SITTING, rows: summary.map(({ map, ...r }) => r) }));
  expect(summary.length).toBe(saved.length);
});
