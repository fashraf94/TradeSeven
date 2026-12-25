// api/_utils/invitedPlayers/noticeContact.js
//
// Beta task 2.4 (the go of 18 Dec 2026, "The notice's contact"): THE ONE PLACE the notice's contact is written, the
// address a player writes to, to ask for a copy of their work or to have it deleted (the notice's third paragraph since
// version 2, 24 Dec 2026). No contact was given with the go, so it is still the
// placeholder, and while it is, the notice is not shown and cannot be accepted (notice.js noticeReady): no invited
// player can start a form. Filling it in is the FIRST go-live step; the test row in notice.test.js that holds the
// placeholder is changed in the same commit.

/** The placeholder, as the approved words hold it (ruling R6). */
export const NOTICE_CONTACT_PLACEHOLDER = "[the founder's contact]";

/** The contact the notice names. STILL THE PLACEHOLDER. */
export const NOTICE_CONTACT = NOTICE_CONTACT_PLACEHOLDER;
