// api/_utils/sharedResearch/peerMap.test.js
//
// The peer map, first version (beta task 1.4) — THE READER (build prompt §3.2, §3.4): the peers of this stock, on this
// session's list, today, each with its own evidence from the file; an expired link returned and marked, never hidden; a
// peer off the session's list returned apart, with the reason; a quote that is not exact_quote_verified never shown; no
// company twice. And who reads the map: only the form's route, inside its form action, after the model's turn.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { describe, it, expect } from 'vitest';
import { peerMapPeersOf, OFF_LIST_REASON } from './peerMap.js';
import { PEER_MAP_LINKS } from './peerMapData.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { companyOf, displayNameOf } from './form.js';

const TODAY = '2026-12-12';
const game = (symbol, today = TODAY) => peerMapPeersOf(symbol, { universe: gameUniverse, todayEt: today });
const research = (symbol, today = TODAY) => peerMapPeersOf(symbol, { universe: RESEARCH_SESSION_UNIVERSE, todayEt: today });
const link = (id) => PEER_MAP_LINKS.find((l) => l.linkId === id);
const CEG_MSFT = 'ai-data-center-electricity/CEG/power-crane-ppa';
const GLW_META = 'networking/GLW/glw-meta-supply-agreement';
const GIS_WMT = 'retail/GIS/retail-gis-wmt';
const MKC_WMT = 'retail/MKC/retail-mkc-wmt';
/** A peer as the reader shows it, from its link and the side chosen. */
const peerOf = (id, peer, relation, { today = TODAY, universe = gameUniverse } = {}) => {
  const l = link(id);
  return {
    symbol: peer, name: companyOf({ symbol: peer }, { universe }).name ?? displayNameOf(peer), relation, linkId: id, link: l.link, quote: l.named.quote,
    url: l.named.url, publishedDate: l.named.publishedDate, passage: l.named.passage, namedAs: l.named.namedAs, expiresOn: l.expiresOn, dueForRecheck: today > l.expiresOn,
  };
};

describe('the peers of a stock, on the session\'s list, today', () => {
  it('Constellation Energy: Microsoft, its customer, with the link sentence, the exact quote, its source and its date', () => {
    expect(game('CEG')).toEqual({ peers: [peerOf(CEG_MSFT, 'MSFT', 'customer')], offList: [] });
    const [p] = game('CEG').peers;
    expect(p).toMatchObject({ name: 'Microsoft Corporation', publishedDate: '2024-09-20', passage: 'source_passage', dueForRecheck: false });
    expect(p.quote).toContain('Microsoft');
    expect(p.url).toMatch(/^https:\/\/www\.constellationenergy\.com\//);
  });
  it('Microsoft: Constellation Energy, its supplier (the relation from each side)', () => {
    expect(game('MSFT')).toEqual({ peers: [peerOf(CEG_MSFT, 'CEG', 'supplier')], offList: [] });
  });
  it('Walmart on the game list: General Mills; McCormick is returned apart, off the list, with the reason', () => {
    expect(game('WMT')).toEqual({ peers: [peerOf(GIS_WMT, 'GIS', 'supplier')], offList: [{ ...peerOf(MKC_WMT, 'MKC', 'supplier'), name: displayNameOf('MKC'), reason: OFF_LIST_REASON }] });
    expect(game('WMT').offList[0]).toMatchObject({ namedAs: 'Wal-Mart Stores, Inc.', reason: 'It is not on this session\'s stock list.' });
  });
  it('Walmart on the research list: both suppliers, in the file\'s order', () => {
    const r = research('WMT');
    expect(r.offList).toEqual([]);
    expect(r.peers.map((p) => [p.symbol, p.relation])).toEqual([['GIS', 'supplier'], ['MKC', 'supplier']]);
    expect(r.peers[1]).toEqual(peerOf(MKC_WMT, 'MKC', 'supplier', { universe: RESEARCH_SESSION_UNIVERSE }));
  });
  it('Meta: Corning is off the game list and on the research list', () => {
    expect(game('META').peers).toEqual([]);
    expect(game('META').offList.map((p) => [p.symbol, p.relation, p.reason])).toEqual([['GLW', 'supplier', OFF_LIST_REASON]]);
    expect(research('META')).toEqual({ peers: [peerOf(GLW_META, 'GLW', 'supplier', { universe: RESEARCH_SESSION_UNIVERSE })], offList: [] });
    expect(research('GLW')).toEqual({ peers: [peerOf(GLW_META, 'META', 'customer', { universe: RESEARCH_SESSION_UNIVERSE })], offList: [] });
  });
  it.each(['NVDA', 'AVGO', 'HPE'])('%s: no peer (an operator, a context partner and two suppliers decide no relation)', (s) => {
    expect(research(s)).toEqual({ peers: [], offList: [] });
  });
  it.each(['DE', 'ZZZZ', '', null])('%j: a stock the map does not hold has none', (s) => {
    expect(game(s)).toEqual({ peers: [], offList: [] });
  });
  it('the names go through the form\'s helpers on the session\'s list', () => {
    const names = { MSFT: 'Microsoft (as the store names it)' };
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, names }).peers[0].name).toBe(companyOf({ symbol: 'MSFT' }, { universe: gameUniverse, names }).name);
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, names }).peers[0].name).toBe('Microsoft (as the store names it)');
  });
  it('the session\'s list and today are required: no silent default', () => {
    expect(() => peerMapPeersOf('CEG', { todayEt: TODAY })).toThrow('needs the session\'s universe');
    expect(() => peerMapPeersOf('CEG')).toThrow('needs the session\'s universe');
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse })).toThrow('needs today');
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: '12/12/2026' })).toThrow('needs today');
  });
});

describe('an expired link: returned and marked, never hidden', () => {
  it('on its expires_on day it is not yet due; the day after, it is due for a re-check and still returned', () => {
    expect(link(CEG_MSFT).expiresOn).toBe('2027-01-08');
    expect(game('CEG', '2027-01-07').peers[0].dueForRecheck).toBe(false);
    expect(game('CEG', '2027-01-08').peers[0].dueForRecheck).toBe(false);
    expect(game('CEG', '2027-01-09').peers).toEqual([peerOf(CEG_MSFT, 'MSFT', 'customer', { today: '2027-01-09' })]);
    expect(game('CEG', '2027-01-09').peers[0].dueForRecheck).toBe(true);
    expect(game('CEG', '2030-06-01').peers.map((p) => p.symbol)).toEqual(['MSFT']);
  });
  it('an off-list peer is marked the same way', () => {
    expect(game('WMT', '2027-02-23').offList[0]).toMatchObject({ symbol: 'MKC', dueForRecheck: true });
    expect(game('WMT', '2027-02-22').offList[0]).toMatchObject({ symbol: 'MKC', dueForRecheck: false });
  });
  it('a link with no valid expires_on is always due', () => {
    const links = [{ ...link(CEG_MSFT), expiresOn: null }];
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links }).peers[0].dueForRecheck).toBe(true);
  });
});

describe('a quote that is not exact_quote_verified is never shown', () => {
  it.each(['exact_quote_as_labeled_in_edition', 'paraphrase', null, undefined])('stored status %j: the link is not returned', (quoteStatus) => {
    const links = [{ ...link(CEG_MSFT), named: { ...link(CEG_MSFT).named, quoteStatus } }];
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
    expect(peerMapPeersOf('MSFT', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
  });
  it('a link that is not a pair, or whose relation is none or not a form relation, is not a peer', () => {
    for (const over of [{ pair: false }, { whenChosen: null }, { whenChosen: { CEG: null, MSFT: null } }, { whenChosen: { CEG: 'partner', MSFT: 'supplier' } }, { named: null }]) {
      expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [{ ...link(CEG_MSFT), ...over }] }).peers).toEqual([]);
    }
  });
});

describe('no company twice', () => {
  const base = link(CEG_MSFT);
  const second = (over) => ({ ...base, linkId: 'second', ...over, named: { ...base.named, ...over.named } });
  it('two links for one peer: the one whose quote is its own source_passage wins over an evidence passage', () => {
    const evidence = second({ named: { passage: 'ev-1', publishedDate: '2026-12-01' } });
    for (const links of [[base, evidence], [evidence, base]]) {
      const r = peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links });
      expect(r.peers.map((p) => p.linkId)).toEqual([CEG_MSFT]);
    }
  });
  it('both source passages: the later public date wins; on the same date, the earlier in the file', () => {
    const later = second({ named: { publishedDate: '2026-06-01' } });
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [base, later] }).peers.map((p) => p.linkId)).toEqual(['second']);
    const same = second({ named: { publishedDate: base.named.publishedDate } });
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [base, same] }).peers.map((p) => p.linkId)).toEqual([CEG_MSFT]);
  });
});

// ── who reads the map ───────────────────────────────────────────────────────

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const SKIP = new Set(['node_modules', 'dist', 'coverage', 'output', 'build']);
const CODE_FILE = /\.(?:js|jsx|mjs|cjs|ts|tsx)$/;
function walk(rel, out) {
  for (const ent of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || SKIP.has(ent.name)) continue;
    const child = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) walk(child, out);
    else if (CODE_FILE.test(ent.name)) out.push(child);
  }
  return out;
}
const isTest = (f) => /\.test\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f);
/** A module specifier naming the reader, or the record: any import, re-export, dynamic import or require, any case, with or without its extension. */
const SPECIFIER = String.raw`(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"][^'"]*`;
const NAMES_READER = new RegExp(`${SPECIFIER}/peermap(?:\\.m?js)?['"]`, 'i');
const NAMES_RECORD = new RegExp(`${SPECIFIER}/peermapdata(?:\\.m?js)?['"]`, 'i');
const importersIn = (files, names) => files.filter((f) => names.test(f.text)).map((f) => f.path).sort();

describe('who reads the map: the scanner catches every way of importing it (planted)', () => {
  it.each([
    ['an import of the reader', "import { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';", NAMES_READER],
    ['a dynamic import with no extension', "const m = await import('./peerMap');", NAMES_READER],
    ['a re-export', "export { peerMapPeersOf } from './peerMap.js';", NAMES_READER],
    ['a case variant', "import x from '../PeerMap.js';", NAMES_READER],
    ['a require', "const m = require('./sharedResearch/peerMap');", NAMES_READER],
    ['an import of the record', "import { PEER_MAP_LINKS } from './peerMapData.js';", NAMES_RECORD],
    ['a side-effect import of the record', "import '../sharedResearch/peerMapData';", NAMES_RECORD],
  ])('%s', (_, text, names) => {
    expect(importersIn([{ path: 'api/x.js', text }], names)).toEqual(['api/x.js']);
  });
  it('a comment that names the reader is not an import of it', () => {
    expect(importersIn([{ path: 'api/x.js', text: '// peerMap.js peerMapPeersOf answers it' }], NAMES_READER)).toEqual([]);
  });
});

describe('who reads the map: only the form\'s route, in its form action, after the model\'s turn (rules 1 and 4)', () => {
  const paths = walk('', []);
  // read once at collection time, outside any row's timeout (some 4,400 files)
  const files = paths.map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') })).filter((f) => /peermap/i.test(f.text));
  it('scans every code file in the repo', () => {
    expect(paths.length).toBeGreaterThan(4000);
    for (const p of ['api/forge/shared-research.js', 'src/App.jsx', 'scripts/peer-map/build-peer-map.mjs', 'vite.config.js']) expect(paths).toContain(p);
  });
  it('peerMapData.js is imported by the reader alone (and tests)', () => {
    expect(importersIn(files, NAMES_RECORD).filter((f) => !isTest(f))).toEqual(['api/_utils/sharedResearch/peerMap.js']);
  });
  it('peerMap.js is imported by the route alone (and tests); never by the prompts, the form\'s rules or anything in src/', () => {
    expect(importersIn(files, NAMES_READER).filter((f) => !isTest(f))).toEqual(['api/forge/shared-research.js']);
  });
  it('in the route, its one call is inside the form action, after the model\'s turn, with the session\'s universe', () => {
    const src = readFileSync(path.join(ROOT, 'api/forge/shared-research.js'), 'utf8');
    const ast = parse(src, { sourceType: 'module' });
    const calls = [];
    const walk = (n, fn) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x, fn); return; }
      const inFn = n.type === 'FunctionDeclaration' && n.id ? n.id.name : fn;
      if (n.type === 'CallExpression' && n.callee?.type === 'Identifier') calls.push({ name: n.callee.name, fn: inFn, start: n.start, args: src.slice(n.arguments[0]?.start ?? n.start, n.end) });
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end') walk(n[k], inFn);
    };
    walk(ast.program, null);
    const reads = calls.filter((c) => c.name === 'peerMapPeersOf');
    expect(reads.map((c) => c.fn)).toEqual(['stepForm']);
    expect(reads[0].args).toMatch(/\buniverse\b/);
    expect(reads[0].args).toMatch(/\btodayEt\b/);
    const turn = calls.find((c) => c.fn === 'stepForm' && c.name === 'runTurn');
    expect(turn.start).toBeLessThan(reads[0].start);
    // and nothing in the form's prompt module or its rules imports the map
    for (const f of ['formPrompt.js', 'form.js', 'formSchema.js', 'stepPrompt.js']) {
      expect(readFileSync(path.join(ROOT, 'api/_utils/sharedResearch', f), 'utf8')).not.toMatch(/(?:from\s+|import\()\s*['"][^'"]*peerMap/);
    }
  });
});
