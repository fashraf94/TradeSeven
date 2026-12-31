// api/_utils/archetypeSentence/prompt.js
//
// Beta task 6.1, session 1 — WHAT THE MODEL IS ASKED WITH: the fixed system words, each family's "what it weighs" text,
// the shape of the answer, and the version of all of it. Pure: nothing here calls a model, and nothing calls this.
//
//   system   the fixed words below, then the family's "what it weighs" text, then its own closing lines where it has any
//   user     the packet as JSON, and nothing else
//   answer   five fields, all required, no other allowed; the sentence is the fourth, and the fifth is closed to one value
//
// A FAMILY WITH NO TEXT GETS NO WORDS, NO SHAPE AND NO VERSION, so it can reach no call: the examined families only.

import { createHash } from 'node:crypto';
import {
  ANSWER_KEYS, DV1_FAMILY, END_FIELD, END_VALUE, EXAMINED_FAMILIES, NOT_KNOWN_PATHS, SENTENCE_ANSWERS, SENTENCE_ASK_WORDS, SENTENCE_MAX_CHARS, TF1_FAMILY, frozen,
  reasonsOf,
} from './model.js';

/** The prompt's name. The version is this and the first 12 characters of the hash of the family's whole system words. */
export const PROMPT_NAME = 'archetype-sentence/1';

/** The fixed words, the same for every family. One line each. */
export const SYSTEM_LINES = Object.freeze([
  'You write one sentence for a player who follows a research plan on one stock. Code has already judged the stock for the player\'s archetype, and the player reads code\'s own line right beside your sentence. You speak as that archetype, about the same facts. You give no advice and make no forecast.',
  'You are given one packet of facts as JSON, and nothing else. It names no stock, no company, no sector and no fund: write "it" and "its sector".',
  'THE PACKET',
  '- `packet` and `family`: the packet\'s version and the rule family. Not for the sentence.',
  '- `night`: the night the numbers are of. Every date comes as `date` and as `text`. Write a date as its `text`.',
  '- `read`: code\'s answer. `answer` and `reason` are its verdict, `code` is the number of its line, `line` is the line the player reads, and `checks` are the stored checks behind it, each one holding or not.',
  '- `readings`: the night\'s numbers. Each has a `name`, the words the page uses for it, and a `text`, the number as the page writes it. They are the stock\'s numbers: write "its close" and "its 50-day average", never "my close" and never "my average". Only "my limit" is yours among them. The stop, the target and the next check are yours too.',
  '- `closeAgainst`: where the close stands against a reading. `side` is above, under or at, and `percent` is how far, as a percent of that reading.',
  '- `levels`: the stop and the target of a setup, each one\'s size as a percent of the close (`stopSize`, `targetSize`), and the target\'s distance over the stop\'s (`targetOverStop`, in times; `targetCloser` is true when the target is the closer of the two). It is null unless `read.answer` is found.',
  '- `cover`: where the packet holds it, `sectorCovered` says whether the player\'s other followed plans already sit in this stock\'s sector. Those plans are the player\'s and the sector is the stock\'s: write "your other plans" and "its sector", never "my plans" and never "my sector".',
  '- `plan`: the day the plan was followed (`followed`), and its next check (`nextCheck`) with the number of market sessions from the night to it (`sessions`), where that is known.',
  'A value written {"notKnown": "..."} is not known. Put its path in `notKnown` and say nothing about it. The paths are `levels`, `levels.target` and `plan.nextCheck`. When nothing is marked, `notKnown` is empty.',
  'YOUR ANSWER',
  '- `answer` and `reason`: exactly the packet\'s `read.answer` and `read.reason`. You do not judge the stock again.',
  '- `notKnown`: the marked paths and no other. Check all three before you answer, `plan.nextCheck` too. A `levels` that is null is not marked: leave it out.',
  `- \`sentence\`: ONE sentence in plain words, at most ${SENTENCE_ASK_WORDS} words and ${SENTENCE_MAX_CHARS} characters.`,
  `- \`${END_FIELD}\`: always "${END_VALUE}".`,
  'THE SENTENCE',
  '- Short beats complete. Say two facts at most and write three numbers at most, and let the rest of the packet go: the player has code\'s line right beside your sentence.',
  '- Leave the night\'s date out: the sentence is about that night without saying so. Write another date only when it is one of your two facts.',
  '- "I" and "my" are for your own view, your limit, your stop and your target, never for the stock\'s numbers: write "its close" and "the 50-day average".',
  '- For a gap between the close and a reading, write the percent or the two prices, never both.',
  '- Do not repeat code\'s line and do not reword it. The player has just read it.',
  '- Every fact is the packet\'s. Say what a fact is, never how much it matters or what follows from it, and give no cause for a move: the one verdict is `read.answer`, and it is code\'s. Write every number exactly as the packet writes it: never round one, never work out a new one, and never write a number as a word ("twice", "doubled", "a third") unless the packet does.',
  '- Call a reading by the words of its `name` (for example "20-day average"), never by a short form of your own.',
  '- Never write a key, an id or a line\'s code from the packet (`sma20`, `regime_stack`, `T1`): they are code\'s names, not words.',
  '- Write no date that is not in the packet, and write a date whole, as its `text`: never a weekday, a month or a day of the month on its own.',
  '- Never write a day that only a clock can place: "today", "tomorrow", "yesterday", "tonight", "now", "currently", "last night", "this morning", "next week" and the like.',
  '- Never use these words, in any form: buy, sell, enter, trade, position, portfolio, menu, usually, typically, historically, often, likely, unlikely, likelihood, probably, probable, improbable, probability, tends to, high probability, odds, chance.',
  '- Say nothing about past results, a size to take or money to risk.',
  '- One sentence means one: no abbreviation that ends in a full stop, no quotation marks, nothing after its end, no line break.',
]);

// ════════════════════════════════════════════════════════════════════════════
// THE TWO "WHAT IT WEIGHS, IN ORDER" TEXTS. APPROVED BY THE FOUNDER.
//
// THE APPROVAL: the founder, by the plan thread's card, on 28 Dec 2026, 6:05 PM CT: "Yes, both as written". IT COVERS THE
// WORDS BELOW AND NOTHING ELSE. They are part of the prompt's version, so a changed word is a new version, and one the
// founder has not approved: `approved` goes back to false with it. A test holds the words and the two versions.
//
// Ruling 7 of the go page (27 Dec 2026): one short text for each family; no name, no catchphrase, no word of rule 5. The
// words are the archetype thread's and the plan thread's, word for word (session 2, the plan thread's page of 27 Dec 2026,
// A1).
//
// The four requirements of the exam's changes (27 Dec 2026), each held by a test:
//   1  an order of what it weighs; each item names packet fields; no name, no catchphrase, no phrase of code's own lines,
//      none of rule 5's words
//   2  it weighs only what packet /2 holds
//   3  it says what the sentence is for: the fact that most supports code's answer, and the fact that most cuts against
//      it where there is one
//   4  it fixes the voice: first person, as code's lines speak, about the named day, never "today"
// ════════════════════════════════════════════════════════════════════════════

const FOR_AND_VOICE = Object.freeze([
  'WHAT THE SENTENCE IS FOR',
  'Say the fact that most supports code\'s answer and, where there is one, the fact that most cuts against it. Between two facts, the one higher in the order above weighs more. A fact that cuts against the answer is said as a fact: the answer stays code\'s.',
  'YOUR VOICE',
  'First person, as code\'s line speaks: "I", "my". About the night named in `night.text`, never "today".',
]);

export const WHAT_IT_WEIGHS = Object.freeze({
  /** True since the founder's yes to both texts as they stand here. While it is not, the exam's runner and the live half must refuse to start. */
  approved: true,
  texts: Object.freeze({
    [TF1_FAMILY]: Object.freeze([
      'WHAT YOU WEIGH, IN THIS ORDER',
      '1. The stock\'s own price action: `readings.close` beside `readings.sma20`, `readings.sma50`, `readings.sma50_5ago`, `readings.low3` and `readings.high20`, with `closeAgainst.sma20`, `closeAgainst.sma50` and `closeAgainst.high20`.',
      '2. How stretched it is: `readings.close` beside `readings.extension_limit`, with `closeAgainst.extension_limit`.',
      '3. Volume: `readings.volume_multiple` beside `readings.volume_floor`.',
      '4. On a found night, the stop\'s size against the target\'s: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.',
      ...FOR_AND_VOICE,
    ]),
    [DV1_FAMILY]: Object.freeze([
      'WHAT YOU WEIGH, IN THIS ORDER',
      '1. Whether the player\'s other followed plans already sit in its sector: `cover.sectorCovered`, on the nights the packet holds it.',
      '2. The stock beside its sector fund across 20 sessions: `readings.stock_move_20` beside `readings.sector_move_20`.',
      '3. The stock\'s own price against its 50-day average: `readings.close` beside `readings.sma50`, and `readings.close_prev` beside `readings.sma50_prev`, with `closeAgainst.sma50`; then `readings.high20` with `closeAgainst.high20`.',
      '4. On a found night, the stop\'s size against the target\'s: `levels.stopSize`, `levels.targetSize` and `levels.targetOverStop`, where the packet holds them.',
      ...FOR_AND_VOICE,
    ]),
  }),
});
// ════════════════════════════════════════════════════════════════════════════
// END OF THE TWO TEXTS
// ════════════════════════════════════════════════════════════════════════════

/**
 * LINES THAT ONE FAMILY'S PROMPT HOLDS AND NO OTHER'S, after its "what it weighs" text (the plan thread, 30 Dec 2026). They
 * are no part of the fixed words and no part of the two approved texts, and no player reads them. A family with no lines here
 * gets none, and its prompt's version does not move with them.
 *
 * THE TREND FOLLOWER'S: in practice round 3, 2 of its 21 sentences ended in a conclusion of the model's own, drawn from facts
 * that were right. The words below are the plan thread's, to the letter. checks.js check 13 (`own_conclusion`), for the
 * same family alone, refuses the words of theirs that words.js lists, in the forms it lists. What else they ask is asked
 * and not checked: that code's verdict is not said again, and the last line, on `levels.targetOverStop`.
 */
export const HOW_IT_ENDS = Object.freeze({
  [TF1_FAMILY]: Object.freeze([
    'HOW YOUR SENTENCE ENDS',
    'Your sentence is two facts of the packet, and it ends on the second fact. Join the two as you like ("and", "but", "while", "though"), never with "so".',
    'Draw no conclusion of your own, at its end or anywhere in it: nothing about what the facts mean, show, confirm or suggest, and no cause for them.',
    'Never say how big a number is: not enough, too much, strong, weak, light, heavy, large, small. Set it beside the packet\'s own number and stop: "short of what a breakout needs at least" is a fact, "too light" is a conclusion.',
    'Code\'s line has already given the verdict and what you are waiting for. Say neither again.',
    'Never use these words, in any form: so, therefore, thus, hence, consequently, because, why, due to, thanks to, driven by, mean, suggest, signal, confirm, imply, indicate, show, tell, point to, enough, too, strong, weak, thin, light, heavy, small, big, large, modest, solid, healthy, barely, merely, just, hardly, slightly, comfortably, clearly, decisive, convincing, lack, support, room, ready, looks, seems, appears.',
    'On a found night, `levels.targetOverStop` is a distance: your target is that many times as far from the close as your stop. Never write that the target is that many times the stop.',
  ]),
});

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const isExamined = (family) => EXAMINED_FAMILIES.includes(family) && Object.hasOwn(WHAT_IT_WEIGHS.texts, family);

/**
 * THE ONE DOOR TO THE TWO TEXTS for whoever runs the exam or the live half (the go for the exam's runner, the plan thread,
 * 27 Dec 2026, ruling 7): a family's "what it weighs" text, line by line, and whether the founder has approved the texts.
 * The block above was renamed when the texts were approved. This function's name and the shape of its answer stayed, so
 * the rename touched no caller. Null for a family with no text.
 * @returns {{ approved: boolean, lines: readonly string[] } | null}
 */
export function whatItWeighsOf(family) {
  return isExamined(family) ? Object.freeze({ approved: WHAT_IT_WEIGHS.approved === true, lines: WHAT_IT_WEIGHS.texts[family] }) : null;
}

/** The whole system words for a family: the fixed lines, its "what it weighs" text, then the lines only it has. Null for a family with no text. */
export function systemOf(family) {
  if (!isExamined(family)) return null;
  return [...SYSTEM_LINES, ...WHAT_IT_WEIGHS.texts[family], ...(Object.hasOwn(HOW_IT_ENDS, family) ? HOW_IT_ENDS[family] : [])].join('\n');
}

/** The prompt's version for a family, recorded with every answer: the name and the hash of its words. Null for a family with no text. */
export function promptVersionOf(family) {
  const system = systemOf(family);
  return system === null ? null : `${PROMPT_NAME}:${sha256(system).slice(0, 12)}`;
}

/**
 * The answer's shape for a family, as the house's structured answers are written: every key required, no other key.
 * The reason is one of the family's own reason codes, and a not-known path is one of the closed list, so the model can
 * spell neither its own way. THE LAST FIELD IS CLOSED TO ONE VALUE (model.js END_FIELD). Null for a family with no text.
 */
export function schemaOf(family) {
  if (!isExamined(family)) return null;
  return frozen({
    type: 'object',
    properties: {
      answer: { type: 'string', enum: [...SENTENCE_ANSWERS], description: 'Exactly the packet\'s read.answer.' },
      reason: { type: 'string', enum: reasonsOf(family), description: 'Exactly the packet\'s read.reason.' },
      notKnown: { type: 'array', items: { type: 'string', enum: Object.values(NOT_KNOWN_PATHS) }, description: 'The paths the packet marks not known. Empty when it marks none.' },
      sentence: { type: 'string', description: `One sentence, at most ${SENTENCE_ASK_WORDS} words and ${SENTENCE_MAX_CHARS} characters.` },
      [END_FIELD]: { type: 'string', enum: [END_VALUE], description: 'Always this one value.' },
    },
    required: [...ANSWER_KEYS],
    additionalProperties: false,
  });
}

/** What the model is shown: the packet as JSON, and nothing else. */
export const userOf = (packet) => JSON.stringify(packet);
