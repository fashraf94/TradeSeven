// src/components/Flagship/Spoken.jsx
//
// What a screen reader says by itself (parts/useSpoken.js). Seen by nobody.

import React from 'react';
import { HIDDEN } from './gameStyle';

export default function Spoken({ text }) {
  return <span role="status" style={HIDDEN}>{text}</span>;
}
