// src/components/CommandCenter/hub/bandModel.test.js
//
// The portfolio hub's slice 2 — the band's pure model (hub/bandModel.js; spec 20261126 §4 slice 2; Amendment C PH-38, PH-39, PH-41).
// The views are the server's own (buildBookView over the B5 scenes); the agent-name rule is pinned equal to the server's.
// Amendment J (Practice Field B7): PH-106 the split's use is the view's `use.text` and `use.bar`; PH-107 the name is the view's
// `agent.name` first; PH-108 a server line's parts between its " · " separators.

import { describe, expect, it } from 'vitest';
import {
  BAND_AGENT_NAME_MAX, BAND_SHAPES, bandAgentName, bandAgentNameOf, bandArchetypeOf, bandArchetypeRate, bandKeepWhole, bandOf,
  bandPhoneShape, bandRegionLabel, bandShapeOf, bandSizesOf, bandSplitOf, bandStatusOf, bandAgentFigureLabel, bandHalfAreasOf,
  bandOpensOf, bandNameSizeOf, bandAgentDrawSize, bandBeatOf, BAND_AGENT_FILL, BAND_AGENT_FILL_DEFAULT, BAND_BEATS, BAND_DESK_ROW_FIXED,
  BAND_DESK_NAME_COLUMN, BAND_DESK_FIGURE_MIN, BAND_DESK_FIGURE_MAX, bandDeskFigure, BAND_PHONE_MODES, bandViewAgentNameOf, bandAgentNameFor,
  LINE_PART_SEP, linePartsOf,
} from './bandModel';
import * as BAND_MODEL from './bandModel';
import { BOOK_DESK_IDS } from './bookTabs';
import { HUB_COMPOSITIONS } from './composition';
import { PORTFOLIO_HUB_COPY as BOOK } from './hubCopy';
import { AGENT_GIVEN_NAME_MAX, buildBookView, plainGivenName } from '../../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';

const viewOf = (scene, opts) => JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene, opts))));
const ready = (name) => ({ status: 'ready', agent: { id: 'a', name, archetype: 'degen' } });
const cp = (n) => String.fromCodePoint(n);

describe('the agent\'s name (PH-38): the hub\'s own agent\'s, by the rule the server names the desks with', () => {
  // Every case the server's rule decides (B5 report §2, R-1, R-2): the band and the desks' names never disagree on a fallback.
  const NAMES = [
    'Atlas', '  Atlas  ', 'Big Al', 'Ω-7', 'Atlas🚀', `👩${cp(0x200d)}💻`, `کار${cp(0x200c)}گر`, '<b>Atlas</b>', 'A'.repeat(20), 'A'.repeat(21),
    `${'😀'.repeat(20)}`, `${'😀'.repeat(21)}`, '', '   ', `Atl${cp(0x202e)}as`, `At${cp(0x200b)}las`, `At${cp(0xad)}las`, `Atlas${cp(0x0007)}`, `At\nlas`,
    `${cp(0x2028)}`, cp(0x2800), `${cp(0x200d)}${cp(0x200d)}`, cp(0x0301), `${cp(0xfe0f)}`, cp(0xd800), null, undefined, 42, {}, ['Atlas'],
  ];
  it.each(NAMES.map((n) => [JSON.stringify(n) ?? String(n), n]))('%s: the same answer as the server\'s plainGivenName', (_, name) => {
    expect(bandAgentName(name)).toBe(plainGivenName(name));
  });

  it('the limit is the server\'s, and a usable name is shown trimmed, never cut short', () => {
    expect(BAND_AGENT_NAME_MAX).toBe(AGENT_GIVEN_NAME_MAX);
    expect(bandAgentName('  Atlas ')).toBe('Atlas');
    expect(bandAgentName('A'.repeat(21))).toBeNull();
  });

  it('from the hub\'s agent read: only a ready read with an agent names it', () => {
    expect(bandAgentNameOf(ready('Atlas'))).toBe('Atlas');
    expect(bandAgentNameOf({ status: 'loading', agent: { name: 'Atlas' } })).toBeNull();
    expect(bandAgentNameOf({ status: 'ready', agent: null })).toBeNull();
    expect(bandAgentNameOf(null)).toBeNull();
    // A view that names no agent (Amendment J PH-107: the view's name comes first), so the hub's unusable name is the fallback.
    expect(bandOf({ book: viewOf('sample', { agentName: null }), agentRead: ready(`Atl${cp(0x202e)}as`) }).agent.name).toBe(BOOK.band.agentFallback);
  });
});

// Amendment J PH-107 (Practice Field B7): the view's `agent.name`, then the hub's own agent's name, then "Your agent", each by the
// server's rule. The view's name is the one its desks are named with, so the band and the desks never disagree.
describe('the agent\'s name (Amendment J PH-107): the view\'s agent.name first, then the hub\'s agent\'s, then "Your agent"', () => {
  it('the view\'s name, by the same rule: a usable name, trimmed; anything else none', () => {
    expect(bandViewAgentNameOf(viewOf('sample'))).toBe('Atlas');
    expect(bandViewAgentNameOf({ agent: { name: ' Nova ' } })).toBe('Nova');
    for (const book of [null, undefined, {}, { agent: null }, { agent: 'Nova' }, { agent: { name: null } }, { agent: { name: '   ' } }, { agent: { name: 'A'.repeat(21) } }, { agent: { name: `No${cp(0x202e)}va` } }, { agent: { name: ['Nova'] } }]) {
      expect(bandViewAgentNameOf(book), JSON.stringify(book)).toBeNull();
    }
  });

  it('the order: the view\'s, then the hub\'s, then none (the caller\'s fallback)', () => {
    const CASES = [
      [{ agent: { name: 'Nova' } }, 'Atlas', 'Nova'],
      [{ agent: { name: 'Nova' } }, null, 'Nova'],
      [{ agent: { name: null } }, 'Atlas', 'Atlas'],
      [{ agent: { name: 'A'.repeat(21) } }, 'Atlas', 'Atlas'],
      [{}, '  Atlas ', 'Atlas'],
      [null, 'Atlas', 'Atlas'],
      [{ agent: { name: '   ' } }, '   ', null],
      [null, null, null],
      [null, `At${cp(0x200b)}las`, null],
    ];
    for (const [book, hub, expected] of CASES) expect(bandAgentNameFor(book, hub), JSON.stringify([book, hub])).toBe(expected);
  });

  it('the band whole: its name is the view\'s over the hub\'s, and "Your agent" with neither', () => {
    expect(bandOf({ book: { ...viewOf('sample'), agent: { name: 'Nova' } }, agentRead: ready('Atlas') }).agent.name).toBe('Nova');
    expect(bandOf({ book: { ...viewOf('sample'), agent: { name: null } }, agentRead: ready('Atlas') }).agent.name).toBe('Atlas');
    expect(bandOf({ book: { ...viewOf('sample'), agent: { name: null } }, agentRead: null }).agent.name).toBe(BOOK.band.agentFallback);
    expect(bandOf({ book: viewOf('sample'), agentRead: null }).agent.name).toBe('Atlas');
  });
});

describe('the archetype (PH-38): the view\'s, the archetype the book runs under', () => {
  it('its code and name from the view; "Your archetype" with no name; nothing from the agent\'s battle archetype', () => {
    const view = viewOf('sample');
    expect(bandArchetypeOf(view)).toEqual({ codeId: 'momentum_chaser', name: 'Trend Follower' });
    const band = bandOf({ book: view, agentRead: ready('Atlas') });
    expect(band.archetype).toMatchObject({ codeId: 'momentum_chaser', name: 'Trend Follower', role: BOOK.band.archetypeRole });
    expect(bandArchetypeOf({ archetype: { codeId: 'retired_archetype', name: null } })).toEqual({ codeId: 'retired_archetype', name: null });
    expect(bandOf({ book: { archetype: { codeId: 'retired_archetype', name: null } } }).archetype.name).toBe(BOOK.band.archetypeFallback);
    expect(bandOf({ book: { archetype: null } }).archetype).toMatchObject({ codeId: null, name: BOOK.band.archetypeFallback });
    expect(bandOf({ book: { archetype: { codeId: '', name: '  ' } } }).archetype).toMatchObject({ codeId: null, name: BOOK.band.archetypeFallback });
  });
});

describe('the status lines: each desk\'s own strip text, matched by its desk id (PH-41)', () => {
  it('the sample day, a failed check, and a desk with no line today', () => {
    expect(BOOK_DESK_IDS).toEqual({ agent: 'shadow', archetype: 'archetype' });
    const sample = viewOf('sample');
    expect(bandStatusOf(sample, 'shadow')).toBe('held 3 · passed on 3 drafts');
    expect(bandStatusOf(sample, 'archetype')).toBe('held 2');
    expect(bandStatusOf(viewOf('failed'), 'archetype')).toBe("could not complete today's check; nothing changed.");
    expect(bandStatusOf(viewOf('newBook'), 'archetype')).toBeNull();
    // Matched by id, never by position: the strip reversed reads the same.
    const reversed = { ...sample, strip: [...sample.strip].reverse() };
    expect([bandStatusOf(reversed, 'shadow'), bandStatusOf(reversed, 'archetype')]).toEqual(['held 3 · passed on 3 drafts', 'held 2']);
    expect(bandStatusOf({ strip: null }, 'shadow')).toBeNull();
  });
});

describe('the split (PH-39): the view\'s parts by key, every word and figure the server\'s', () => {
  it('the sample day: the three parts as the view gives them', () => {
    const view = viewOf('sample');
    const split = bandSplitOf(view);
    // Amendment J PH-106: a desk's use is the view's words and its fill, `{ text, bar }`; the percent figure is not read.
    expect(split.agent).toEqual({ name: 'Atlas’s desk', share: { text: '70%', number: 0.7 }, use: { text: '35% in use', bar: view.split.parts[0].use.bar } });
    expect(split.archetype).toEqual({ name: 'Trend Follower’s desk', share: { text: '20%', number: 0.2 }, use: { text: 'All in use', bar: 1 } });
    expect(split.cash).toEqual({ name: 'Cash', share: { text: '10%', number: 0.1 } });
  });

  it('use: null keeps the shares; no split, or one with a part missing or unreadable, is no split', () => {
    const waiting = bandSplitOf(viewOf('waiting'));
    expect([waiting.agent.use, waiting.archetype.use]).toEqual([null, null]);
    expect(bandSplitOf({ split: null })).toBeNull();
    const view = viewOf('sample');
    expect(bandSplitOf({ split: { parts: view.split.parts.filter((p) => p.key !== 'agent') } })).toBeNull();
    const badShare = JSON.parse(JSON.stringify(view));
    badShare.split.parts[1].share.number = 1.4;
    expect(bandSplitOf(badShare)).toBeNull();
    const badUse = JSON.parse(JSON.stringify(view));
    badUse.split.parts[0].use.bar = Number.NaN;
    expect(bandSplitOf(badUse).agent.use).toBeNull();
    // Review S2T: a negative share is no split; a negative or endless bar is no use. (Amendment J PH-106: the percent is not read, so a
    // use with no percent is still a use: the next row.)
    const negShare = JSON.parse(JSON.stringify(view));
    negShare.split.parts[1].share.number = -0.1;
    expect(bandSplitOf(negShare)).toBeNull();
    for (const spoil of [(u) => { u.bar = -0.1; }, (u) => { u.bar = Infinity; }, (u) => { delete u.bar; }, (u) => { u.bar = '0.3'; }]) {
      const v = JSON.parse(JSON.stringify(view));
      spoil(v.split.parts[0].use);
      expect(bandSplitOf(v).agent.use).toBeNull();
    }
    const reversed = { split: { parts: [...view.split.parts].reverse() } };
    expect(bandSplitOf(reversed)).toEqual(bandSplitOf(view));
  });

  // Amendment J PH-106: the line under a desk is its `use.text`, word for word; with none it is empty, and the fill still follows the bar.
  it('PH-106: the use\'s words are the view\'s text as given, or null with none; the percent is never read, the fill always the bar', () => {
    const view = viewOf('sample');
    for (const [text, expected] of [['All in use', 'All in use'], ['83% in use', '83% in use'], [' 7% in use ', ' 7% in use '], [null, null], ['', null], [42, null], [undefined, null]]) {
      const v = JSON.parse(JSON.stringify(view));
      if (text === undefined) delete v.split.parts[0].use.text;
      else v.split.parts[0].use.text = text;
      expect(bandSplitOf(v).agent.use, JSON.stringify(text)).toEqual({ text: expected, bar: view.split.parts[0].use.bar });
    }
    // The percent figure is not the hub's to draw: changed or gone, the use is the same.
    for (const pct of ['99%', null]) {
      const v = JSON.parse(JSON.stringify(view));
      v.split.parts[1].use.pct = pct;
      expect(bandSplitOf(v).archetype.use).toEqual({ text: 'All in use', bar: 1 });
    }
    // A $0 desk the server gives no words for still has its (empty) fill.
    const zero = JSON.parse(JSON.stringify(view));
    zero.split.parts[0].use = { amount: null, of: null, pct: null, bar: 0, text: null };
    expect(bandSplitOf(zero).agent.use).toEqual({ text: null, bar: 0 });
    // Every scene the hub draws: the model's words are the view's, exactly.
    for (const scene of ['sample', 'full', 'settledToday', 'history', 'desksAdmit', 'newBook']) {
      const v = viewOf(scene);
      const split = bandSplitOf(v);
      for (const key of ['agent', 'archetype']) expect(split[key].use.text, `${scene} ${key}`).toBe(v.split.parts.find((p) => p.key === key).use.text);
    }
  });
});

describe('the labels, the shapes and the sizes', () => {
  it('the region\'s and the agent figure\'s names', () => {
    expect(bandRegionLabel({ read: { book: viewOf('sample') } }, ready('Atlas'))).toBe('Atlas and Trend Follower');
    // The archetype's fallback mid-sentence is lower-cased (review S2G-10), as the server's desk names are (B5 R-7).
    expect(bandRegionLabel(null, null)).toBe('Your agent and your archetype');
    expect(bandRegionLabel({ read: { book: { archetype: { codeId: 'x', name: null } } } }, ready('Atlas'))).toBe('Atlas and your archetype');
    expect(bandAgentFigureLabel(ready('Atlas'), 'still')).toBe('Atlas — still');
    expect(bandAgentFigureLabel(null, 'ambient')).toBe('Your agent — ambient');
    // Amendment J PH-107: the view's agent.name first, in the region's name and the figure's.
    const nova = { ...viewOf('sample'), agent: { name: 'Nova' } };
    expect(bandRegionLabel({ read: { book: nova } }, ready('Atlas'))).toBe('Nova and Trend Follower');
    expect(bandRegionLabel({ read: { book: nova } }, null)).toBe('Nova and Trend Follower');
    expect(bandAgentFigureLabel(ready('Atlas'), 'still', nova)).toBe('Nova — still');
    expect(bandAgentFigureLabel(null, 'still', nova)).toBe('Nova — still');
    expect(bandAgentFigureLabel(ready('Atlas'), 'still', { agent: { name: null } })).toBe('Atlas — still');
  });

  // The round before the flip (review, test lens T2): the halves are buttons, and the figures' names hidden, only with BOTH handlers.
  it('the halves open only with both handlers: anything less leaves them plain and the figures named', () => {
    const fn = () => {};
    expect(bandOpensOf({ agent: fn, archetype: fn })).toBe(true);
    for (const open of [null, undefined, {}, { agent: fn }, { archetype: fn }, { agent: fn, archetype: 'x' }, { agent: true, archetype: fn }, 'open', fn]) {
      expect(bandOpensOf(open), JSON.stringify(open)).toBe(false);
    }
  });

  it('the shape: the desktop composition, the phone under 360 px, and everything else the phone\'s 390', () => {
    expect(bandShapeOf(HUB_COMPOSITIONS.DESKTOP, 1216)).toBe(BAND_SHAPES.DESK);
    expect(bandShapeOf(HUB_COMPOSITIONS.TABLET, 900)).toBe(BAND_SHAPES.P390);
    expect(bandShapeOf(HUB_COMPOSITIONS.STACKED, 600)).toBe(BAND_SHAPES.P390);
    expect([bandPhoneShape(320), bandPhoneShape(359), bandPhoneShape(360), bandPhoneShape(390), bandPhoneShape(null)]).toEqual(['p320', 'p320', 'p390', 'p390', 'p390']);
    // Amendment H PH-86 (the founder's live check, 2 Dec): 76 px under 360, 116 px in the 390 shape, 172 px on the desktop.
    expect(bandSizesOf('p320').figure).toBe(76);
    expect(bandSizesOf('p390').figure).toBe(116);
    expect(bandSizesOf('desk').figure).toBe(172);
    // ST-4 (the review's B2): on the desktop the figures are the largest, in 4 px steps, that leave each name column 140 px — PH-86's 172
    // from a 1190 px hub, never under today's 144. Only the desktop takes the width; no width known reads as the full size.
    expect([BAND_DESK_ROW_FIXED, BAND_DESK_NAME_COLUMN, BAND_DESK_FIGURE_MIN, BAND_DESK_FIGURE_MAX]).toEqual([566, 140, 144, 172]);
    expect([1080, 1100, 1139, 1140, 1146, 1150, 1160, 1170, 1180, 1189, 1190, 1216, 1600, null, 0, NaN].map((w) => bandSizesOf('desk', w).figure))
      .toEqual([144, 144, 144, 144, 148, 152, 156, 160, 164, 168, 172, 172, 172, 172, 172, 172]);
    // Wherever the figure is over today's 144, each name column keeps at least 140 px: (hub - the row's fixed parts) / 2 - figure.
    for (let w = 1080; w <= 1300; w += 1) {
      const f = bandDeskFigure(w);
      if (f > 144) expect((w - 566) / 2 - f, String(w)).toBeGreaterThanOrEqual(140);
      expect(f % 4, String(w)).toBe(0);
    }
    expect([bandSizesOf('p390', 1000).figure, bandSizesOf('p320', 1000).figure]).toEqual([116, 76]);
    expect([bandSizesOf('p390').name, bandSizesOf('p320').name]).toEqual([16, 13.5]);
    // The design's numbers for each shape, whole (review S2T: only the figures' were pinned).
    // Amendment G PH-75: off the desktop the name block sits above its figure, so it has no top padding to meet the figure's top, and a
    // gap of its own under it (textGap); the desktop's block keeps its top padding beside the figure, with no gap under it.
    expect(bandSizesOf('desk')).toEqual({ figure: 172, gap: 16, halves: 28, name: 22, line1: 28, line2: 20, role: 14, textTop: 12, textGap: 0, status: 13.5, statusMin: 37 });
    expect(bandSizesOf('desk', 1100)).toEqual({ figure: 144, gap: 16, halves: 28, name: 22, line1: 28, line2: 20, role: 14, textTop: 12, textGap: 0, status: 13.5, statusMin: 37 });
    expect(bandSizesOf('p320')).toEqual({ figure: 76, gap: 6, halves: 6, name: 13.5, line1: 17, line2: 15, role: 10.5, textTop: 0, textGap: 4, status: 11, statusMin: 31 });
    expect(bandSizesOf('p390')).toEqual({ figure: 116, gap: 8, halves: 10, name: 16, line1: 20, line2: 17, role: 12, textTop: 0, textGap: 6, status: 11.5, statusMin: 31 });
  });

  it('the archetype figure\'s rate (PH-15, Amendment H PH-89): on the phone, the phone mode handed in (a still unless it is one of the three); live elsewhere', () => {
    expect(BAND_PHONE_MODES).toEqual(['still', 'half', 'live']);
    expect([bandArchetypeRate(true), bandArchetypeRate(false)]).toEqual(['still', 'live']);
    expect(['still', 'half', 'live'].map((m) => bandArchetypeRate(true, m))).toEqual(['still', 'half', 'live']);
    expect(['still', 'half', 'live'].map((m) => bandArchetypeRate(false, m))).toEqual(['live', 'live', 'live']);
    for (const bad of ['Live', 'off', '', null, true, 'stills']) expect(bandArchetypeRate(true, bad), String(bad)).toBe('still');
  });

  // Amendment H PH-90 (the cleanup's Q-1): on the desktop a name longer than 18 code points takes 18 px; every other name, and every name
  // off the desktop, the shape's own size. Of the catalogue, "Fundamental Investor" (20) alone is long; "Capital Preserver" is 17.
  it('a long name\'s size, by its length alone (PH-90)', () => {
    expect(['Trend Follower', 'Speculator', 'Contrarian', 'Fundamental Investor', 'Capital Preserver', 'Diversifier'].map((n) => bandNameSizeOf('desk', n))).toEqual([22, 22, 22, 18, 22, 22]);
    expect([bandNameSizeOf('desk', 'x'.repeat(18)), bandNameSizeOf('desk', 'x'.repeat(19)), bandNameSizeOf('desk', 'Mary-Kate Washington')]).toEqual([22, 18, 18]);
    // Code points, not UTF-16 units: 18 emoji are 36 units and still 18 long.
    expect(bandNameSizeOf('desk', cp(0x1f600).repeat(18))).toBe(22);
    expect([bandNameSizeOf('p390', 'Fundamental Investor'), bandNameSizeOf('p320', 'Fundamental Investor'), bandNameSizeOf('desk', null)]).toEqual([16, 13.5, 22]);
  });

  // Amendment H PH-86: the agent's form is drawn larger than its box, by how much less of it bare Shadow lights than the book's archetype's
  // armoured form lights of its own (measured in headless Edge: the build report §3), and clipped to the box.
  it('the agent\'s drawn size: its box times the book\'s archetype\'s fill, rounded; an unknown archetype takes the middle (PH-86)', () => {
    expect(BAND_AGENT_FILL).toEqual({ momentum_chaser: 1.75, contrarian: 1.65, degen: 1.45, guardian: 1.65, diversifier: 1.6, analyst: 1.6 });
    expect(BAND_AGENT_FILL_DEFAULT).toBe(1.6);
    expect(Object.isFrozen(BAND_AGENT_FILL)).toBe(true);
    expect(bandAgentDrawSize('p390', null, 'momentum_chaser')).toBe(203);
    expect(bandAgentDrawSize('p320', null, 'degen')).toBe(110);
    expect(bandAgentDrawSize('desk', 1216, 'analyst')).toBe(275);
    expect(bandAgentDrawSize('desk', 1100, 'analyst')).toBe(230);
    for (const unknown of [null, undefined, 'retired_archetype', 'toString', '']) expect(bandAgentDrawSize('p390', null, unknown), String(unknown)).toBe(186);
    // Never smaller than the box.
    for (const fill of Object.values(BAND_AGENT_FILL)) expect(fill).toBeGreaterThan(1);
  });

  // Amendment H PH-87: the plain beat while the market is open; the fainter one at every other time.
  it('the beat, from the render\'s market read (PH-87)', () => {
    expect(BAND_BEATS).toEqual({ OPEN: 'open', QUIET: 'quiet' });
    expect(bandBeatOf({ state: 'OPEN', isOpen: true })).toBe('open');
    for (const read of [{ state: 'CLOSED' }, { state: 'AFTER_HOURS' }, { state: 'PRE_MARKET' }, { state: 'HOLIDAY' }, { state: 'open' }, { isOpen: true }, null, undefined, 'OPEN']) {
      expect(bandBeatOf(read), JSON.stringify(read)).toBe('quiet');
    }
  });

  // Amendment G PH-75: a name is drawn whole on its first line at every shape (it wraps only between words), and the role on the second;
  // the old split of a two-word name over both lines, with the role off screen, is gone. What stays whole on one line: a hyphenated word
  // with the word after it ("short-term slot"), so the role never splits at its hyphen.
  it('the parts a name or role keeps whole: a hyphenated word with the word after it; everything else as it is', () => {
    expect('bandNameLines' in BAND_MODEL).toBe(false);
    expect(bandKeepWhole('runs your short-term slot')).toEqual([{ text: 'runs your ', keep: false }, { text: 'short-term slot', keep: true }]);
    expect(bandKeepWhole('your research partner')).toEqual([{ text: 'your research partner', keep: false }]);
    expect(bandKeepWhole('Trend Follower')).toEqual([{ text: 'Trend Follower', keep: false }]);
    expect(bandKeepWhole('Jean-Luc')).toEqual([{ text: 'Jean-Luc', keep: true }]);
    expect(bandKeepWhole('a short-term and long-term view')).toEqual([{ text: 'a ', keep: false }, { text: 'short-term and', keep: true }, { text: ' ', keep: false }, { text: 'long-term view', keep: true }]);
    expect(bandKeepWhole('')).toEqual([]);
    // Every part joined is the text, character for character.
    for (const t of ['runs your short-term slot', 'a short-term and long-term view', '  two  spaces-here  ']) expect(bandKeepWhole(t).map((p) => p.text).join('')).toBe(t);
  });

  // Amendment J PH-108: a server line that holds a slot word is drawn in its parts between its " · " separators, each kept whole
  // (BookBand.jsx KeptParts). The parts joined by the separator are the line, character for character: no text changes.
  it('PH-108: a line\'s parts between its " · " separators; joined again they are the line exactly', () => {
    expect(LINE_PART_SEP).toBe(' · ');
    expect(linePartsOf('Short-term · 10 sessions')).toEqual(['Short-term', '10 sessions']);
    expect(linePartsOf('Finished · Medium-term · 20 sessions')).toEqual(['Finished', 'Medium-term', '20 sessions']);
    expect(linePartsOf('Long-term')).toEqual(['Long-term']);
    expect(linePartsOf('Long-term · XOM · CVX')).toEqual(['Long-term', 'XOM', 'CVX']);
    // A middle dot with no spaces is not a separator.
    expect(linePartsOf('A·B · C')).toEqual(['A·B', 'C']);
    expect(linePartsOf('')).toEqual([]);
    for (const v of [null, undefined, 42, {}]) expect(linePartsOf(v)).toEqual([]);
    for (const t of ['Short-term · 10 sessions', ' · lead', 'trail · ', 'a ·  · b', 'Constantinopolitanus’s desk · Short-term']) expect(linePartsOf(t).join(LINE_PART_SEP)).toBe(t);
  });
});

// The portfolio hub's slice 4 (the design's Band6): the cells each half's button lies over. Its chevron rule is gone: since Amendment H
// PH-91 both halves draw the chevron, for every name, at every width (CommandCenterHub.bandPulse.jsdom.test.jsx).
describe('slice 4: the halves\' cells', () => {
  it('the chevron needs no rule any more (PH-91): the model has none', () => {
    expect('bandChevronOf' in BAND_MODEL).toBe(false);
  });

  // Amendment G PH-75: off the desktop each half is a column of three rows (its name, its figure, its status) over the bar's row.
  it('each half\'s button covers its half\'s cells and never the split bar\'s', () => {
    expect(bandHalfAreasOf('p390', true)).toEqual({ agent: '1 / 1 / 4 / 2', archetype: '1 / 2 / 4 / 3' });
    expect(bandHalfAreasOf('p320', true)).toEqual({ agent: '1 / 1 / 4 / 2', archetype: '1 / 2 / 4 / 3' });
    expect(bandHalfAreasOf('desk', false)).toEqual({ agent: '1 / 1 / 2 / 3', archetype: '1 / 4 / 2 / 6' });
    expect(bandHalfAreasOf('p390', false)).toEqual({ agent: '1 / 1 / 4 / 2', archetype: '1 / 2 / 4 / 3' });
  });
});
