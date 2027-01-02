// src/components/CommandCenter/hub/oneTap.js
//
// A DOUBLE TAP IS ONE TAP, for a button whose press takes its own screen away. The second half of the tap then comes down on whatever stands there now,
// which the player never chose. So a press by a finger or a mouse this soon after one on such a button, at the same spot and on something else, does
// nothing. A press from the keyboard is never held back.
//   - A GUARD REMEMBERS THE LAST PRESS ON ONE OF ITS OWN BUTTONS, and on no other: a press anywhere else is as it was. What holds it says how far the
//     second half is looked for, so it has to hold every place that can come under the finger.
//   - THE FOCUS MOVES AS A PRESS GOES DOWN, before its click, and over a button that is off a browser tells of the pointer alone. So a guard that is given
//     `pointerdown` and `mousedown` too leaves the focus where the first half put it. It judges a press as it goes down, and the click goes the same way.
//   - MONITORING'S GUARD is for two of its ways into Plans. "Start a new idea" brings the box to the middle of the window, and then "Find plans", an offer,
//     a name in the row of sections or a half of the band can lie under the finger. "Open Plans" can have "Follow" at its edge, when a plan to choose was
//     left open there. The hub's own section holds it, at both sites. Monitoring's other ways open the page of a plan that is followed or has ended,
//     where a press starts, follows and loses nothing: "Stop following" asks first.
//   - Connections has a guard of its own (sections/ConnectionsTab.jsx).
// No effect, timer, listener or observer.

/** Two presses this close, in milliseconds and in pixels of the glass, are one (as useHubPlans.js SAME_TAP_MS has it for a start). */
const SAME_TAP_MS = 500;
const SAME_SPOT_PX = 40;

/** Where on the glass a press was. Two fingers can zoom a page in, and then one spot has other numbers in the window each time the page has moved under it. */
function spotOf({ clientX, clientY }) {
  const { offsetLeft = 0, offsetTop = 0, scale = 1 } = window.visualViewport ?? {};
  return [(clientX - offsetLeft) * scale, (clientY - offsetTop) * scale];
}

/** A guard for the buttons that `own` finds: the handler for the clicks of what holds it, and for what goes down before them where the focus is to stay. */
export function oneTapOn(own) {
  /** The last of its buttons that a finger or a mouse pressed: which, when and where. */
  let pressed = null;
  /** Whether the press that is down now is a second half: its click is held too, however late it comes. */
  let isHeld = false;
  return (event) => {
    const { type, detail, timeStamp } = event;
    // `detail` counts the presses: none in a key's click. None in a pointer going down either, but no key makes one.
    if (detail === 0 && type !== 'pointerdown') return;
    const on = event.target.closest('button, a');
    const [x, y] = spotOf(event);
    const isSecondHalf = pressed !== null && on !== pressed.on && timeStamp - pressed.at < SAME_TAP_MS && Math.hypot(x - pressed.x, y - pressed.y) < SAME_SPOT_PX;
    if (type === 'pointerdown') isHeld = isSecondHalf;
    if (isHeld || isSecondHalf) {
      event.preventDefault();
      event.stopPropagation();
    } else if (type === 'click') {
      // Only a click is a press on the button. What goes down may yet be a scroll, or be let go beside it.
      pressed = on?.closest(own) ? { on, at: timeStamp, x, y } : null;
    }
    // The click ends a press. The next one may be a screen reader's, which can click with no pointer going down first.
    if (type === 'click') isHeld = false;
  };
}

/** Monitoring's: "Start a new idea", and "Open Plans" with no plan followed yet. */
const intoPlans = /* @__PURE__ */ oneTapOn('[data-hub-monitor-act="newIdea"], [data-hub-open-plans]');
/** What the hub's own section takes of it. */
export const oneTapIntoPlans = { onPointerDownCapture: intoPlans, onMouseDownCapture: intoPlans, onClickCapture: intoPlans };
