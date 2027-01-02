// src/components/Flagship/parts/NoticeLine.jsx
//
// One line on top of every page, for what has to stay in view all the time
// (./frame.js).

import React, { useContext } from 'react';
import { C, tint, type } from '../gameStyle';
import { Notice } from './frame';

export default function NoticeLine() {
  const text = useContext(Notice);
  return text && <div role="note" style={{ flex: 'none', height: 22, background: tint('white', 8), color: C.ink2, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}><span style={type(12, 22)}>{text}</span></div>;
}
