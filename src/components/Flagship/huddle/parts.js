// src/components/Flagship/huddle/parts.js
//
// The Huddle's three parts, on a phone and on a wide screen: what the team is
// about now, the plans with the orders, and the record.

import NowPart from './NowPart';
import PlansPart from './PlansPart';
import RecordPart from './RecordPart';

export const PARTS = Object.freeze([{ id: 'now', label: 'Now' }, { id: 'plans', label: 'Plans' }, { id: 'record', label: 'Record' }]);
export const BODY = Object.freeze({ now: NowPart, plans: PlansPart, record: RecordPart });
