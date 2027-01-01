// src/components/Flagship/Spoken.jsx
//
// What a screen reader says by itself (model/spokenModel.js). Seen by nobody.

import React, { useState } from 'react';
import { HIDDEN } from './gameStyle';
import { spokenModel } from './model/spokenModel';

export default function Spoken({ facts, ui, tapped = null }) {
  const now = spokenModel(facts, ui, tapped), [last, setLast] = useState({ key: null, moment: null, text: '' });
  if (last.key !== now.key) setLast({ key: now.key, moment: now.moment ? now.key : last.moment, text: now.moment && now.key === last.moment ? '' : now.say() });
  return <span role="status" style={HIDDEN}>{last.text}</span>;
}
