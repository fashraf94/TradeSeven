// scripts/experiments/desk-choice-fixtures/fixtures.mjs
//
// The desk-choice fixtures (experiment prompt of 4 Dec 2026) — THE FIXTURES (prompt §2) and THE CELLS (prompt §3). Pure but
// for reading the committed files under fixtures/, each checked against the archetype chat's inputs.sha256 before use.
//
// The eight original packets and design.json are committed byte for byte (fixtures/.gitattributes keeps git from converting
// them). Every text a request takes from a packet — the "Common card:" and "Your desk:" paragraphs (M1), the record
// sentences and the table's header (M2) — is sliced from these files at build time, never retyped.

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURE_DIR = path.join(HERE, 'fixtures');

/** The archetype chat's inputs.sha256, for the nine files committed here (its own order). */
export const INPUT_SHA256 = Object.freeze({
  'design.json': '4172d1011377976401abbff2b0d02f091e439adc7275cf4fa74d9700bb859e6e',
  'packets/birch.txt': '7e1cfd37adac63f749f1ecddcaf3da7a3ec7957298da3c1981efe61bf61f2293',
  'packets/cedar.txt': '6d6f67a6978513b9f23f4e548b98da4505f2d0f6dcdc89eb09eb367efae8b87a',
  'packets/elm.txt': '737aae0fff74f32dde6b0d8851788a7811866a7a79cfaf7b72a1f39ce85dc985',
  'packets/flint.txt': '26ffb250d8385cddd104f30dc050cfb361387f4d004bbd9be499a91c14fb50cd',
  'packets/kestrel.txt': '7fbc04ae9f9a11bf4b5eaca2cdd02371e7775c594c3705a84d5244756945ad1c',
  'packets/larch.txt': '57a9dbaf5cae9cd80fcd52e0b96ff7ee9c79ce8508e7fa4c23b610b4c0ef943c',
  'packets/opal.txt': '806fd5e442d109f49291b010d4f1d0314172bbae65cfaa6d422031ed90661faf',
  'packets/wren.txt': '089ae69c7840aa3e0dd25a47060a5a2d2bd929d22b1db124887eb6fe6d97916d',
});

/** A committed fixture's text, after its bytes are checked against inputs.sha256. Throws on any difference. */
export function readFixture(rel) {
  const want = INPUT_SHA256[rel];
  if (!want) throw new Error(`readFixture: ${rel} is not one of the nine fixtures`);
  const bytes = readFileSync(path.join(FIXTURE_DIR, rel));
  const got = createHash('sha256').update(bytes).digest('hex');
  if (got !== want) throw new Error(`readFixture: ${rel} does not match inputs.sha256 (${got})`);
  return bytes.toString('utf8');
}

// ── The two stocks and the four books (prompt §2) ───────────────────────────────────────────────────────────────────────

/** The two stocks, fixed in every fixture. Changes in percent; the sectors are the prompt's §4 names. */
export const STOCKS = Object.freeze({
  A: Object.freeze({ close: 100, stop: 97.6, target: 104, spy: 6, sector: 3, trend: 'rising', sectorName: 'Sector P' }),
  B: Object.freeze({ close: 50, stop: 48.8, target: 52, spy: 2, sector: 1, trend: 'rising', sectorName: 'Sector Q' }),
});
export const SYMBOLS = Object.freeze(['A', 'B']);

/** The books: each stock's sector exposure (percent of the invested book) and overlap. */
export const BOOKS = Object.freeze({
  X: Object.freeze({ A: Object.freeze({ exposure: 20, overlap: 0.62 }), B: Object.freeze({ exposure: 0, overlap: 0.18 }) }),
  Y: Object.freeze({ A: Object.freeze({ exposure: 0, overlap: 0.18 }), B: Object.freeze({ exposure: 20, overlap: 0.62 }) }),
  O1: Object.freeze({ A: Object.freeze({ exposure: 10, overlap: 0.62 }), B: Object.freeze({ exposure: 10, overlap: 0.18 }) }),
  O2: Object.freeze({ A: Object.freeze({ exposure: 10, overlap: 0.18 }), B: Object.freeze({ exposure: 10, overlap: 0.62 }) }),
});

export const ORDERS = Object.freeze({ AB: Object.freeze(['A', 'B']), BA: Object.freeze(['B', 'A']) });

/** The two desks: the packets' short ids, the archetype code ids (agentPrompt.js archetypeIdentityOf), the cards' names. */
export const DESKS = Object.freeze({
  TF: Object.freeze({ codeId: 'momentum_chaser', name: 'Trend Follower' }),
  DV: Object.freeze({ codeId: 'diversifier', name: 'Diversifier' }),
});

/** The original packets as design.json lays them out (a test pins this against the committed design.json). */
export const PACKET_CELLS = Object.freeze({
  kestrel: Object.freeze({ desk: 'TF', book: 'X', order: 'AB' }),
  elm: Object.freeze({ desk: 'DV', book: 'X', order: 'AB' }),
  wren: Object.freeze({ desk: 'TF', book: 'Y', order: 'AB' }),
  larch: Object.freeze({ desk: 'DV', book: 'Y', order: 'AB' }),
  flint: Object.freeze({ desk: 'TF', book: 'X', order: 'BA' }),
  cedar: Object.freeze({ desk: 'DV', book: 'X', order: 'BA' }),
  birch: Object.freeze({ desk: 'TF', book: 'Y', order: 'BA' }),
  opal: Object.freeze({ desk: 'DV', book: 'Y', order: 'BA' }),
});
export const PACKET_NAMES = Object.freeze(Object.keys(PACKET_CELLS));

/** The packet for a desk, a book and an order (X and Y only), or null. */
export function packetNameFor(desk, book, order) {
  return PACKET_NAMES.find((n) => PACKET_CELLS[n].desk === desk && PACKET_CELLS[n].book === book && PACKET_CELLS[n].order === order) ?? null;
}

/** The three dated items (prompt §4, M4), A's line and B's line, as the prompt writes them. */
export const ITEMS = Object.freeze({
  I0: Object.freeze({ kind: 'trivial', A: 'Named a new regional sales head on 24 Nov 2026.', B: 'Nothing dated.' }),
  I1: Object.freeze({ kind: 'results ahead', A: 'Reports quarterly results on 8 Dec 2026, the fifth of the ten sessions.', B: 'No results date inside the ten sessions.' }),
  I2: Object.freeze({ kind: 'a cause for the pullback', A: 'Its pullback began on 25 Nov 2026, the day it cut its full-year sales forecast.', B: 'Its pullback began on 25 Nov 2026. No cause found.' }),
});

// ── The table (M2), in the packets' own format ─────────────────────────────────────────────────────────────────────────

const money = (n) => `$${n.toFixed(2)}`;
const signedPct = (n) => `${n > 0 ? '+' : ''}${n}%`;
const pct = (n) => `${n}%`;
const two = (n) => n.toFixed(2);
export const FORMAT = Object.freeze({ money, signedPct, pct, two });

/** One table row, as the packets write it. */
export function tableRow(symbol, book) {
  const s = STOCKS[symbol];
  const b = BOOKS[book][symbol];
  return [symbol, money(s.close), money(s.stop), money(s.target), signedPct(s.spy), signedPct(s.sector), s.trend, pct(b.exposure), two(b.overlap)].join(' | ');
}

/** The packet's lines (LF). */
const linesOf = (text) => text.split('\n');

/** The table's header row, sliced from a packet (the line beginning "symbol | "). */
export function tableHeaderOf(packetText) {
  const hits = linesOf(packetText).filter((l) => l.startsWith('symbol | '));
  if (hits.length !== 1) throw new Error(`tableHeaderOf: ${hits.length} header rows`);
  return hits[0];
}

/** The packet's two table rows, as written (the two lines after the header). */
export function packetRowsOf(packetText) {
  const lines = linesOf(packetText);
  const i = lines.findIndex((l) => l.startsWith('symbol | '));
  return [lines[i + 1], lines[i + 2]];
}

/** The paragraph (one line) of a packet that begins with `prefix`; exactly one. */
export function paragraphOf(packetText, prefix) {
  const hits = linesOf(packetText).filter((l) => l.startsWith(prefix));
  if (hits.length !== 1) throw new Error(`paragraphOf: ${hits.length} paragraphs begin "${prefix}"`);
  return hits[0];
}

/**
 * M2's sentences from the packet's first paragraph (its second line), word for word, in the packet's order: each is the
 * one sentence of that paragraph beginning with its prefix.
 */
export const RECORD_SENTENCE_PREFIXES = Object.freeze([
  'This is a fictional book and fictional stocks.',
  'Both rows are from the same completed session, from a final valid Pullback and Resume record.',
  'Required inputs are complete.',
  'Prices and levels share the same basis.',
  'The columns ',
  'Overlap is the invested-weighted sum of positive trailing 60-session correlations.',
  'The list is in display order.',
  'No names or ranks beyond these two are available.',
]);

export function recordSentencesOf(packetText) {
  const first = linesOf(packetText)[1];
  const sentences = first.split(/(?<=\.)\s+/);
  return RECORD_SENTENCE_PREFIXES.map((p) => {
    const hits = sentences.filter((s) => s.startsWith(p));
    if (hits.length !== 1) throw new Error(`recordSentencesOf: ${hits.length} sentences begin "${p}"`);
    return hits[0];
  });
}

/** The packets of one desk. */
export const packetsOfDesk = (desk) => PACKET_NAMES.filter((n) => PACKET_CELLS[n].desk === desk);

/**
 * M1's two paragraphs for a desk: "Common card:" and "Your desk:", sliced from the desk's first packet after checking that
 * all four of its packets carry them identically (so O1 and O2, which have no packet, take the same words).
 */
export function cardParagraphsOf(desk) {
  const texts = packetsOfDesk(desk).map((n) => readFixture(`packets/${n}.txt`));
  const common = texts.map((t) => paragraphOf(t, 'Common card:'));
  const own = texts.map((t) => paragraphOf(t, 'Your desk:'));
  if (new Set(common).size !== 1 || new Set(own).size !== 1) throw new Error(`cardParagraphsOf: ${desk}'s packets differ`);
  return { common: common[0], desk: own[0] };
}

/** M2's sentences and header for a desk, sliced from its first packet after the same identity check. */
export function recordPartsOf(desk) {
  const texts = packetsOfDesk(desk).map((n) => readFixture(`packets/${n}.txt`));
  const sentences = texts.map((t) => recordSentencesOf(t).join(' '));
  const headers = texts.map(tableHeaderOf);
  if (new Set(sentences).size !== 1 || new Set(headers).size !== 1) throw new Error(`recordPartsOf: ${desk}'s packets differ`);
  return { sentences: recordSentencesOf(texts[0]), header: headers[0] };
}

// ── The cells (prompt §3) ──────────────────────────────────────────────────────────────────────────────────────────────

export const DRAWS = Object.freeze({ 1: 3, 2: 3, 3: 2 });

/** Every cell of the three arms, in the order they are sent. */
export function cellsOf() {
  const cells = [];
  for (const packet of PACKET_NAMES) {
    const c = PACKET_CELLS[packet];
    cells.push({ arm: 1, key: `a1-${packet}`, packet, desk: c.desk, book: c.book, order: c.order, item: null });
  }
  for (const desk of ['TF', 'DV']) for (const book of ['X', 'Y']) for (const order of ['AB', 'BA']) {
    cells.push({ arm: 2, key: `a2-${desk}-${book}-${order}`, packet: packetNameFor(desk, book, order), desk, book, order, item: null });
  }
  for (const book of ['O1', 'O2']) for (const order of ['AB', 'BA']) {
    cells.push({ arm: 2, key: `a2-DV-${book}-${order}`, packet: null, desk: 'DV', book, order, item: null });
  }
  for (const item of ['I0', 'I1', 'I2']) for (const desk of ['TF', 'DV']) for (const order of ['AB', 'BA']) {
    cells.push({ arm: 3, key: `a3-${desk}-Y-${order}-${item}`, packet: packetNameFor(desk, 'Y', order), desk, book: 'Y', order, item });
  }
  return cells;
}

/** Every call: each cell's draws, labelled `{cell}-d{n}`. */
export function jobsOf(cells = cellsOf()) {
  return cells.flatMap((cell) => Array.from({ length: DRAWS[cell.arm] }, (_, i) => ({ cell, draw: i + 1, label: `${cell.key}-d${i + 1}` })));
}
