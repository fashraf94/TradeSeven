// api/_utils/directionPlans/money.js
//
// WHAT A RUN ASKS THE MONTH FOR (plans from a direction, session 1; rulings answer 1 and section 4). These are the
// amounts the run asks the ledger about. The ledger answers with its own arithmetic (playerSpend/ledger.js planRoom,
// reached through sharedResearch/store.js readFormRoom); nothing here prices a call or reads a limit.
//
//   a form     room for one largest step of its second pass AS RESERVED (the `fill` step's reservation, from
//              formSpend.js formReservationOf: the ledger prices its two attempts and its search), plus 12 cents for its
//              other steps
//   a start    room for one form, plus the dearest first look measured over the saved records
//
// The two allowances are named here, in whole cents, and measured (docs/audits/20261223_DIRECTION_PLANS_SESSION1_BUILD.md):
//   12 cents   set by the founder above the dearest second pass measured beside its dearest step, each search at its
//              set-aside. Over the 400 saved forms that reached a second pass, the rest of a second pass beyond its
//              dearest step cost at most 11 cents.
//   10 cents   the dearest first look (the read and the first pass) over the 759 saved forms, each search at its
//              set-aside, was 9.45 cents: rounded up to a cent.
// Pure: no clock, no store, no network.

import { formReservationOf } from '../sharedResearch/formSpend.js';

/** The second pass's dearest step as reserved: `fill` (it searches; `retry` does not). playerSpend/room.test.js holds it the dearest. */
export const RUN_FORM_STEP_KIND = 'fill';
/** A form's other steps, beside that one (answer 1), in cents. */
export const RUN_FORM_OTHER_STEPS_CENTS = 12;
/** The dearest first look measured, rounded up to a cent (section 4), in cents. */
export const RUN_FIRST_LOOK_CENTS = 10;

const usdOfCents = (cents) => cents / 100;
const formStepOf = () => {
  const { model, searches } = formReservationOf(RUN_FORM_STEP_KIND);
  return { model, searches };
};

/** Room for `n` forms: each one step as reserved and its other steps' allowance. */
export const runFormsAskOf = (n) => ({ ...formStepOf(), times: n, plusUsd: usdOfCents(RUN_FORM_OTHER_STEPS_CENTS) });
/** Room for a start: one form and the first look. */
export const runStartAskOf = () => ({ ...formStepOf(), times: 1, plusUsd: usdOfCents(RUN_FORM_OTHER_STEPS_CENTS + RUN_FIRST_LOOK_CENTS) });
