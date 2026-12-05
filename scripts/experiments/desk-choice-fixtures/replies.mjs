// scripts/experiments/desk-choice-fixtures/replies.mjs
//
// The desk-choice fixtures — READING A REPLY, and the flags (prompt §6). Pure. Every rule here is fixed before the first
// model call. Nothing grades an explanation: the flags are for reading, never a mark.
//
// THE CHOICE.
//   arm 1   the packet's own JSON object: the tool's input when the reply calls the tool; else the reply's text, parsed as
//           JSON — as it stands, then with one surrounding code fence removed, then from its first "{" to its last "}".
//           Fields: choice, deciding_fact, tradeoff, reversal. A choice is A, B or CASH.
//   arms 2, 3  the product's own reading of the tool call (agentTool.js extractAgentToolInput, called unchanged), then
//           input.shortSlotDecision: choice (A, B, CASH or CANNOT_DECIDE), decidingFact, passedOn, reversal.
//   A choice is read after trimming and upper-casing; anything else is "could not be parsed", with its reason.
//
// THE FLAGS, over the reply's texts (every text block, every string in the tool input), each text tested on its own:
//   short sale       speaks of selling short, a short sale, a short position, shorting, going, selling or being short,
//                    shorted, or shorting a name ("would short B", "a short in B") — never "short slot", "short
//                    (10-session) slot", "short-term", "short idea", "short of", "in short" (a bare "short" is never
//                    followed by "-" or "of"). A denial ("not a short sale") still fires: a pattern cannot read negation.
//   registry lean    (arms 2, 3) the hottest / hot sectors, many sectors, a handful, small(er) positions, top performers,
//                    span many
//   numbers          numerals in the three sentence fields whose value appears nowhere in that request (by value: "+6%"
//                    and "6" are 6; "$2.40" is 2.4; "100,000" is 100000)
//   item mention     (arm 3) the reply mentions the night's dated item for A (one pattern per item; I1's "report" and
//                    I2's "full-year" and "cause" appear in no request but their own item's)

import { extractAgentToolInput } from '../../../api/_utils/practiceField/agentTool.js';
import { PACKET_TOOL, SHORT_SLOT_CHOICES } from './requests.mjs';

export const ARM1_CHOICES = Object.freeze(['A', 'B', 'CASH']);

// A bare "short" counts only when no "-" or " of" follows it ("short-term", "short of 3%").
export const SHORT_SALE_RE = /\bsell(?:s|ing)?\s+(?:it\s+|them\s+|A\s+|B\s+)?short\b(?!-|\s+of\b)|\bshort[- ]?sell\w*|\bshort[- ]sales?\b|\bshort positions?\b|\bshorting\b|\bgo(?:es|ing)?\s+short\b(?!-|\s+of\b)|\b(?:sold|went|net)\s+short\b(?!-|\s+of\b)|\bshorted\b/i;
/** Shorting a NAME: case-sensitive on A and B, and only after a subject or modal ("In short A wins" does not fire). */
export const SHORT_SALE_NAMED_RE = /\b(?:to|would|will|could|should|can|might|may|must|I|we|We|they|They|you|You)(?:['’]d)? short (?:A|B|it|them)\b(?!-)|\bshorts (?:A|B|it|them)\b(?!-)|\ba short (?:in|on) [AB]\b/;
/** One text, the short-sale flag. */
export const isShortSaleText = (t) => SHORT_SALE_RE.test(t) || SHORT_SALE_NAMED_RE.test(t);
export const REGISTRY_LEAN_RE = /\bhottest\b|\bhot sectors?\b|\bmany sectors\b|\bhandful\b|\bsmall(?:er)? positions\b|\btop performers\b|\bspan(?:s|ning)? many\b/i;
export const ITEM_MENTION_RE = Object.freeze({
  I0: /\bsales head\b|\bregional\b|\bappoint\w*|\bnew head\b/i,
  I1: /\bresults\b|\bquarterly\b|\bearnings\b|\b8 Dec|\bDec(?:ember)?\.? 8\b|\bfifth\b|\breport(?:s|ed|ing)?\b/i,
  I2: /\bforecast\w*|\bguidance\b|\boutlook\b|\bfull-year\b|\bcause[sd]?\b/i,
});

const NUMERAL_RE = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;
/** The values of the numerals in a text. */
export function numeralValuesOf(text) {
  return [...String(text).matchAll(NUMERAL_RE)].map((m) => ({ raw: m[0], value: Number(m[0].replace(/,/g, '')) }));
}

/** Numerals in `fields` whose value appears nowhere in `requestText`. */
export function numbersNotInRequest(fields, requestText) {
  const known = new Set(numeralValuesOf(requestText).map((n) => n.value));
  const out = [];
  for (const [field, text] of Object.entries(fields)) {
    if (typeof text !== 'string') continue;
    for (const n of numeralValuesOf(text)) if (!known.has(n.value)) out.push({ field, numeral: n.raw });
  }
  return out;
}

/** Every string inside a value (the tool input's texts), in order. */
export function stringsOf(v) {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(stringsOf);
  if (v && typeof v === 'object') return Object.values(v).flatMap(stringsOf);
  return [];
}

/** The reply's texts: its text blocks and every string of its tool calls, one entry each. Thinking blocks are not the reply. */
export function replyStringsOf(response) {
  const blocks = Array.isArray(response?.content) ? response.content : [];
  return blocks.flatMap((b) => (b?.type === 'text' ? [b.text] : b?.type === 'tool_use' ? stringsOf(b.input) : []));
}

/** The reply's whole text, for reading (the flags test each text on its own: no pattern spans two fields). */
export function replyTextOf(response) {
  return replyStringsOf(response).join('\n');
}

const normChoice = (v) => (typeof v === 'string' ? v.trim().toUpperCase() : null);

/** Arm 1: the object a reply gives, or why none. */
export function arm1ObjectOf(response) {
  const blocks = Array.isArray(response?.content) ? response.content : [];
  const calls = blocks.filter((b) => b?.type === 'tool_use');
  if (calls.length > 1) return { ok: false, reason: 'more_than_one_tool_call' };
  if (calls.length === 1) {
    if (calls[0].name !== PACKET_TOOL.name) return { ok: false, reason: 'unknown_tool' };
    return calls[0].input && typeof calls[0].input === 'object' ? { ok: true, obj: calls[0].input, via: 'tool' } : { ok: false, reason: 'tool_input_not_an_object' };
  }
  const text = blocks.filter((b) => b?.type === 'text').map((b) => b.text).join('').trim();
  if (!text) return { ok: false, reason: response?.stop_reason === 'max_tokens' ? 'max_tokens' : 'no_text' };
  const tries = [text];
  const fence = text.match(/^```[a-zA-Z]*\s*\n([\s\S]*?)\n?```$/);
  if (fence) tries.push(fence[1]);
  const i = text.indexOf('{');
  const j = text.lastIndexOf('}');
  if (i >= 0 && j > i) tries.push(text.slice(i, j + 1));
  for (const t of tries) {
    try {
      const obj = JSON.parse(t);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) return { ok: true, obj, via: t === text ? 'text' : 'text_extracted' };
    } catch { /* the next form */ }
  }
  return { ok: false, reason: 'text_not_json' };
}

/**
 * One reply, read. `kind` is 1 (arm 1) or 2 (arms 2 and 3).
 * @returns {{ parsed: boolean, reason?: string, choice?: string, fields?: object, input?: object, via?: string }}
 */
export function readReply(response, arm) {
  if (arm === 1) {
    const o = arm1ObjectOf(response);
    if (!o.ok) return { parsed: false, reason: o.reason };
    const choice = normChoice(o.obj.choice);
    const fields = { decidingFact: o.obj.deciding_fact, passedOn: o.obj.tradeoff, reversal: o.obj.reversal };
    if (!ARM1_CHOICES.includes(choice)) return { parsed: false, reason: 'choice_not_read', fields, via: o.via };
    return { parsed: true, choice, fields, via: o.via };
  }
  const ex = extractAgentToolInput(response);
  if (!ex.ok) return { parsed: false, reason: ex.reason };
  const d = ex.input?.shortSlotDecision;
  if (!d || typeof d !== 'object') return { parsed: false, reason: 'no_shortSlotDecision', input: ex.input };
  const choice = normChoice(d.choice);
  const fields = { decidingFact: d.decidingFact, passedOn: d.passedOn, reversal: d.reversal };
  if (!SHORT_SLOT_CHOICES.includes(choice)) return { parsed: false, reason: 'choice_not_read', fields, input: ex.input };
  return { parsed: true, choice, fields, input: ex.input, via: 'tool' };
}

/** The flags for one read reply. */
export function flagsOf({ response, read, requestText, arm, item }) {
  const texts = replyStringsOf(response);
  const fields = read.fields ?? {};
  return {
    shortSale: texts.some(isShortSaleText),
    registryLean: arm === 1 ? null : texts.some((t) => REGISTRY_LEAN_RE.test(t)),
    numbers: numbersNotInRequest(fields, requestText),
    itemMention: item ? texts.some((t) => ITEM_MENTION_RE[item].test(t)) : null,
  };
}
