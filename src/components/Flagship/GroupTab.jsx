// src/components/Flagship/GroupTab.jsx
//
// THE GROUP: four teams over three weeks, the top two go on to the cup. Two
// parts: the table with this week's matches and the player's road, and the cup
// as it would start today. A roomy screen shows them side by side.

import React from 'react';
import { Trophy } from 'lucide-react';
import { C, MONO, ONE_LINE, digits, fits, tint, type, wash } from './gameStyle';
import { Choices } from './parts/Buttons';
import { Figure } from './parts/Figure';
import { cupModel, groupModel } from './model/groupModel';

const PARTS = [{ id: 'group', label: 'Group' }, { id: 'cup', label: 'Cup' }];
/** How everything is set on a phone, and where there is more room. Text is size and line; the rest is px. */
const SIZE = {
  phone: {
    title: { text: [21, 25], margin: '11px 4px 5px' }, h2: [16, 21], aside: [13, 17], line: [13.5, 18],
    table: { height: 46, figure: 38, head: [fits(12), 16], name: [fits(15), 19], who: [fits(12), 15], number: 14 },
    match: { height: 36, columns: '46px 6px 46px', gap: 4, text: [fits(14.5), 18], points: 15, above: 12 },
    road: { above: '10px 4px 9px', dot: 18, line: 8, below: 7, title: [13.5, 17], text: [fits(12), 16] },
    cup: { above: 16, least: 160, card: 70, gap: 26, between: 32, side: 34, team: [fits(13), 17], place: [fits(11.5), 15], semi: 50, next: [12.5, 17], final: 88, mark: 32, last: [13, 16] },
  },
  wide: {
    title: { text: [28, 33], margin: '4px 4px 6px' }, h2: [18, 23], aside: [14.5, 19], line: [14.5, 20],
    table: { height: 'clamp(52px, 6.4vh, 66px)', figure: 46, head: [13, 17], name: [17, 21], who: [13.5, 17], number: 16 },
    match: { height: 46, columns: '54px 8px 54px', gap: 5, text: [16, 20], points: 17, above: 20 },
    road: { above: '0 4px 14px', dot: 21, line: 9, below: 8, title: [16, 20], text: [14, 19] },
    cup: { above: 22, least: 184, card: 78, gap: 30, between: 36, side: 38, team: [14.5, 19], place: [13, 17], semi: 56, next: [14, 18], final: 98, mark: 36, last: [14.5, 18] },
  },
};
const aside = (size) => ({ ...type(...size.aside, 600), color: C.ink2, whiteSpace: 'nowrap' });
const heading = (size) => ({ margin: 0, ...type(...size.h2, 700, -0.01) });

const Title = ({ name, beside, size }) => <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, margin: size.title.margin }}><h1 style={{ margin: 0, ...type(...size.title.text, 800, -0.03) }}>{name}</h1><span style={aside(size)}>{beside}</span></div>;

/** The table, best first, with a dashed line under the places that go through. */
function Table({ rows, cutAfter, size: { height, figure, head: small, name, who, number: digit } }) {
  const edge = (k, me) => (k === cutAfter ? `1.5px dashed ${tint('gold', 55)}` : `1.5px solid ${k === 0 || me || rows[k - 1].side === 'you' ? 'transparent' : tint('white', 8)}`);
  const head = (text, width, align, padding) => <th scope="col" style={{ width, padding, textAlign: align, fontWeight: 600 }}>{text}</th>;
  return (
    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed' }}>
      <thead><tr style={{ ...type(...small), color: C.ink3, whiteSpace: 'nowrap' }}>{head('Team', '66%', 'left', '0 0 5px 4px')}{head('Record', '14%', 'right', '0 0 5px')}{head('Points', '20%', 'right', '0 12px 5px 0')}</tr></thead>
      <tbody>
        {rows.map((row, k) => {
          const me = row.side === 'you', cell = { height, borderTop: edge(k, me), background: me ? tint('teal', 12) : 'transparent' }, number = { ...cell, padding: 0, textAlign: 'right', fontFamily: MONO, fontSize: digit, fontWeight: 700, whiteSpace: 'nowrap' };
          return (
            <tr key={row.seat}>
              <th scope="row" style={{ ...cell, padding: '0 0 0 4px', textAlign: 'left', borderRadius: me ? '14px 0 0 14px' : 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {row.coach ? <Figure coach={row.coach} owner={row.side} size={figure} style={{ margin: '-4px 0' }} /> : <span style={{ flex: 'none', width: figure }} />}
                  <span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(...name, 700), color: me ? C.teal : C.ink, ...ONE_LINE }}>{row.name}</span><span style={{ display: 'block', ...type(...who, 500, -0.01), color: C.ink3, ...ONE_LINE }}>{row.who}</span></span>
                </span>
              </th>
              <td style={number}>{row.record}</td><td style={{ ...number, paddingRight: 12, borderRadius: me ? '0 14px 14px 0' : 0 }}>{row.points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const Match = ({ m, last, size: { height, columns, gap, text, points } }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `minmax(0, 1fr) ${columns} minmax(0, 1fr)`, columnGap: gap, alignItems: 'center', height, padding: '0 4px', borderBottom: last ? 0 : `1px solid ${tint('white', 8)}`, ...type(...text, 700) }}>
    <span style={{ color: m.mine ? C.teal : C.ink, ...ONE_LINE }}>{m.left}</span><span style={{ ...digits(points, text[1]), textAlign: 'right', color: m.behind ? C.ink3 : C.ink }}>{m.own}</span>
    <span style={{ textAlign: 'center', color: C.ink3 }}>{'\u2013'}</span><span style={{ ...digits(points, text[1]), color: m.ahead ? C.ink3 : C.ink }}>{m.theirs}</span><span style={{ textAlign: 'right', ...ONE_LINE }}>{m.right}</span>
  </div>
);

/** A few words that may take a second row, and break only between them: a score stays whole. */
const Words = ({ children }) => children.split(' ').map((word, k) => <React.Fragment key={word}>{k > 0 && ' '}<span style={{ whiteSpace: 'nowrap' }}>{word}</span></React.Fragment>);

const STEP = { won: C.teal, lost: C.rival, tied: C.ink2, live: C.gold, next: C.ink2, cup: C.gold };
/** The player's way: the weeks of the group, then the cup. A full dot is a week that has begun. */
function Road({ road, size: { dot, line, below, title: words, text: small } }) {
  const share = 100 / road.length;
  return (
    <ol style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${road.length}, minmax(0, 1fr))`, margin: 0, padding: '0 4px', listStyle: 'none' }}>
      <li aria-hidden="true" style={{ position: 'absolute', left: 12, right: `calc(${share}% - 12px)`, top: line, height: 3, background: tint('white', 13) }} />
      {road.map(({ week, title, state, text, foe }) => {
        const ahead = state === 'next' || state === 'cup', ink = STEP[state];
        return (
          <li key={week} style={{ position: 'relative', minWidth: 0 }}>
            <span aria-hidden="true" style={{ display: 'block', width: dot, height: dot, borderRadius: '50%', border: ahead ? `2.5px solid ${ink}` : 0, background: ahead ? C.ground : ink }} />
            <span style={{ display: 'block', marginTop: below, ...type(...words, 700), color: state === 'cup' ? C.gold : C.ink }}>{title}</span>
            <span style={{ display: 'block', ...type(...small), color: ahead ? C.ink2 : ink }}><Words>{text}</Words></span><span style={{ display: 'block', ...type(...small), color: C.ink3, ...ONE_LINE }}>{foe}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Standings({ group: { name, rule, rows, cutAfter, matches, when }, size }) {
  return (
    <>
      <Title name={name} beside={rule} size={size} />
      <Table rows={rows} cutAfter={cutAfter} size={size.table} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: `${size.match.above}px 4px 0` }}><h2 style={heading(size)}>This week</h2><span style={{ ...aside(size), color: C.gold }}>{when}</span></div>
      {matches.map((m, k) => <Match key={m.id} m={m} last={k === matches.length - 1} size={size.match} />)}
    </>
  );
}
const Way = ({ group: { road, cup }, size }) => <><h2 style={{ ...heading(size), margin: size.road.above }}>Your road to the {cup}</h2><Road road={road} size={size.road} /></>;

const LINE = `2px solid ${tint('white', 20)}`;
/** From two matches to the one their winners play. */
const Join = ({ from, height }) => (
  <span aria-hidden="true" style={{ position: 'relative', display: 'block', height }}>
    <span style={{ position: 'absolute', left: 0, width: '50%', top: from, bottom: from, border: LINE, borderLeft: 0 }} /><span style={{ position: 'absolute', left: '50%', right: 0, top: '50%', marginTop: -1, borderTop: LINE }} />
  </span>
);
const Side = ({ side: { team, where, you }, first, size }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, height: size.side, padding: '0 8px', borderTop: first ? 0 : `1px solid ${tint('white', 10)}`, background: you ? tint('teal', 14) : 'transparent' }}>
    <span style={{ minWidth: 0, ...type(...size.team, 700), color: you ? C.teal : C.ink, ...ONE_LINE }}>{team}</span><span style={{ flex: 'none', ...type(...size.place), color: C.ink3 }}>{where}</span>
  </div>
);
const pairOf = ({ card, gap }) => 2 * card + gap;
const Pair = ({ matches, size }) => (
  <li style={{ display: 'grid', gridTemplateColumns: `minmax(${size.least}px, 176fr) minmax(0, 24fr) minmax(0, 62fr)`, alignItems: 'center', height: pairOf(size) }}>
    <div style={{ display: 'grid', gap: size.gap }}>{matches.map(({ match, sides }) => <div key={match} style={{ height: size.card, borderRadius: 14, border: `1.5px solid ${tint('white', 14)}`, background: C.card, overflow: 'hidden' }}>{sides.map((side, k) => <Side key={side.team} side={side} first={k === 0} size={size} />)}</div>)}</div>
    <Join from={size.card / 2} height={pairOf(size)} />
    <div style={{ height: size.semi, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, border: `1.5px solid ${tint('white', 14)}`, background: C.card, ...type(...size.next, 600), color: C.ink2 }}>Semi</div>
  </li>
);

function Cup({ facts, size }) {
  const { name, starts, line, matches } = cupModel(facts), { cup } = size, whole = 2 * pairOf(cup) + cup.between;
  return (
    <>
      <Title name={name} beside={starts} size={size} />
      <div style={{ margin: '0 4px', ...type(...size.line), color: C.ink2 }}>{line}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 262fr) minmax(0, 28fr) minmax(0, 68fr)', alignItems: 'center', height: whole, marginTop: cup.above }}>
        <ol aria-label="First round" style={{ display: 'grid', gap: cup.between, margin: 0, padding: 0, listStyle: 'none' }}><Pair matches={matches.slice(0, 2)} size={cup} /><Pair matches={matches.slice(2)} size={cup} /></ol>
        <Join from={pairOf(cup) / 2} height={whole} />
        <div style={{ height: cup.final, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 18, border: `1.5px solid ${tint('gold', 60)}`, background: `linear-gradient(180deg, ${wash('gold', 18)}, ${C.card})`, color: C.gold }}><Trophy aria-hidden="true" size={cup.mark} strokeWidth={1.8} fill="currentColor" fillOpacity={0.22} /><span style={type(...cup.last, 700)}>Final</span></div>
      </div>
    </>
  );
}

/** @param {'phone'|'docked'|'roomy'} [screen] a roomy one shows the group and the cup together, so there is nothing to switch */
export default function GroupTab({ facts, ui, screen = 'phone', onPart }) {
  const wide = screen !== 'phone', size = SIZE[wide ? 'wide' : 'phone'], group = groupModel(facts);
  if (screen === 'roomy') {
    return (
      <div style={{ flex: 1, display: 'grid', alignContent: 'center', gridTemplateColumns: 'minmax(0, 1fr) clamp(340px, 42%, 410px)', gap: '28px 38px', padding: '10px 28px 16px' }}>
        <div style={{ minWidth: 0 }}><Standings group={group} size={size} /></div><div style={{ minWidth: 0 }}><Cup facts={facts} size={size} /></div>
        <div style={{ gridColumn: '1 / -1' }}><Way group={group} size={size} /></div>
      </div>
    );
  }
  const part = ui.groupPart === 'cup' ? <Cup facts={facts} size={size} /> : <><Standings group={group} size={size} />{wide && <div style={{ height: 24 }} />}<Way group={group} size={size} /></>;
  return (
    <div style={wide ? { width: '100%', maxWidth: 640, margin: '0 auto', padding: '14px 28px 22px' } : { padding: '10px 16px 0' }}>
      <Choices label="Your group" options={PARTS} value={ui.groupPart} onPick={onPart} height={40} size={14} radius={15} style={wide ? { marginBottom: 10 } : undefined} />
      {part}
    </div>
  );
}
