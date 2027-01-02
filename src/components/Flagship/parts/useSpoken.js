// src/components/Flagship/parts/useSpoken.js
//
// What a screen reader says by itself (model/spokenModel.js), kept once for the
// whole game: a phone shows the words in another place while a page lies over
// everything, and nothing may be said again because of that.

import { useState } from 'react';
import { spokenModel } from '../model/spokenModel';

/** @returns {string} the words, until something else is new */
export function useSpoken(facts, ui, docked) {
  const [last, setLast] = useState(null), next = spokenModel(facts, ui, docked, last);
  if (next) setLast(next);
  return (next || last).text;
}
