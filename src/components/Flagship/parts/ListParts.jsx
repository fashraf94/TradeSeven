// src/components/Flagship/parts/ListParts.jsx
//
// What the draft's board and the list of free agents share: the two columns
// with a dot where an agent likes a stock, and what its plan pays and costs.

import React from 'react';
import { C, digits, soft, tint, type } from '../gameStyle';
import { Figure } from './Figure';

const COLUMN = { flex: 'none', width: 28, display: 'flex', justifyContent: 'center' };
const Dot = ({ lit, color }) => <span style={COLUMN}><span style={{ width: 11, height: 11, borderRadius: '50%', background: lit ? color : tint('white', 13), boxShadow: lit ? `0 0 8px ${soft(color, 70)}` : 'none' }} /></span>;

/** Who likes a stock: a teal dot for Shadow, a gold one for the coach. */
export const Likes = ({ shadow, coach }) => <><Dot lit={shadow} color={C.shadow} /><Dot lit={coach} color={C.coach} /></>;

/** The two agents over their columns. */
export const LikesHead = ({ coach }) => <><span style={COLUMN}><Figure size={34} label="Shadow" /></span><span style={COLUMN}><Figure coach={coach} size={30} label="Your coach" /></span></>;

/** What a plan costs and pays, or the way to ask for one. */
export const PlanEnds = ({ plan }) => (plan
  ? <span style={{ flex: 'none', ...digits(12.5, 17, 700, -0.04), whiteSpace: 'nowrap', color: C.out }}>{plan.lose}<span style={{ marginLeft: 7, color: C.bank }}>{plan.win}</span></span>
  : <span style={{ flex: 'none', ...type(13, 17, 700), color: C.you, whiteSpace: 'nowrap' }}>+ Plan</span>);
