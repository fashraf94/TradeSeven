// @vitest-environment jsdom
// src/screens/HomeScreen.signUpName.jsdom.test.jsx
//
// The sign-up form refuses a username that is an e-mail address, or the part of the typed e-mail before the @, and says
// why in the founder's words. The REAL form: typed into and submitted. `register` stands in for the sign-up itself.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.mock('../components/DesktopBackground', () => ({ default: () => null }));

import HomeScreen from './HomeScreen';

const SENTENCE = "Other players see this name, so it can't be your e-mail address or the part before the @.";
let root;
let box;
let register;
let setScreen;

const field = (placeholder) => box.querySelector(`input[placeholder="${placeholder}"]`);
const type = (placeholder, value) => act(async () => {
  const input = field(placeholder);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const submit = () => act(async () => { box.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
const fill = async (username, email = 'ada.half@example.com') => {
  await type('Username', username);
  await type('Email address', email);
  const passwords = [...box.querySelectorAll('input[type="password"]')].map((i) => i.placeholder);
  expect(passwords).toHaveLength(2);
  for (const placeholder of passwords) await type(placeholder, 'secret1');
};

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  register = vi.fn(async () => ({}));
  setScreen = vi.fn();
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
  await act(async () => { root.render(<HomeScreen containerStyle={{}} isDesktop={false} login={vi.fn()} register={register} loginWithGoogle={vi.fn()} forgotPassword={vi.fn()} setScreen={setScreen} />); });
  const toSignUp = [...box.querySelectorAll('button')].find((b) => b.type !== 'submit' && /sign up|create|register/i.test(b.textContent));
  await act(async () => { toSignUp.click(); });
});
afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  vi.useRealTimers();
});

describe('the username on the sign-up form', () => {
  it.each([
    ['the part before the @', 'ada.half'], ['the same in other letters', 'Ada.HALF'], ['with spaces at the ends', ' ada.half  '],
    ['the whole address', 'ada.half@example.com'], ['another address', 'bo@else.org'],
  ])('%s is refused with the sentence, and nothing is sent', async (_what, username) => {
    await fill(username);
    expect(box.textContent).not.toContain(SENTENCE);
    await submit();
    expect(box.textContent).toContain(SENTENCE);
    expect(register).not.toHaveBeenCalled();
    expect(setScreen).not.toHaveBeenCalled();
  });

  it('a refused player can fix the name at once, and the sentence goes away', async () => {
    await fill('ada.half');
    await submit();
    await type('Username', 'Ada L');
    await submit();
    expect(register.mock.calls).toEqual([['ada.half@example.com', 'secret1', 'Ada L']]);
    expect(box.textContent).not.toContain(SENTENCE);
    expect(setScreen).toHaveBeenCalledWith('dashboard');
  });

  it('spaces around the typed e-mail do not hide the half', async () => {
    await fill('ada.half', ' ada.half@example.com ');
    await submit();
    expect(box.textContent).toContain(SENTENCE);
    expect(register).not.toHaveBeenCalled();
  });
});
