// src/components/Flagship/parts/ListParts.jsx
//
// What the draft's board and the list of free agents share: the two columns
// with a dot where an agent likes a stock, and what its plan pays and costs.

import React from 'react';
import { C, digits, soft, tint, type } from '../gameStyle';
import { Figure } from './Figure';

const column = (large) => ({ flex: 'none', width: large ? 42 : 28, display: 'flex', justifyContent: 'center' });
const Dot = ({ lit, color, large }) => <span style={column(large)}><span style={{ width: large ? 13 : 11, height: large ? 13 : 11, borderRadius: '50%', background: lit ? color : tint('white', 13), boxShadow: lit ? `0 0 8px ${soft(color, 70)}` : 'none' }} /></span>;

/** Who likes a stock: a teal dot for Shadow, a gold one for the coach. */
export const Likes = ({ shadow, coach, large = false }) => <><Dot lit={shadow} color={C.shadow} large={large} /><Dot lit={coach} color={C.coach} large={large} /></>;

/** The two agents over their columns. */
export const LikesHead = ({ coach, large = false }) => <><span style={column(large)}><Figure size={large ? 40 : 34} label="Shadow" /></span><span style={column(large)}><Figure coach={coach} size={large ? 36 : 30} label="Your coach" /></span></>;

/** What a plan costs and pays, or the way to ask for one. */
export const PlanEnds = ({ plan, large = false }) => (plan
  ? <span style={{ flex: 'none', ...digits(large ? 13.75 : 12.5, 17, 700, -0.04), whiteSpace: 'nowrap', color: C.out }}>{plan.lose}<span style={{ marginLeft: 7, color: C.bank }}>{plan.win}</span></span>
  : <span style={{ flex: 'none', ...type(large ? 14 : 13, 17, 700), color: C.you, whiteSpace: 'nowrap' }}>+ Plan</span>);
