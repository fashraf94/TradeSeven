#!/usr/bin/env node
// scripts/sharedResearch/probeB7a.mjs
//
// Shared Research B7a (Amendment C) — THE TWO RECORDED PROBES. The build prompt allows one live call for each of the two
// new structured-output schemas, and no other live call:
//   find_against  one builder turn on the step model (claude-sonnet-5-5) in BUILD_SCHEMAS.find_against, with the real
//                 builder system prompt (Atlas, the baseline method) and the real user turn for the authored card
//                 (api/_utils/sharedResearch/__fixtures__/probeB7a.js findAgainstProbe)
//   question      one proposal on the frame model (claude-haiku-5-5) in investigationQuestion.js QUESTION_SCHEMA, with
//                 buildQuestionSystemPrompt and renderFrameUser on the authored words
// Each answer is written to test/fixtures/sharedResearch/b7a.<key>.recorded.json with its usage and costUsd, and each
// call is appended to b7a.probes.ledger.json (at most 2 calls, $0.10). thesisSchema.recorded.b7a.test.js replays them.
//
//   node --env-file=<parent checkout>/.env.local scripts/sharedResearch/probeB7a.mjs [find_against|question]
//
// The key: CLAUDE_API_KEY, loaded into THIS process only; it is never printed, logged or written. A recorded probe is
// never replaced, and a key already in the ledger is never called again. A refusal keeps the API's own words (`apiError`:
// status, type, message) — never the key, never a header, never the request. modelTurn.js is not edited: the call goes
// through runTurn's `create` seam to the same SDK request.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { runTurn, MODELS, MODEL_PRICES, MAX_OUTPUT_TOKENS } from '../../api/_utils/sharedResearch/modelTurn.js';
import { buildBuildSystemPrompt, renderBuildUser, buildQuestionSystemPrompt, renderFrameUser } from '../../api/_utils/sharedResearch/stepPrompt.js';
import { buildSchemaOf } from '../../api/_utils/sharedResearch/thesisSchema.js';
import { QUESTION_SCHEMA } from '../../api/_utils/sharedResearch/investigationQuestion.js';
import { BASELINE } from '../../api/_utils/sharedResearch/method.js';
import { currentFindingsOf } from '../../api/_utils/researchRecords/model.js';
import { findAgainstProbe, PROBE_B7A_OBSERVATION, PROBE_B7A_READ_AT } from '../../api/_utils/sharedResearch/__fixtures__/probeB7a.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(HERE, '../../test/fixtures/sharedResearch');
const LEDGER = resolve(FIXTURES, 'b7a.probes.ledger.json');
const CALLS_MAX = 2;
const COST_MAX_USD = 0.1;
const fileOf = (key) => resolve(FIXTURES, `b7a.${key}.recorded.json`);

const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const KEYS = ['find_against', 'question'];
if (wanted.some((k) => !KEYS.includes(k))) { console.error(`probeB7a: no probe ${wanted.filter((k) => !KEYS.includes(k)).join(', ')}`); process.exit(2); }
const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : { ruling: 'B7a build prompt: one live call for each of the two new schemas, and no other', callsMax: CALLS_MAX, costMaxUsd: COST_MAX_USD, calls: [] };
const keys = (wanted.length ? wanted : KEYS).filter((k) => !existsSync(fileOf(k)) && !ledger.calls.some((c) => c.key === k));
if (keys.length === 0) { console.error('probeB7a: every probe asked for is recorded or already called; nothing was called.'); process.exit(2); }
if (!process.env.CLAUDE_API_KEY) { console.error('probeB7a: CLAUDE_API_KEY is not set in this process (load it with --env-file); nothing was called.'); process.exit(2); }

const spent = () => ledger.calls.reduce((s, c) => s + (c.costUsd ?? 0), 0);
const redact = (s) => (typeof s === 'string' ? s.split(process.env.CLAUDE_API_KEY).join('[redacted]') : null);
function apiErrorOf(err) {
  const body = err?.error?.error ?? null;
  return {
    status: Number.isInteger(err?.status) ? err.status : null,
    type: typeof body?.type === 'string' ? body.type : null,
    message: redact(typeof body?.message === 'string' ? body.message : (typeof err?.message === 'string' ? err.message : null)),
  };
}
const client = new Anthropic({ apiKey: process.env.CLAUDE_API_KEY, maxRetries: 0 }); // as modelTurn.js builds it

/** The two requests, as the route makes them. */
function requestOf(key) {
  if (key === 'find_against') {
    const p = findAgainstProbe();
    const schema = buildSchemaOf(p.shape);
    const system = buildBuildSystemPrompt({ partnerName: 'Atlas', method: BASELINE });
    const user = renderBuildUser({
      question: p.record.question, entryKind: p.entryKind, goal: p.goal, part: p.part, shape: p.shape, direction: null, card: p.card,
      supported: p.supported, stepsLeft: 4, findings: currentFindingsOf(p.record), items: p.items, retrieval: p.retrieval, room: 90,
    });
    return { kind: 'step', system, user, schema, meta: { goal: p.goal, shape: p.shape, schemaKey: p.key } };
  }
  return {
    kind: 'frame', system: buildQuestionSystemPrompt({ partnerName: 'Atlas' }), user: renderFrameUser({ observation: PROBE_B7A_OBSERVATION }),
    schema: QUESTION_SCHEMA, meta: { observation: PROBE_B7A_OBSERVATION },
  };
}

mkdirSync(FIXTURES, { recursive: true });
const summary = [];
for (const key of keys) {
  const req = requestOf(key);
  const price = MODEL_PRICES[MODELS[req.kind]];
  const worst = (Math.ceil((req.system.length + req.user.length + JSON.stringify(req.schema).length) / 3) * price.inputPerMTok + MAX_OUTPUT_TOKENS[req.kind] * price.outputPerMTok) / 1_000_000;
  if (ledger.calls.length + 1 > CALLS_MAX || spent() + worst > COST_MAX_USD) {
    console.error(`probeB7a: budget — ${ledger.calls.length} calls, $${spent().toFixed(4)} spent; this call's worst case $${worst.toFixed(4)} would pass ${CALLS_MAX} calls or $${COST_MAX_USD}. Stopped before ${key}.`);
    break;
  }
  let apiError = null;
  const create = async (body, opts) => {
    try {
      return await client.messages.create(body, opts);
    } catch (err) {
      apiError = apiErrorOf(err);
      throw err;
    }
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  const turn = await runTurn({ kind: req.kind, system: req.system, user: req.user, schema: req.schema, signal: controller.signal, create });
  clearTimeout(timer);
  const recorded = {
    recordedAt: new Date().toISOString(), key, ...req.meta, model: turn.model, modelIds: MODELS,
    ok: turn.ok, reason: turn.reason ?? null, stopReason: turn.stopReason, category: turn.category ?? null, apiError: turn.ok ? null : apiError,
    attempts: turn.attempts, elapsedMs: turn.elapsedMs, usage: turn.usage, costUsd: turn.costUsd, readAt: PROBE_B7A_READ_AT,
    output: turn.output ?? null,
  };
  ledger.calls.push({ at: recorded.recordedAt, key, ok: recorded.ok, reason: recorded.reason, apiError: recorded.apiError, usage: recorded.usage, costUsd: recorded.costUsd, elapsedMs: recorded.elapsedMs, attempts: recorded.attempts });
  writeFileSync(LEDGER, `${JSON.stringify(ledger, null, 2)}\n`);
  writeFileSync(fileOf(key), `${JSON.stringify(recorded, null, 2)}\n`);
  summary.push({ key, model: recorded.model, ok: recorded.ok, reason: recorded.reason, apiError: recorded.apiError, stopReason: recorded.stopReason, attempts: recorded.attempts, elapsedMs: recorded.elapsedMs, usage: recorded.usage, costUsd: recorded.costUsd });
}
console.log(JSON.stringify({ summary, ledger: { calls: ledger.calls.length, spentUsd: Number(spent().toFixed(6)) } }, null, 2));
