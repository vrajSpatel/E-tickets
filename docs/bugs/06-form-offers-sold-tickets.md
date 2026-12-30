# BUG-06: The form keeps offering tickets that are gone

- **Severity:** Low
- **Where:** Event page, all browsers
- **Found by:** TC-14

## Steps

1. Open an event with 3 tickets left.
2. Someone else buys 2.
3. Try to buy 3.

**Expected:** "Only 1 ticket left", and the form offers 1.

**Actual:** "Only 1 tickets left", and the form still offers 3. If the event sold out completely, the form stayed open and every try failed.

## Fix

`client/src/pages/EventPage.jsx` and `BuyForm.jsx`: after a "not enough tickets" answer the event is loaded again without losing what was typed. `server/src/utils/format.js` counts "1 ticket" correctly.
