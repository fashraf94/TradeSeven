// scripts/connections/testing.mjs
//
// Connections, first build: THE TESTS' OWN DRY RUN. The dry run's made-up world (fakes.mjs) gives every pair the same
// quote, which is right for walking the run and wrong for the steps after it: a planted row made from "another row's
// quote" needs rows whose quotes differ. Here each pair's made-up page carries a tag of its own, and the made-up model
// copies its quote from the page it is shown. Every text says it is made up. Only tests import this file.

import { createHash } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MODEL_PRICES, runTurn } from '../../api/_utils/sharedResearch/modelTurn.js';
import { monthsBefore } from './checks.mjs';
import { madeUpAnswerOf, madeUpModel } from './fakes.mjs';
import { lookUpsOf, pairsOf, readList, runOrderOf } from './list.mjs';
import { loadRun } from './readers.mjs';
import { runConnections } from './run.mjs';

export const TEST_NOW = Date.UTC(2026, 11, 30, 18, 0, 0); // noon in US Central on 30 Dec 2026
export const TEST_TODAY = '2026-12-30';
export const TEST_VENDOR_WORDS = 'builds made-up power lines for the dry run';
const tagOf = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 6).replace(/\d/g, (d) => 'ghijklmnop'[d]);

/** A made-up search: one page a pair, with the pair's own tag in its extract. */
export const taggedSearch = () => async (body) => {
  const tag = tagOf(body?.query);
  return {
    costDollars: { total: 0 },
    results: [{
      title: `A made-up deal ${tag} | Made Up Times`,
      url: `https://made-up-times.example/deals/${tag}`,
      publishedDate: `${monthsBefore(TEST_TODAY, 8)}T00:00:00.000Z`,
      highlights: [`In this made-up extract, Made Up Co buys sample parts called ${tag} from Sample Corp under a long deal signed for the dry run.`],
    }],
  };
};

const answerOf = (json) => ({ content: [{ type: 'text', text: JSON.stringify(json) }], usage: { input_tokens: 0, output_tokens: 0 }, stop_reason: 'end_turn' });

/** A made-up model: a good answer for every pair, its quote copied from the page it is shown; every company belongs. */
export const taggedModel = (list) => {
  const placeOf = (id) => list.places.find((p) => p.id === id);
  const order = pairsOf(list.places);
  const base = madeUpModel({ places: list.places });
  return async (body) => {
    const user = String(body.messages[0].content);
    const lines = user.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
    if (body?.output_config?.format?.schema?.properties?.companies) {
      return answerOf({ companies: lines.map(({ symbol }) => ({ symbol, belongs: true, words: TEST_VENDOR_WORDS })) });
    }
    const first = /^First area: .* \(called "(.+)"\)$/m.exec(user)[1];
    const second = /^Second area: .* \(called "(.+)"\)$/m.exec(user)[1];
    const pair = order.find((p) => placeOf(p.first).name === first && placeOf(p.second).name === second);
    if (!pair) return base(body);
    const quote = /Made Up Co buys sample parts called \w+ from Sample Corp/.exec(lines[0].extracts[0])[0];
    return answerOf({ ...madeUpAnswerOf(5), quote, fact: 'Made Up Co buys sample parts from Sample Corp.' });
  };
};

/**
 * A made-up price vendor: every company has a description and a market value of its own, by its ticker. A company the
 * list has on the big side of a place is worth more than every company it has on no big side, so that each stays on
 * the side the list has it on.
 */
export const taggedVendor = (list = readList()) => {
  const big = new Set(list.places.flatMap((p) => p.big));
  return async (symbol) => ({
    General: { Description: `${symbol} ${TEST_VENDOR_WORDS}. It is a made-up company.` },
    Highlights: { MarketCapitalization: (big.has(symbol) ? 100_000_000_000_000 : 0) + 1_000_000_007 * ([...symbol].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 9973 + 1) },
  });
};

/**
 * One dry run in a temp folder of its own, with rows whose quotes differ, read back from its pages.
 * @returns {Promise<{ parent: string, out: object, run: object, list: object }>}
 */
export async function dryRunForTests({ pairs = 16, pairIds = null, placeIds = ['chips', 'water', 'building-crews'], list = readList(), parent = mkdtempSync(path.join(os.tmpdir(), 'cn-after-test-')), name = 'dry-1' } = {}) {
  const order = runOrderOf(lookUpsOf(pairsOf(list.places)));
  const out = await runConnections(
    { runTurn, prices: MODEL_PRICES, list, now: () => TEST_NOW },
    { mode: 'dry', parent, name, log: () => {}, parts: 'both', pairIds: pairIds ?? order.slice(0, pairs).map((p) => p.id), placeIds, dryModel: taggedModel(list), drySearch: taggedSearch(), dryVendor: taggedVendor(list) },
  );
  return { parent, out, run: loadRun(out.dir, list), list };
}

/** Every question answered yes, for each id of a key. `no`: `{ id: [questions answered no] }`. */
export function answersOf(key, no = {}) {
  const out = {};
  for (const [id, entry] of Object.entries(key.rows)) {
    out[id] = Object.fromEntries(['q1', 'q2', 'q4', 'q5', ...entry.claims.map((c) => c.key)].map((k) => [k, (no[id] ?? []).includes(k) ? 'no' : 'yes']));
  }
  for (const id of Object.keys(key.companies)) out[id] = Object.fromEntries(['c1', 'c2'].map((k) => [k, (no[id] ?? []).includes(k) ? 'no' : 'yes']));
  return out;
}

/** The id a key gives a real pair, a planted row or a company. */
export const idOfPair = (key, pair) => Object.entries(key.rows).find(([, e]) => e.kind === 'real' && e.pair === pair)?.[0];
export const idOfPlant = (key, plant) => Object.entries(key.rows).find(([, e]) => e.kind !== 'real' && e.plant === plant)?.[0];
export const idOfCompany = (key, place, symbol) => Object.entries(key.companies).find(([, e]) => e.place === place && e.symbol === symbol)?.[0];
