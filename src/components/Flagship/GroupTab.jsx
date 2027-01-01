// src/components/Flagship/GroupTab.jsx
//
// THE GROUP: four teams over three weeks, the top two go on to the cup. Two
// parts: the table with this week's matches and the player's road, and the cup
// as it would start today.

import React from 'react';
import { Trophy } from 'lucide-react';
import { C, MONO, ONE_LINE, digits, fits, tint, type, wash } from './gameStyle';
import { Choices } from './parts/Buttons';
import { Figure } from './parts/Figure';
import { cupModel, groupModel } from './model/groupModel';

const PARTS = [{ id: 'group', label: 'Group' }, { id: 'cup', label: 'Cup' }];
const H2 = { margin: 0, ...type(16, 21, 700, -0.01) };
const ASIDE = { ...type(13, 17, 600), color: C.ink2, whiteSpace: 'nowrap' };

const Title = ({ name, aside, size = 21 }) => <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, margin: '11px 4px 5px' }}><h1 style={{ margin: 0, ...type(size, size + 4, 800, -0.03) }}>{name}</h1><span style={ASIDE}>{aside}</span></div>;

/** The table, best first, with a dashed line under the places that go through. */
function Table({ rows, cutAfter }) {
  const edge = (k, me) => (k === cutAfter ? `1.5px dashed ${tint('gold', 55)}` : `1.5px solid ${k === 0 || me || rows[k - 1].side === 'you' ? 'transparent' : tint('white', 8)}`);
  const head = (text, width, align, padding) => <th scope="col" style={{ width, padding, textAlign: align, fontWeight: 600 }}>{text}</th>;
  return (
    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed' }}>
      <thead><tr style={{ ...type(12, 16), color: C.ink3 }}>{head('Team', '69%', 'left', '0 0 5px 4px')}{head('Record', '13%', 'right', '0 0 5px')}{head('Points', '18%', 'right', '0 12px 5px 0')}</tr></thead>
      <tbody>
        {rows.map((row, k) => {
          const me = row.side === 'you', cell = { height: 46, borderTop: edge(k, me), background: me ? tint('teal', 12) : 'transparent' }, number = { ...cell, padding: 0, textAlign: 'right', fontFamily: MONO, fontSize: 14, fontWeight: 700 };
          return (
            <tr key={row.seat}>
              <th scope="row" style={{ ...cell, padding: '0 0 0 4px', textAlign: 'left', borderRadius: me ? '14px 0 0 14px' : 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Figure coach={row.coach} owner={row.side} size={38} style={{ margin: '-4px 0' }} />
                  <span style={{ minWidth: 0 }}><span style={{ display: 'block', ...type(15, 19, 700), color: me ? C.teal : C.ink, ...ONE_LINE }}>{row.name}</span><span style={{ display: 'block', ...type(fits(12), 15, 500, -0.01), color: C.ink3, ...ONE_LINE }}>{row.who}</span></span>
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

const Match = ({ m, last }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 46px 14px 46px minmax(0, 1fr)', alignItems: 'center', height: 36, padding: '0 4px', borderBottom: last ? 0 : `1px solid ${tint('white', 8)}`, ...type(14.5, 18, 700) }}>
    <span style={{ color: m.mine ? C.teal : C.ink, ...ONE_LINE }}>{m.left}</span><span style={{ ...digits(15, 18), textAlign: 'right', color: m.behind ? C.ink3 : C.ink }}>{m.own}</span>
    <span style={{ textAlign: 'center', color: C.ink3 }}>{'\u2013'}</span><span style={{ ...digits(15, 18), color: m.ahead ? C.ink3 : C.ink }}>{m.theirs}</span><span style={{ textAlign: 'right', ...ONE_LINE }}>{m.right}</span>
  </div>
);

const STEP = { won: C.teal, lost: C.rival, tied: C.ink2, live: C.gold, next: C.ink2, cup: C.gold };
/** The player's way: the weeks of the group, then the cup. A full dot is a week that has begun. */
function Road({ road }) {
  const share = 100 / road.length;
  return (
    <ol style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${road.length}, minmax(0, 1fr))`, margin: 0, padding: '0 4px', listStyle: 'none' }}>
      <li aria-hidden="true" style={{ position: 'absolute', left: 12, right: `calc(${share}% - 12px)`, top: 8, height: 3, background: tint('white', 13) }} />
      {road.map(({ week, title, state, text, foe }) => {
        const ahead = state === 'next' || state === 'cup', ink = STEP[state];
        return (
          <li key={week} style={{ position: 'relative', minWidth: 0 }}>
            <span aria-hidden="true" style={{ display: 'block', width: 18, height: 18, borderRadius: '50%', border: ahead ? `2.5px solid ${ink}` : 0, background: ahead ? C.ground : ink }} />
            <span style={{ display: 'block', marginTop: 7, ...type(13.5, 17, 700), color: state === 'cup' ? C.gold : C.ink }}>{title}</span>
            <span style={{ display: 'block', ...type(fits(12), 16), color: ahead ? C.ink2 : ink, whiteSpace: 'nowrap' }}>{text}</span><span style={{ display: 'block', ...type(fits(12), 16), color: C.ink3, ...ONE_LINE }}>{foe}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Group({ facts }) {
  const { name, rule, rows, cutAfter, matches, when, road, cup } = groupModel(facts);
  return (
    <>
      <Title name={name} aside={rule} />
      <Table rows={rows} cutAfter={cutAfter} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '12px 4px 0' }}><h2 style={H2}>This week</h2><span style={{ ...ASIDE, color: C.gold }}>{when}</span></div>
      {matches.map((m, k) => <Match key={m.id} m={m} last={k === matches.length - 1} />)}
      <h2 style={{ ...H2, margin: '10px 4px 9px' }}>Your road to the {cup}</h2>
      <Road road={road} />
    </>
  );
}

const CARD = 70, GAP = 26, PAIR = 2 * CARD + GAP, BETWEEN = 32;
const LINE = `2px solid ${tint('white', 20)}`;
/** From two matches to the one their winners play. */
const Join = ({ from, height }) => (
  <span aria-hidden="true" style={{ position: 'relative', display: 'block', height }}>
    <span style={{ position: 'absolute', left: 0, width: '50%', top: from, bottom: from, border: LINE, borderLeft: 0 }} /><span style={{ position: 'absolute', left: '50%', right: 0, top: '50%', marginTop: -1, borderTop: LINE }} />
  </span>
);
const Side = ({ side: { team, where, you }, first }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, height: 34, padding: '0 9px', borderTop: first ? 0 : `1px solid ${tint('white', 10)}`, background: you ? tint('teal', 14) : 'transparent' }}>
    <span style={{ minWidth: 0, ...type(fits(13), 17, 700), color: you ? C.teal : C.ink, ...ONE_LINE }}>{team}</span><span style={{ flex: 'none', ...type(fits(11.5), 15), color: C.ink3 }}>{where}</span>
  </div>
);
const Pair = ({ matches }) => (
  <li style={{ display: 'grid', gridTemplateColumns: 'minmax(164px, 168fr) minmax(0, 28fr) minmax(0, 66fr)', alignItems: 'center', height: PAIR }}>
    <div style={{ display: 'grid', gap: GAP }}>{matches.map(({ match, sides }) => <div key={match} style={{ height: CARD, borderRadius: 14, border: `1.5px solid ${tint('white', 14)}`, background: C.card, overflow: 'hidden' }}>{sides.map((side, k) => <Side key={side.team} side={side} first={k === 0} />)}</div>)}</div>
    <Join from={CARD / 2} height={PAIR} />
    <div style={{ height: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, border: `1.5px solid ${tint('white', 14)}`, background: C.card, ...type(12.5, 17, 600), color: C.ink2 }}>Semi</div>
  </li>
);

function Cup({ facts }) {
  const { name, starts, line, matches } = cupModel(facts), whole = 2 * PAIR + BETWEEN;
  return (
    <>
      <Title name={name} aside={starts} size={22} />
      <div style={{ margin: '0 4px', ...type(13.5, 18), color: C.ink2 }}>{line}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 262fr) minmax(0, 28fr) minmax(0, 68fr)', alignItems: 'center', height: whole, marginTop: 16 }}>
        <ol aria-label="First round" style={{ display: 'grid', gap: BETWEEN, margin: 0, padding: 0, listStyle: 'none' }}><Pair matches={matches.slice(0, 2)} /><Pair matches={matches.slice(2)} /></ol>
        <Join from={PAIR / 2} height={whole} />
        <div style={{ height: 88, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 18, border: `1.5px solid ${tint('gold', 60)}`, background: `linear-gradient(180deg, ${wash('gold', 18)}, ${C.card})`, color: C.gold }}><Trophy aria-hidden="true" size={32} strokeWidth={1.8} fill="currentColor" fillOpacity={0.22} /><span style={type(13, 16, 700)}>Final</span></div>
      </div>
    </>
  );
}

export default function GroupTab({ facts, ui, onPart }) {
  return (
    <div style={{ padding: '10px 16px 0' }}>
      <Choices label="Your group" options={PARTS} value={ui.groupPart} onPick={onPart} height={40} size={14} radius={15} />
      {ui.groupPart === 'cup' ? <Cup facts={facts} /> : <Group facts={facts} />}
    </div>
  );
}
