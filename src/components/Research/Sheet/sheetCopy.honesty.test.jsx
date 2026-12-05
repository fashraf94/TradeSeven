// Research Modal Build C — HONESTY (spec §4.4, BC-5, BC-14). Every new string
// and template, every rendered pack (six archetypes, three questions), and the
// RESEARCH ASK prompt block are scanned for the forbidden terms: the build's own
// ("the agent held off", "will bank", "stop at $X", "what it read"), Build A's,
// the Desk guard's agent verbs (deskHonesty.test.js), and the prompt registry's
// FORBIDDEN_SIGNALS (the prompt honesty sweep's list, applied to the new block).

import { describe, it, expect, beforeAll } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Parser } from 'acorn';
import acornJsx from 'acorn-jsx';
import { SHEET_COPY, SHELL_COPY, QUESTION_TEXT, FACTOR_WORDS, RISK_WORDS, RISK_REASON_WORDS, REGIME_WORDS } from './sheetCopy.js';
import { buildPacks, stanceOf, QUESTION_IDS } from './packs.js';
import { latestLineOf } from './latestLine.js';
import AnalysisSheet, { SheetActionRow } from './AnalysisSheet.jsx';
import { measuredSheetBattle, SHEET_NOW, ARCHETYPES, AAPL_DAILY, RANKINGS } from './__fixtures__/sheetBattles.js';
import { renderResearchAskBlock, RESEARCH_ASK_QUESTION_GUIDE } from '../../../../api/_utils/voiceLayerPrompt.js';
import { FORBIDDEN_SIGNALS } from '../../../../api/_utils/__fixtures__/promptHonestyRegistry.js';
// The Chart view's read (build prompt RD-13, Phase 0 point 8): its copy module lives in ../ChartRead/ and this
// file is where every copy module is held to the forbidden terms, so it is scanned here too.
import { CHART_READ_COPY, RULE_SET_COPY, REFUSAL_WORDS, REFUSAL_FALLBACK } from '../ChartRead/chartReadCopy.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DESK_FORBIDDEN = ['watching', 'thinking', 'researching', 'analyzing', 'about to', 'close to trading', 'wants to', 'looking at', 'eyeing', 'considering'];
const BUILD_A_FORBIDDEN = ['the agent held', 'will bank', 'guaranteed', 'will score', 'is going to'];
const SHEET_FORBIDDEN = ['the agent held off', 'will bank', 'what it read', 'will rotate', 'will swap'];
const ALL = [...DESK_FORBIDDEN, ...BUILD_A_FORBIDDEN, ...SHEET_FORBIDDEN];
const hit = (s, term) => new RegExp(`\\b${term.replace(/ /g, '\\s+')}\\b`, 'i').test(s);
// "stop at $X", in any spelling: a stop or a target beside a price.
const STOP_PRICE = /\b(stop|target|stop-loss|stoploss)\b[^.]{0,20}\$\s?\d/i;

const ARG = { arch: 'Trend Follower', sym: 'EOG', time: 'Fri 1:15', when: 'Tue 10/13', date: 'Tue 10/13', price: 154.76, d: 2, movePct: 4.3, points: 15, q: 'Does this protect the lead?', left: 7, question: 'Does this protect the lead?', text: 'Hold EOG.', label: 'next check 1:15', words: 'hold', preset: 'Aggressive', bust: '0.9', ticks: 3, trail: '1.5', next: 'next check 1:15', offPct: 1.2, high: 161.55, n: 6, rows: ['EOG 78'], gap: 1.64, gapPct: 1.0, asOf: 'Thu 10/15', score: 78.4, summary: 'Volume 2× on a break.', statement: 'An idea.', you: '62', them: '68', parts: ['an uptrend'], chg: 2.6, atrX: 1.05, entry: 154.76, f1: 'technicalScore', w1: 0.4, f2: 'baggerBombFit', w2: 0.3, side: 'above', huddle: true, names: ['XOM (6)'], band: '0.5', since: 'Tue 10/13', live: 162.1, word: 'next rung',
  // QF-2 – QF-4 (Nov 13): the book, the bench alternative, the lock, the downside.
  rungs: '−0.4', rank: 2, pending: ['CAT'], lowSym: 'EQIX', lowRungs: '−0.4', others: ['ETH'], atr: '2.8%', total: 68, gain: 53, banked: 15, hit: -10, entryGap: 2.45, entryPct: 2.37,
  down: { label: 'Bust', points: -10, price: 98.73, gap: 4.47, pct: 4.33 },
  // Ruling 2 (2026-11-13): the next check's time on the not-yet-ranked line.
  checkTime: '1:15' };
// Each QF-2 – QF-4 argument's other branch (the weakest itself, the only stock, nothing off the ladder, below entry,
// at the downside rung, no downside rung, nothing hit, no ATR reading).
const VARIANTS = { rank: [1, 6], pending: [[]], n: [1], others: [[]], entryGap: [-0.5, 0], down: [null, { label: 'Bust', points: -10, price: 98.73, gap: 0, pct: 0 }], hit: [0], atr: [null], checkTime: [null], atrX: [-0.45] };
const paramsOf = (fn) => fn.toString().slice(fn.toString().indexOf('(') + 1, fn.toString().indexOf(')')).split(',').map((p) => p.trim()).filter(Boolean);
// The two-view shell's templates (SHELL_COPY, SB-13): their own arguments. The agent's name is
// always handed in — a sample one here, never a literal in the copy.
const SHELL_ARG = { agent: 'Juno', arch: 'Trend Follower', time: 'Fri 1:15', rating: 'Buy', n: 24, name: 'EOG Resources', change: '+2.2%', who: 'Juno', group: 'Utilities', kind: 'technical', day: 'Wed Nov 11', v: 2.28, weekday: 'Fri', count: 6 };
function templates() {
  const out = [];
  for (const [k, v] of Object.entries(SHEET_COPY)) {
    if (typeof v === 'string') { out.push([k, v]); continue; }
    const names = paramsOf(v);
    for (const n of names) expect(ARG, `${k}(${n})`).toHaveProperty(n);
    out.push([k, v(...names.map((n) => ARG[n]))]);
    if (names.includes('points')) out.push([k, v(...names.map((n) => (n === 'points' ? 0 : ARG[n])))]);
    if (names.includes('names')) out.push([k, v(...names.map((n) => (n === 'names' ? [] : ARG[n])))]);
    if (names.includes('f2')) out.push([k, v(...names.map((n) => (n === 'f2' || n === 'w2' ? null : ARG[n])))]);
    for (const [key, vals] of Object.entries(VARIANTS)) if (names.includes(key)) for (const val of vals) out.push([k, v(...names.map((n) => (n === key ? val : ARG[n])))]);
  }
  for (const [k, v] of Object.entries(SHELL_COPY)) {
    if (typeof v === 'string') { out.push([`shell.${k}`, v]); continue; }
    const names = paramsOf(v);
    for (const n of names) expect(SHELL_ARG, `shell.${k}(${n})`).toHaveProperty(n);
    out.push([`shell.${k}`, v(...names.map((n) => SHELL_ARG[n]))]);
    // Each optional argument absent (no agent, no time, no day, browse's no one, n = 1).
    for (const gone of ['agent', 'time', 'day', 'who', 'change']) if (names.includes(gone)) out.push([`shell.${k}`, v(...names.map((n) => (n === gone ? null : SHELL_ARG[n])))]);
    if (names.includes('n')) out.push([`shell.${k}`, v(...names.map((n) => (n === 'n' ? 1 : SHELL_ARG[n])))]);
  }
  for (const table of [QUESTION_TEXT, FACTOR_WORDS, RISK_WORDS, RISK_REASON_WORDS, REGIME_WORDS]) for (const [k, v] of Object.entries(table)) out.push([k, v]);
  return out;
}

const BATTLES = {};
beforeAll(async () => { for (const a of ARCHETYPES) BATTLES[a] = await measuredSheetBattle({ archetype: a }); });
const args = (battle) => ({ battle, symbol: 'AAPL', nowMs: SHEET_NOW, row: { positionId: 'position-agent' }, live: 103.2, dailyBars: AAPL_DAILY, rankings: RANKINGS, standing: { player: 62, opponent: 68 }, directive: battle.directive, incumbent: 'ETH', battleId: 'stock-battle' });
const viewOf = (battle, question) => {
  const built = buildPacks(args(battle));
  const stance = stanceOf(args(battle));
  return {
    symbol: 'AAPL', archetype: built.lens.label, agentName: 'Juno', stance, latest: latestLineOf({ battle, symbol: 'AAPL', held: true }), latestWho: 'Trend Follower · Wed 12:45', latestTime: 'Wed 12:45',
    order: ['catch_up', 'protect_lead', 'better_than_stalled'], question, pack: question ? built.packs[question] : null, activeItem: null,
    budget: { left: 7, limit: 10 }, canAsk: !!question, answering: false, reply: { status: 'idle' }, filed: false, cockpit: () => {},
    ask() {}, pickQuestion() {}, backToQuestions() {}, tapItem() {},
  };
};
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

describe('every template of the copy module', () => {
  it.each(ALL)('never says "%s"', (term) => {
    for (const [k, s] of templates()) expect(hit(s, term), `${k}: ${s}`).toBe(false);
  });
  it('never puts a stop or a target beside a price (BC-5)', () => {
    for (const [k, s] of templates()) expect(STOP_PRICE.test(s), `${k}: ${s}`).toBe(false);
  });
  it('the string literals of the copy source (comments excluded) never say a forbidden term', () => {
    const src = readFileSync(path.join(HERE, 'sheetCopy.js'), 'utf8');
    const strings = [];
    const ast = Parser.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'Literal' && typeof n.value === 'string') strings.push(n.value);
      if (n.type === 'TemplateElement') strings.push(n.value.cooked);
      for (const v of Object.values(n)) if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    })(ast);
    expect(strings.length).toBeGreaterThan(50);
    for (const term of ALL) for (const s of strings) expect(hit(s, term), s).toBe(false);
  });
});

// The Chart view's read (RD-13): never "will", "likely", "should buy", "live", and never a stop or a target beside
// a price — on top of every term the sheet's own copy is held to.
const CHART_READ_FORBIDDEN = [...ALL, 'will', 'likely', 'should buy', 'live'];
const CR_ARG = { day: 'Tue Nov 17', weekday: 'Tue', why: 'a split or dividend inside the window', ruleSet: 'tf-setup-v2', asOf: 'as of Tue Nov 17 close', n: 73, of: 3, time: 'Wed 1:44 PM ET', names: '20-day, 50-day', sma: '$141.10', high: '$148.90', x: '1.6', parts: ['closed below its 20-day ($141.10)', 'the 50-day is falling'], fact: 'the close', facts: 'the 50-day and the close', avg: '5.3M', many: true, price: '$361.78', side: 'above', group: 'Uptrend', name: 'Close above the 20-day', pct: '3.4%', agent: 'Momentum Chaser' };
// CP-3 (TD-5): the "today so far" line never reads as a result — on top of every term above, never these.
const TODAY_FORBIDDEN = ['holds', 'hold', 'passes', 'pass', 'would', 'count', 'counts', 'confirmed', 'valid', 'signal'];
function chartReadTemplates() {
  const out = [];
  const walk = (prefix, obj) => {
    for (const [k, v] of Object.entries(obj)) {
      const key = `${prefix}.${k}`;
      if (typeof v === 'string') out.push([key, v]);
      else if (typeof v === 'function') {
        const names = paramsOf(v);
        for (const n of names) expect(CR_ARG, `${key}(${n})`).toHaveProperty(n);
        out.push([key, v(...names.map((n) => CR_ARG[n]))]);
        if (names.includes('many')) out.push([key, v(...names.map((n) => (n === 'many' ? false : CR_ARG[n])))]);
      } else if (v && typeof v === 'object') walk(key, v);
    }
  };
  walk('chartRead', CHART_READ_COPY);
  walk('ruleSet', RULE_SET_COPY);
  walk('refusal', REFUSAL_WORDS);
  out.push(['refusal.fallback', REFUSAL_FALLBACK]);
  return out;
}

describe('the Chart view\'s read: every template and every literal of its copy module (RD-13)', () => {
  it('the scan covers the module (every word the read shows)', () => {
    expect(chartReadTemplates().length).toBeGreaterThan(80);
  });
  it.each(CHART_READ_FORBIDDEN)('never says "%s"', (term) => {
    for (const [k, s] of chartReadTemplates()) expect(hit(s, term), `${k}: ${s}`).toBe(false);
  });
  it('never puts a stop or a target beside a price', () => {
    for (const [k, s] of chartReadTemplates()) expect(STOP_PRICE.test(s), `${k}: ${s}`).toBe(false);
  });
  it('the string literals of chartReadCopy.js (comments excluded) never say a forbidden term', () => {
    const src = readFileSync(path.join(HERE, '..', 'ChartRead', 'chartReadCopy.js'), 'utf8');
    const strings = [];
    const ast = Parser.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'Literal' && typeof n.value === 'string') strings.push(n.value);
      if (n.type === 'TemplateElement') strings.push(n.value.cooked);
      for (const v of Object.values(n)) if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    })(ast);
    expect(strings.length).toBeGreaterThan(80);
    for (const term of CHART_READ_FORBIDDEN) for (const s of strings) expect(hit(s, term), s).toBe(false);
    for (const s of strings) expect(STOP_PRICE.test(s), s).toBe(false);
  });
  it('each rule bites (planted)', () => {
    expect(hit('The pattern will hold.', 'will')).toBe(true);
    expect(hit('A likely bounce.', 'likely')).toBe(true);
    expect(hit('You should  buy here.', 'should buy')).toBe(true);
    expect(hit('The live price.', 'live')).toBe(true);
    expect(STOP_PRICE.test('A stop at $141.10.')).toBe(true);
    expect(hit('It delivers.', 'live')).toBe(false); // a word boundary, not a substring
  });
  it('CP-3 (TD-5): every template of the "today so far" line — with every side — never reads as a result', () => {
    const T = CHART_READ_COPY.today;
    const outs = [];
    for (const side of [T.above, T.below, T.at]) outs.push(T.lead('$361.78'), T.fast(side, 'Wed'), T.slow(side, 'Wed'));
    outs.push(T.high('Wed', '$366.70'), T.low('Wed', '$347.45'), T.tail); // FU-2: the clauses print their price
    expect(T.high('Wed', '$366.70')).toContain('($366.70) (5)');
    expect(T.low('Wed', '$347.45')).toContain('($347.45) (6)');
    expect(outs.length).toBe(12);
    for (const s of outs) {
      for (const term of [...CHART_READ_FORBIDDEN, ...TODAY_FORBIDDEN]) expect(hit(s, term), `${term}: ${s}`).toBe(false);
      expect(STOP_PRICE.test(s), s).toBe(false);
      expect(/[✓✗•●]/.test(s), s).toBe(false); // no glyph
    }
    expect(hit('The check holds today.', 'holds')).toBe(true); // the sweep bites
  });
  it('LV-11 (build prompt of 3 Dec 2026): every line of the setup\'s levels — never will, likely, should, buy, sell, odds, win or live, apart from "not its odds"', () => {
    const outs = chartReadTemplates().filter(([k]) => k.startsWith('chartRead.levels.')).map(([, s]) => s);
    // Every template once more with LV-5's other sides (the price at the stop, at the target).
    const L = CHART_READ_COPY.levels;
    outs.push(L.fromToday('$96.00', '0.1'), L.todayStopped('$96.00'), L.todayReached('$106.00'));
    expect(outs.length).toBeGreaterThanOrEqual(18);
    const allowed = (s) => s.replace(/\bnot its odds\b/gi, '');
    for (const s of outs) {
      for (const term of [...CHART_READ_FORBIDDEN, ...LEVELS_FORBIDDEN]) expect(hit(allowed(s), term), `${term}: ${s}`).toBe(false);
    }
    // The sweep bites, and the one exception is only that phrase.
    expect(hit(allowed('The odds favour it.'), 'odds')).toBe(true);
    expect(hit(allowed('The shape of the bet, not its odds.'), 'odds')).toBe(false);
    expect(hit('A buy here.', 'buy')).toBe(true);
    expect(hit('Inside the window.', 'win')).toBe(false); // a word boundary, not a substring
  });
});

// LV-11: the levels card's own forbidden words, on top of the read's.
const LEVELS_FORBIDDEN = ['will', 'likely', 'should', 'buy', 'sell', 'odds', 'win', 'live'];

// Review LB1-2 (refuter LBV1-2): the Chart view's read components too — the levels card's words are swept as copy (LV-11),
// so a word written into a component would pass every sweep; ChartReadCards.jsx's header already claims none is.
describe('the sheet components hold no words of their own — every string is the copy module\'s', () => {
  it.each([
    'AnalysisSheet.jsx', 'AskReply.jsx', 'ShellTabs.jsx', 'WhatsMoving.jsx',
    '../ChartRead/ChartReadBand.jsx', '../ChartRead/ChartReadCards.jsx', '../ChartRead/ChartReadChecks.jsx', '../ChartRead/ChartReadPage.jsx', '../ChartRead/ChartReadStrip.jsx',
  ])('%s has no JSX text or string child with letters', (file) => {
    const src = readFileSync(path.join(HERE, file), 'utf8');
    const ast = Parser.extend(acornJsx()).parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
    const bad = [];
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'JSXText' && /[A-Za-z]/.test(n.value)) bad.push(n.value.trim());
      if (n.type === 'JSXExpressionContainer' && n.expression?.type === 'Literal' && typeof n.expression.value === 'string' && /[A-Za-z]/.test(n.expression.value)) bad.push(n.expression.value);
      for (const v of Object.values(n)) if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    })(ast);
    expect(bad).toEqual([]);
  });
});

describe('the agent\'s name is never a literal (SB-13, R-23): the shell\'s sources hold no agent name', () => {
  // A literal scan can only look for names it knows: the round-5 sample and the test fixtures' own.
  // The rendered rows (here and in the modal's) prove the label carries the view's agentName.
  it('no string literal in the sheet\'s modules or the header names a known agent ("Shadow", the round-5 sample; "Juno", the fixtures\')', () => {
    const files = [...readdirSync(HERE).filter((f) => /\.(js|jsx)$/.test(f) && !/\.test\./.test(f)).map((f) => path.join(HERE, f)), path.join(HERE, '..', 'ChartHeader.jsx')];
    const found = [];
    for (const f of files) {
      const ast = Parser.extend(acornJsx()).parse(readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
      (function walk(n) {
        if (!n || typeof n !== 'object') return;
        const s = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : n.type === 'JSXText' ? n.value : null;
        if (s && /\b(Shadow|Juno)\b/.test(s)) found.push(`${path.basename(f)}: ${s}`);
        for (const v of Object.values(n)) if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
      })(ast);
    }
    expect(files.length).toBeGreaterThan(10);
    expect(found).toEqual([]);
  });
});

describe('every rendered pack — six archetypes, every question, and Layer 0', () => {
  it.each(ARCHETYPES)('%s: no forbidden term, no stop price, no RSI / RVOL / MACD claim (a held receipt never has them — Phase 0 §B)', (a) => {
    const html = [null, ...QUESTION_IDS].map((q) => renderToStaticMarkup(<><AnalysisSheet view={viewOf(BATTLES[a], q)} /><SheetActionRow view={viewOf(BATTLES[a], q)} /></>)).join('\n');
    const text = textOf(html);
    expect(text).toContain('What it decided');
    for (const term of ALL) expect(hit(text, term), term).toBe(false);
    expect(STOP_PRICE.test(text)).toBe(false);
    expect(text).not.toMatch(/\bRSI\b|\bRVOL\b|\bMACD\b/);
    // R-23 (amends R-12): the voice label names the player's OWN agent — the view's agentName
    // (Juno here) — never a hardcoded one; the round-5 sample name never reaches the modal.
    expect(text).toContain(`Juno · ${viewOf(BATTLES[a], null).archetype}`);
    expect(text).not.toMatch(/\bShadow\b/);
  });
});

describe('QF-7 — the per-question instruction', () => {
  it('the two held-stock questions carry their line; every other question renders exactly as before (no line added)', () => {
    const items = [{ kind: 'check_read', fact: 'x', status: 'verified', source: { label: 'y' }, at: null }];
    const base = (q) => renderResearchAskBlock({ symbol: 'AAPL', questionId: q, question: QUESTION_TEXT[q], items });
    for (const q of ['catch_up', 'protect_lead', 'better_than_stalled']) expect(base(q)).not.toMatch(/For this question/);
    expect(base('weakest_spot')).toContain(RESEARCH_ASK_QUESTION_GUIDE.weakest_spot);
    expect(base('take_profit')).toContain(RESEARCH_ASK_QUESTION_GUIDE.take_profit);
    for (const g of Object.values(RESEARCH_ASK_QUESTION_GUIDE)) {
      expect(g).toMatch(/no trade; the player decides/);
      for (const [name, re] of FORBIDDEN_SIGNALS) expect(re.test(g), name).toBe(false);
      for (const term of ALL) expect(hit(g, term), term).toBe(false);
    }
  });
});

describe('the prompt honesty sweep, applied to the RESEARCH ASK block', () => {
  it.each(ARCHETYPES)('%s: the rendered block trips no FORBIDDEN_SIGNAL and no forbidden term, and the pack sits inside the delimiters', (a) => {
    const { packs } = buildPacks(args(BATTLES[a]));
    for (const q of QUESTION_IDS) {
      const block = renderResearchAskBlock({ symbol: 'AAPL', questionId: q, question: QUESTION_TEXT[q], items: packs[q].items });
      for (const [name, re] of FORBIDDEN_SIGNALS) expect(re.test(block), name).toBe(false);
      for (const term of ['will bank', 'the agent held off', 'what it read']) expect(hit(block, term), term).toBe(false);
      expect(STOP_PRICE.test(block)).toBe(false);
      const open = block.indexOf('<RESEARCH_ASK_PACK>');
      const close = block.indexOf('</RESEARCH_ASK_PACK>');
      expect(open).toBeGreaterThan(0);
      for (const it of packs[q].items) { const at = block.indexOf(it.fact); expect(at > open && at < close, it.fact).toBe(true); }
    }
  });
});
