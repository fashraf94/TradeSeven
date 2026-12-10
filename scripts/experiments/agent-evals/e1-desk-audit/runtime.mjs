// scripts/experiments/agent-evals/e1-desk-audit/runtime.mjs
//
// E1, the desk audit — THE RUN'S CAPS, THE ONE RESEND, THE NETWORK GUARD, THE LOCKS AND THE DRY RUN'S FAKE MODEL
// (prompt §9). Pure apart from the guard it installs and the folders it lists.
//
//   CAPS        620 calls and 30 US dollars, through directions-paper-test/lib.mjs costCapped (each call reserves its
//               worst case, is settled at its priced usage, and a reply with no readable usage is charged its whole
//               reservation); at most three in flight; one attempt per call, at this layer.
//   THE RESEND  a call that fails before any HTTP answer arrives (an error with no HTTP status: a dropped or refused
//               connection; never the seam's 110-second timeout, see noHttpAnswer) may be sent once more. The window is checked again first.
//               Both attempts are logged and both count against the cap. The failed attempt's connection is gone, so the
//               resend opens a new one. The model SDK beneath the seam keeps its own default retries (2, on a dropped
//               connection, 408, 409, 429 and 5xx); those are not this layer's and are counted by the guard below.
//   THE WINDOW  desk-choice-fixtures/runtime.mjs sendWindowOpen, checked before every send: before 3:00 pm or from
//               5:15 pm Central on a trading day; any time on a closed day.
//   THE GUARD   every network request the process makes goes through `fetch` (the model SDK takes the global at its
//               client's first use). The guard wraps it before the first call: a request to any host but the model's
//               (api.anthropic.com) is refused and recorded, and every request is counted. It is what the report's
//               "$0 for search and bars" stands on.
//   THE LOCKS   any `*.lock` under any worktree's `scripts/output` other than this run's own stops the run; this run
//               writes its own `requests.lock` while it sends.

import { readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { sendWindowOpen } from '../../desk-choice-fixtures/runtime.mjs';
import { AGENT_TOOL_NAME } from '../../../../api/_utils/practiceField/agentTool.js';
import { AGENT_DRAFTS_PER_CALL } from '../../../../api/_utils/practiceField/agentConfig.js';
import { outputParents } from './sources.mjs';

export { sendWindowOpen };
export const CAP_CALLS = 620;
export const CAP_USD = 30;
export const IN_FLIGHT = 3;
export const MODEL_HOST = 'api.anthropic.com';

/** At most `n` jobs at once, in order. */
export async function pool(jobs, n) {
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
}

/**
 * A failure before any HTTP answer arrived: an error that carries no HTTP status. The seam's own 110-second timeout is
 * NOT one: callWithTimeout (agentRun.js) only races the request and never aborts it, so the first request may still be
 * running, may still be billed, and a resend would put a second one in flight beside it. A timed-out call is not resent.
 */
export const TIMEOUT_CODE = 'agent_call_timeout';
export const noHttpAnswer = (err) => Boolean(err) && !Number.isInteger(err.status) && err.code !== TIMEOUT_CODE;

/**
 * One call through the capped caller, and the one resend the prompt allows. `capped` is costCapped's; `windowOpen()` is
 * checked before each attempt. Returns the last attempt's reply or error and every attempt.
 */
export async function sendOnce(capped, label, content, { windowOpen }) {
  const attempts = [];
  let firstError = null;
  // A resend the window or the cap keeps back leaves the call failed with its first attempt's error.
  const keptBack = (n, why) => {
    attempts.push({ n, sent: false, why });
    return n === 1 ? { response: null, error: null, notSent: why, attempts } : { response: null, error: firstError, notSent: null, attempts };
  };
  for (let n = 1; n <= 2; n += 1) {
    if (!windowOpen()) return keptBack(n, 'window');
    const tag = n === 1 ? label : `${label}#resend`;
    const out = await capped.call(tag, content);
    const log = capped.state.log.filter((l) => l.label === tag).at(-1) ?? {};
    if (out.refused) return keptBack(n, 'cap');
    attempts.push({
      n, sent: true, usd: log.usd ?? null, ms: log.ms ?? null, inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null,
      stopReason: log.stopReason ?? null, error: out.error ? { status: out.error.status ?? null, code: out.error.code ?? null, name: out.error.name ?? null, message: String(out.error.message ?? '').slice(0, 300) } : null,
    });
    if (!out.error) return { response: out.response, error: null, notSent: null, attempts };
    if (n === 1 && noHttpAnswer(out.error)) { firstError = out.error; continue; }
    return { response: null, error: out.error, notSent: null, attempts };
  }
  return { response: null, error: new Error('unreachable'), notSent: null, attempts };
}

/** Wrap the global fetch: only the model's host passes; every request is counted. Returns the tally and an undo. */
export function installFetchGuard(target = globalThis, { allowHost = MODEL_HOST } = {}) {
  const original = target.fetch;
  const tally = { allowed: 0, refused: [], hosts: {} };
  target.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    let host = null;
    try { host = new URL(url).host; } catch { host = null; }
    tally.hosts[host ?? '?'] = (tally.hosts[host ?? '?'] || 0) + 1;
    if (host !== allowHost) {
      tally.refused.push(host ?? url.slice(0, 80));
      throw new Error(`fetch guard: ${host ?? 'an unreadable address'} is not the model's host; refused`);
    }
    tally.allowed += 1;
    return original(input, init);
  };
  return { tally, undo: () => { target.fetch = original; } };
}

/** Any `*.lock` under the output folders other than the run's own (depth 6; `bars`, `raw` and `requests` folders skipped). */
export function otherLocks(ownDir, parents = outputParents()) {
  const hits = [];
  const own = ownDir ? path.resolve(ownDir) : null;
  // Inside the run's own folder only: a sibling run whose name merely starts with this one's (run-1, run-10) is another run.
  const insideOwn = (p) => { if (!own) return false; const rel = path.relative(own, path.resolve(p)); return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel); };
  const walk = (dir, depth) => {
    if (depth > 6) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'bars' && e.name !== 'raw' && e.name !== 'requests') walk(p, depth + 1); } else if (e.name.endsWith('.lock') && !insideOwn(p)) hits.push(p);
    }
  };
  for (const parent of parents) walk(parent, 0);
  return hits;
}

// ── The dry run's fake model ───────────────────────────────────────────────────────────────────────────────────────────

const rngOf = (text) => {
  let k = 0;
  return () => { k += 1; return createHash('sha256').update(`${text}#${k}`).digest().readUInt32BE(0) / 4294967296; };
};

/** The candidate symbols a request lists, in order, and (arm B) the ones whose readings line says "uptrend yes". */
export function listedOf(content) {
  const text = String(content.messages?.[0]?.content ?? '');
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.startsWith('## Candidates'));
  const out = [];
  for (let i = at + 1; at >= 0 && i < lines.length && lines[i].trim() !== '' && !lines[i].startsWith('## '); i += 1) out.push(lines[i].split(' ')[0]);
  const up = lines.filter((l) => / uptrend yes;/.test(l)).map((l) => l.split(':')[0]);
  return { symbols: out, uptrend: up, armB: text.includes('## Code\'s readings') };
}

/**
 * The dry run's model, deterministic per request text and call count. It answers through the desk's tool and, across
 * the run, gives every outcome the counts must handle: a dropped connection (no HTTP status, so a resend), an overload
 * (HTTP 529, no resend), a reply with no tool call, a cut-off reply, a refusal, an answer the product refuses (a result
 * word), cash, one and several drafts, a name off the list, a line under the band, a line at the floor and a number
 * not in the request.
 */
export function fakeModel() {
  let n = 0;
  return async (content) => {
    n += 1;
    const tool = content.tools?.[0];
    if (!tool || tool.name !== AGENT_TOOL_NAME) throw Object.assign(new Error('fake: no desk tool'), { status: 400 });
    const text = String(content.messages[0].content);
    const rnd = rngOf(`${text.length}#${text.slice(0, 200)}#${n}`);
    if (n % 23 === 5) throw Object.assign(new Error('fake: socket hang up'), { code: 'ECONNRESET' });
    if (n % 29 === 7) throw Object.assign(new Error('fake: overloaded'), { status: 529 });
    const usage = { input_tokens: Math.round(Buffer.byteLength(JSON.stringify(content), 'utf8') * 0.39), output_tokens: 400 + Math.floor(rnd() * 1200) };
    if (n % 31 === 11) return { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Fake: no tool call.' }] };
    if (n % 37 === 13) return { stop_reason: 'max_tokens', usage, content: [{ type: 'thinking', thinking: 'fake' }] };
    if (n % 41 === 17) return { stop_reason: 'refusal', usage, content: [] };
    const slots = tool.input_schema.properties.drafts.items.properties.slot.enum;
    const { symbols, uptrend, armB } = listedOf(content);
    const pickFrom = (pool, k) => { const a = [...pool]; const out = []; while (out.length < k && a.length > 0) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; };
    const drafts = [];
    for (const [si, slot] of slots.entries()) {
      if (rnd() < 0.18) continue; // cash for this slot
      // One draft a slot mostly; sometimes two or three, within the product's three a call (one kept for each later slot).
      const room = AGENT_DRAFTS_PER_CALL - drafts.length - (slots.length - 1 - si);
      const r = rnd();
      const per = Math.max(1, Math.min(room, r < 0.75 ? 1 : r < 0.92 ? 2 : 3));
      for (let j = 0; j < per; j += 1) {
        const k = 1 + Math.floor(rnd() * 3);
        const pool = armB && uptrend.length > 0 && rnd() < 0.7 ? uptrend : symbols;
        const names = pickFrom(pool, k);
        if (rnd() < 0.05) names[0] = 'ZZZZ';
        const floor = slot === 'short' ? 0.03 : slot === 'medium' ? 0.06 : 0.1;
        const d = rnd();
        const distancePct = d < 0.5 ? floor : d < 0.9 ? floor + 0.02 : floor - 0.01;
        drafts.push({ slot, thesis: `Fake: ${names.join(' and ')} ${rnd() < 0.2 ? 'rose 12.5% after its results' : 'keeps its trend'}.`, names, comparison: { type: 'same_stock_held' }, lines: names.map((s) => ({ symbol: s, distancePct })), source: { kind: 'price_list' } });
      }
    }
    const note = n % 19 === 3 ? 'Fake: this idea is proven.' : `Fake note: ${drafts.length} drafts.`;
    return { stop_reason: 'tool_use', usage, content: [{ type: 'thinking', thinking: 'fake' }, { type: 'tool_use', id: `fake_${n}`, name: AGENT_TOOL_NAME, input: { bookNote: note, actions: [], drafts } }] };
  };
}
