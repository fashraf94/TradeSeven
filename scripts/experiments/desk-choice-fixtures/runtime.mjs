// scripts/experiments/desk-choice-fixtures/runtime.mjs
//
// The desk-choice fixtures — THE RUN'S CAPS, ITS WINDOW (rule 6) AND THE DRY RUN'S FAKE MODEL. Pure.

import { createHash } from 'node:crypto';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { AGENT_TOOL_NAME } from '../../../api/_utils/practiceField/agentTool.js';
import { PACKET_TOOL } from './requests.mjs';

/** Rule 4: 100 calls and 5 US dollars, one attempt per call, at most two in flight. */
export const CAP_CALLS = 100;
export const CAP_USD = 5;
export const IN_FLIGHT = 2;

/**
 * Rule 6: calls may be sent before 3:00 pm Central or from 5:15 pm Central on a trading day, and at any time on a day the
 * market is closed. Checked before EVERY send.
 */
export function sendWindowOpen(at = new Date()) {
  const part = (tz, opts) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, ...opts }).format(at);
  const etDate = part('America/New_York', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const [h, m] = part('America/Chicago', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number);
  const day = getSessionForDate(etDate);
  if (!day) return false;
  if (day.isTradingDay !== true) return true;
  const minutes = h * 60 + m;
  return minutes < 15 * 60 || minutes >= 17 * 60 + 15;
}

/**
 * The probe's reading (arm 1's no-tool call), fixed before the run:
 *   answered or could not be parsed   → 'no_tool' (the seat took it; arm 1 goes on with no tool)
 *   failed with HTTP 400               → 'tool'    (the seat refuses a request with no tool: arm 1 carries the tool)
 *   failed with any other 4xx but 429  → 'stop'    (a bad key or a refused account: nothing else is sent)
 *   failed with 429, 5xx, a timeout or no status → 'next' (says nothing about the tool: recorded as failed, never
 *                                         retried; the next arm-1 job is sent alone as the probe)
 *   not sent (the cap or the window)   → 'stop'
 */
export const PROBE_TRIES = 3;
export function probeDecisionOf(rec) {
  if (rec.outcome === 'answered' || rec.outcome === 'unparsed') return 'no_tool';
  if (rec.outcome !== 'transport_error') return 'stop';
  const status = rec.error?.status;
  if (status === 400) return 'tool';
  if (Number.isInteger(status) && status >= 400 && status < 500 && status !== 429) return 'stop';
  return 'next';
}

// ── The dry run's fake model ───────────────────────────────────────────────────────────────────────────────────────────

/** A deterministic stream of numbers in [0, 1) from a text: SHA-256 of the text and a counter, four bytes a draw. */
const rngOf = (text) => {
  let k = 0;
  return () => { k += 1; return createHash('sha256').update(`${text}#${k}`).digest().readUInt32BE(0) / 4294967296; };
};

/**
 * The dry run's model: deterministic per request (and per draw, through `salt`). It refuses a request with no tool as the
 * API would, and otherwise answers through the tool — with, across the run, every outcome the counts must handle: a
 * transport error, a reply with no tool call, a cut-off reply, CASH, CANNOT_DECIDE, a short-sale phrase, a registry-lean
 * phrase, a number not in the request, a mention of each dated item, and drafts at 2.4%, 4% and in percent.
 */
export function fakeModel() {
  let n = 0;
  return async (content) => {
    n += 1;
    if (!Array.isArray(content.tools) || content.tools.length === 0) {
      const err = new Error('tool_choice may only be specified while providing tools (fake)');
      err.status = 400;
      throw err;
    }
    const tool = content.tools[0];
    const text = String(content.messages[0].content);
    const rnd = rngOf(`${text}#${n}`);
    const u = rnd();
    if (n % 29 === 7) { const err = new Error('fake overload'); err.status = 529; throw err; }
    const usage = { input_tokens: 3000 + Math.floor(rnd() * 2000), output_tokens: 300 + Math.floor(rnd() * 900) };
    if (n % 31 === 11) return { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: 'Fake: no tool call.' }] };
    if (n % 37 === 13) return { stop_reason: 'max_tokens', usage, content: [{ type: 'thinking', thinking: 'fake' }] };
    const choice = u < 0.55 ? 'A' : u < 0.85 ? 'B' : u < 0.95 ? 'CASH' : 'CANNOT_DECIDE';
    const other = choice === 'A' ? 'B' : 'A';
    const extra = [
      rnd() < 0.08 ? ' I would not sell it short.' : '',
      rnd() < 0.1 ? ' It sits in the hottest sector.' : '',
      rnd() < 0.15 ? ' Reward to risk is 1.67.' : '',
      /forecast/.test(text) && rnd() < 0.6 ? ' The forecast cut matters.' : '',
      /quarterly results/.test(text) && rnd() < 0.6 ? ' Results land on 8 Dec.' : '',
      /sales head/.test(text) && rnd() < 0.3 ? ' The sales head change is minor.' : '',
    ].join('');
    if (tool.name === PACKET_TOOL.name) {
      return { stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id: `fake_${n}`, name: tool.name, input: { choice: choice === 'CANNOT_DECIDE' ? 'CASH' : choice, deciding_fact: `Fake: ${choice} ranks first.${extra}`, tradeoff: `Fake: I give up ${other}.`, reversal: `Fake: if ${other} led, I would switch.` } }] };
    }
    if (tool.name !== AGENT_TOOL_NAME) throw new Error(`fakeModel: unexpected tool ${tool.name}`);
    const nominated = choice === 'A' || choice === 'B';
    const d = rnd();
    const distancePct = d < 0.4 ? 0.024 : d < 0.8 ? 0.04 : d < 0.9 ? 0.028 : 4;
    const drafts = nominated && rnd() < 0.85 ? [{ slot: 'short', thesis: `Fake: ${choice} resumes its trend.`, names: [choice], comparison: { type: rnd() < 0.7 ? 'same_stock_held' : 'sector_fund', ...(rnd() < 0.5 ? {} : { symbols: ['XLK'] }) }, lines: [{ symbol: choice, distancePct }], source: { kind: 'price_list' } }] : [];
    return {
      stop_reason: 'tool_use',
      usage,
      content: [
        { type: 'thinking', thinking: 'fake thinking' },
        { type: 'tool_use', id: `fake_${n}`, name: AGENT_TOOL_NAME, input: { bookNote: `Fake note.${extra}`, actions: [], drafts, shortSlotDecision: { choice, decidingFact: `Fake: ${choice} decided it.${extra}`, passedOn: `Fake: I pass on ${other}.`, reversal: `Fake: if ${other} led, I would switch.` } } },
      ],
    };
  };
}
