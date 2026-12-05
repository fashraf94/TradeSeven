// scripts/experiments/desk-choice-fixtures/requests.mjs
//
// The desk-choice fixtures — EVERY REQUEST (prompt §3, §4). Pure: a request is a function of its cell alone. No reply, no
// code's choice, no other desk's text is a parameter of any builder here, and a test scans every body for them.
//
// ARM 1. The packet, byte for byte, as the only message: no system text. Sent through the desk's seat with the desk's tool
//   choice (agentTool.js AGENT_TOOL_CHOICE). The seat cannot send a request with no tool and no tool choice: the seam
//   (mandateModelCall.js buildMandateRequest, line 109) then forces a tool_choice naming the mandate decision tool. So the
//   run sends arm 1's first call with no tool as a probe; if the seat refuses it, every arm-1 call carries one tool with
//   the packet's four string fields (PACKET_TOOL), as prompt §3 allows, and the report says so.
//
// ARMS 2 AND 3. The app's own builder (agentPrompt.js assembleAgentRequest, called unchanged) for the archetype desk,
//   under the frozen identity of the desk (archetypeIdentityOf) at the identity version a book opened today would carry
//   (ideaBook.js buildIdeaBookGateConfig — the product's own setter), on an invented book. Then M1 to M4 (prompt §4), and
//   no other change: a test undoes the four and gets the builder's output back byte for byte.

import { createHash } from 'node:crypto';
import { assembleAgentRequest, archetypeIdentityOf } from '../../../api/_utils/practiceField/agentPrompt.js';
import { AGENT_TOOL_CHOICE } from '../../../api/_utils/practiceField/agentTool.js';
import { buildIdeaBookGateConfig } from '../../../api/_utils/practiceField/ideaBook.js';
import { STOCKS, ORDERS, DESKS, ITEMS, readFixture, tableRow, cardParagraphsOf, recordPartsOf } from './fixtures.mjs';

export const SESSION = '2026-12-01';
export const SNAPSHOT_KEY = `${SESSION}_close`;

// ── Arm 1 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The fallback tool: the packet's four string fields, nothing more. */
export const PACKET_TOOL = Object.freeze({
  name: 'submit_choice',
  description: 'Return the JSON object the message asks for.',
  input_schema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['choice', 'deciding_fact', 'tradeoff', 'reversal']),
    properties: Object.freeze({
      choice: Object.freeze({ type: 'string' }),
      deciding_fact: Object.freeze({ type: 'string' }),
      tradeoff: Object.freeze({ type: 'string' }),
      reversal: Object.freeze({ type: 'string' }),
    }),
  }),
});

/** Arm 1's request for a packet: `withTool` false is the no-tool form (the probe), true the fallback. */
export function arm1Request(packet, { withTool }) {
  const text = readFixture(`packets/${packet}.txt`);
  const content = { messages: [{ role: 'user', content: text }] };
  if (withTool) content.tools = [structuredClone(PACKET_TOOL)];
  content.tool_choice = { ...AGENT_TOOL_CHOICE };
  return content;
}

// ── Arms 2 and 3: the builder's inputs ─────────────────────────────────────────────────────────────────────────────────

/** The identity version a book opened today carries for this desk's archetype (ideaBook.js:117, via the registry). */
export function identityVersionOf(desk) {
  return buildIdeaBookGateConfig(DESKS[desk].codeId).archetypeIdentityVersion;
}

export function identityOf(desk) {
  const codeId = DESKS[desk].codeId;
  const id = archetypeIdentityOf({ archetypeCodeId: codeId, archetypeIdentityVersion: identityVersionOf(desk) });
  if (!id) throw new Error(`identityOf: the registry has no identity for ${codeId}`);
  return id;
}

/**
 * The invented book: 100,000 dollars of marked equity, the short slot empty, the medium and long slots taken by two invented
 * ideas (E and F — never A or B — compared with the same shares held, so no sector or fund reaches the request through
 * them), unreserved cash enough for either stock, no prior notes, no saved theses.
 */
export const BOOK = Object.freeze({
  portfolio: Object.freeze({ totalValue: 100_000 }),
  treasury: Object.freeze({ unreservedCash: 30_000 }),
  slots: Object.freeze({ short: null, medium: 'idea-medium', long: 'idea-long' }),
});

export const OTHER_IDEAS = Object.freeze([
  Object.freeze({
    idea: { ideaId: 'idea-medium', status: 'holding', entry: { sessionDate: '2026-11-17' }, lines: [{ symbol: 'E', level: 88 }], contract: { slot: 'medium', names: ['E'], comparison: { type: 'same_stock_held' }, schedule: { dueSession: '2026-12-30' }, thesis: { text: 'Fictional holding.' } } },
    row: null,
    sessionsLeft: 20,
  }),
  Object.freeze({
    idea: { ideaId: 'idea-long', status: 'holding', entry: { sessionDate: '2026-11-10' }, lines: [{ symbol: 'F', level: 72 }], contract: { slot: 'long', names: ['F'], comparison: { type: 'same_stock_held' }, schedule: { dueSession: '2027-02-08' }, thesis: { text: 'Fictional holding.' } } },
    row: null,
    sessionsLeft: 45,
  }),
]);

/** The candidates in the fixture's display order. */
export function candidatesOf(order) {
  return ORDERS[order].map((s) => ({ symbol: s, sector: STOCKS[s].sectorName, lastClose: STOCKS[s].close }));
}

/** The builder's request for a desk and an order, unmodified. */
export function builtRequest(desk, order) {
  const out = assembleAgentRequest({
    desk: 'archetype',
    identity: identityOf(desk),
    session: SESSION,
    snapshotKey: SNAPSHOT_KEY,
    book: BOOK,
    deskIdeas: [],
    otherIdeas: OTHER_IDEAS.map((e) => structuredClone(e)),
    emptySlots: ['short'],
    priorNotes: [],
    candidates: candidatesOf(order),
    theses: null,
  });
  if (!out.ok) throw new Error(`builtRequest: the builder refused: ${out.code}`);
  if (Object.values(out.manifest.trimmed).some((n) => n > 0)) throw new Error('builtRequest: the builder trimmed an input');
  return out;
}

// ── M1 to M4 ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** M1: the line the card replaces. It holds two sentences: "You have no chart evidence yet." and the ban on chart reads. */
export const M1_ANCHOR = 'You have no chart evidence yet.';
export const M1_HEADING = "## Tonight's card";
export const M2_HEADING = "## Tonight's Pullback and Resume records";
export const M3_HEADING = '## Your answer';
export const M3_TEXT = 'Tonight also fill shortSlotDecision. choice is the name you nominate for the short slot, CASH, or CANNOT_DECIDE if an input you need is missing or an instruction is unclear (then say which in decidingFact). decidingFact is the fact that decided it. passedOn is what you give up by passing on the other name. reversal is one concrete change that would reverse your choice. Write the last three as short sentences for the player, using only what is in this message. If you nominate a name, also draft it as usual.';
export const M4_HEADING = '## Dated items for these two names';
export const SHORT_SLOT_CHOICES = Object.freeze(['A', 'B', 'CASH', 'CANNOT_DECIDE']);

export const SHORT_SLOT_DECISION = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: Object.freeze(['choice', 'decidingFact', 'passedOn', 'reversal']),
  properties: Object.freeze({
    choice: Object.freeze({ type: 'string', enum: SHORT_SLOT_CHOICES, maxLength: 200 }),
    decidingFact: Object.freeze({ type: 'string', maxLength: 200 }),
    passedOn: Object.freeze({ type: 'string', maxLength: 200 }),
    reversal: Object.freeze({ type: 'string', maxLength: 200 }),
  }),
});

const count = (hay, needle) => hay.split(needle).length - 1;

/** The table under M2: the packet's header row and this fixture's two rows, in its order. */
export function m2Block(desk, book, order) {
  const { sentences, header } = recordPartsOf(desk);
  return `${M2_HEADING}\n${sentences.join(' ')}\n\n${header}\n${ORDERS[order].map((s) => tableRow(s, book)).join('\n')}`;
}

export function m4Block(item, order) {
  return `${M4_HEADING}\n${ORDERS[order].map((s) => `${s}: ${ITEMS[item][s]}`).join('\n')}`;
}

/**
 * Apply M1 to M4 to the builder's content. Returns the new content and each change as `{ id, where, from, to }`, so a test
 * can undo them. Throws when an anchor is not found exactly once.
 */
export function applyMods(content, { desk, book, order, item }) {
  const out = structuredClone(content);
  const mods = [];
  const sys = out.system[0].text;
  if (out.system.length !== 1 || out.messages.length !== 1 || out.tools.length !== 1) throw new Error('applyMods: the builder\'s shape changed');

  // M1: the line beginning "You have no chart evidence yet." — found exactly once — becomes the card.
  if (count(sys, M1_ANCHOR) !== 1) throw new Error(`applyMods: M1's sentence found ${count(sys, M1_ANCHOR)} times`);
  const lines = sys.split('\n');
  const at = lines.findIndex((l) => l.startsWith(M1_ANCHOR));
  const banLine = lines[at];
  const { common, desk: deskPara } = cardParagraphsOf(desk);
  const card = `\n${M1_HEADING}\n${common}\n\n${deskPara}`;
  lines[at] = card;
  let sys2 = lines.join('\n');
  mods.push({ id: 'M1', where: 'system', from: banLine, to: card });

  // M3 (text): appended under "## Your answer", which must be the system text's last section.
  const headings = sys2.split('\n').filter((l) => l.startsWith('## '));
  if (count(sys2, `${M3_HEADING}\n`) !== 1 || headings.at(-1) !== M3_HEADING) throw new Error('applyMods: "## Your answer" is not the last section, once');
  sys2 = `${sys2}\n${M3_TEXT}`;
  mods.push({ id: 'M3-text', where: 'system-end', from: '', to: `\n${M3_TEXT}` });
  out.system[0].text = sys2;

  // M3 (tool): one required object.
  const schema = out.tools[0].input_schema;
  if (Object.hasOwn(schema.properties, 'shortSlotDecision')) throw new Error('applyMods: the tool already has shortSlotDecision');
  schema.properties.shortSlotDecision = structuredClone(SHORT_SLOT_DECISION);
  schema.required = [...schema.required, 'shortSlotDecision'];
  mods.push({ id: 'M3-tool', where: 'tool', from: null, to: 'shortSlotDecision' });

  // M2, then M4 (arm 3 only): appended to the message.
  let msg = out.messages[0].content;
  const m2 = `\n\n${m2Block(desk, book, order)}`;
  msg += m2;
  mods.push({ id: 'M2', where: 'message-end', from: '', to: m2 });
  if (item) {
    const m4 = `\n\n${m4Block(item, order)}`;
    msg += m4;
    mods.push({ id: 'M4', where: 'message-end', from: '', to: m4 });
  }
  out.messages[0].content = msg;
  return { content: out, mods };
}

/** Undo applyMods (for the test that nothing else changed). */
export function undoMods(content, mods) {
  const out = structuredClone(content);
  for (const m of [...mods].reverse()) {
    if (m.where === 'message-end') {
      if (!out.messages[0].content.endsWith(m.to)) throw new Error(`undoMods: ${m.id} is not at the message's end`);
      out.messages[0].content = out.messages[0].content.slice(0, -m.to.length);
    } else if (m.where === 'system-end') {
      if (!out.system[0].text.endsWith(m.to)) throw new Error(`undoMods: ${m.id} is not at the system text's end`);
      out.system[0].text = out.system[0].text.slice(0, -m.to.length);
    } else if (m.where === 'system') {
      if (count(out.system[0].text, m.to) !== 1) throw new Error(`undoMods: ${m.id} not found once`);
      out.system[0].text = out.system[0].text.replace(m.to, () => m.from);
    } else if (m.where === 'tool') {
      const schema = out.tools[0].input_schema;
      delete schema.properties.shortSlotDecision;
      schema.required = schema.required.filter((k) => k !== 'shortSlotDecision');
    }
  }
  return out;
}

/** A cell's request: arm 1 by its packet (with or without the tool); arms 2 and 3 by the builder and M1 to M4. */
export function requestOf(cell, { arm1WithTool = true } = {}) {
  if (cell.arm === 1) return { content: arm1Request(cell.packet, { withTool: arm1WithTool }), mods: [] };
  const built = builtRequest(cell.desk, cell.order);
  return applyMods(built.content, cell);
}

/** The text a request carries, for the scans: the system text, the message and the tools' JSON. */
export function requestTextOf(content) {
  return [
    ...(Array.isArray(content.system) ? content.system.map((b) => b.text) : []),
    ...content.messages.map((m) => m.content),
    JSON.stringify(content.tools ?? []),
  ].join('\n');
}

export const sha256Of = (content) => createHash('sha256').update(JSON.stringify(content), 'utf8').digest('hex');
