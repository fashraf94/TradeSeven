// @vitest-environment jsdom
// src/components/Search/InstitutionalCards.capitolHill.test.jsx
//
// Pilot audit, item K: the "Capitol Hill" card is a teaser for something the app does not have yet. Behind a blur it
// carried made-up trades under the names of real politicians and real companies. The blur did not hide them: the text
// was in the page. What is behind the card now is plain blocks, with nothing to read.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CapitolHillTeaser } from './InstitutionalCards';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let box;
let root;
beforeEach(() => {
  box = document.createElement('div');
  root = createRoot(box);
  act(() => root.render(<CapitolHillTeaser />));
});
afterEach(() => act(() => root.unmount()));

const filler = () => [...box.querySelectorAll('div')].filter((d) => d.style.filter.includes('blur'));

describe('the Capitol Hill card', () => {
  it('K1 has one blurred filler, and it holds no text at all', () => {
    expect(filler()).toHaveLength(1);
    expect(filler()[0].textContent).toBe('');
  });

  it('K2 the filler is hidden from a screen reader and carries no words in an attribute either', () => {
    const el = filler()[0];
    expect(el.getAttribute('aria-hidden')).toBe('true');
    for (const node of [el, ...el.querySelectorAll('*')]) {
      expect(node.getAttributeNames().filter((n) => n !== 'style' && n !== 'aria-hidden')).toEqual([]);
    }
  });

  it('K3 the card says its own four lines and nothing else: no name, no trade, no amount anywhere in it', () => {
    expect(box.textContent).toBe('Capitol Hill Alpha' + 'Coming Soon' + 'Track committee-linked trades from U.S. Congress members' + 'Notify Me');
  });

  it('K4 there is still something behind the card', () => {
    const blocks = [...filler()[0].children];
    expect(blocks.length).toBeGreaterThan(10);
    for (const b of blocks) expect(parseFloat(b.style.width)).toBeGreaterThan(0);
  });
});
