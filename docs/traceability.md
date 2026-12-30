# Traceability

Which test covers which feature, and which bug it found. BUG-03 (blank pages in Safari) was found by every test at once, in WebKit.

| Feature | Case | Automated in | Bug |
| --- | --- | --- | --- |
| Accounts | TC-01 Sign up | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-02 Password too short | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-03 Email already used | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-04 Log in and out | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-05 Wrong password | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-06 Return after login | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) |  |
| Accounts | TC-07 Expired session | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) | [BUG-02](bugs/02-expired-session-dead-end.md) |
| Accounts | TC-08 Logout fails | [e2e/auth.spec.js](../tests/e2e/auth.spec.js) | [BUG-05](bugs/05-failed-logout-looks-done.md) |
| Accounts | TC-30 Sign-up errors | [api/auth.spec.js](../tests/api/auth.spec.js) |  |
| Accounts | TC-31 Password over 72 bytes | [api/auth.spec.js](../tests/api/auth.spec.js) | [BUG-04](bugs/04-long-password-is-cut.md) |
| Accounts | TC-32 Login cookie | [api/auth.spec.js](../tests/api/auth.spec.js) |  |
| Accounts | TC-33 No hint which emails exist | [api/auth.spec.js](../tests/api/auth.spec.js) |  |
| Accounts | TC-34 Password guessing | [api/auth.spec.js](../tests/api/auth.spec.js) |  |
| Accounts | TC-35 Logout ends the session | [api/auth.spec.js](../tests/api/auth.spec.js) |  |
| Buying | TC-09 List of events | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-10 Total and limit | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-11 Buy 2 tickets | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-12 Only 2 left | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-13 Sold out | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-14 Sold while the form is open | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) | [BUG-06](bugs/06-form-offers-sold-tickets.md) |
| Buying | TC-15 Event started | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-16 Secret link | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-17 Network failure on the home page | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-18 Network failure while buying | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-19 Wrong address | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-20 Keyboard only | [e2e/buying.spec.js](../tests/e2e/buying.spec.js) |  |
| Buying | TC-42 Bad order data | [api/orders.spec.js](../tests/api/orders.spec.js) |  |
| Buying | TC-43 Draft event | [api/orders.spec.js](../tests/api/orders.spec.js) |  |
| Buying | TC-44 Race for the last tickets | [api/orders.spec.js](../tests/api/orders.spec.js) |  |
| Organizing | TC-21 Create and publish | [e2e/organizer.spec.js](../tests/e2e/organizer.spec.js) |  |
| Organizing | TC-22 Edit | [e2e/organizer.spec.js](../tests/e2e/organizer.spec.js) |  |
| Organizing | TC-23 Capacity below sales | [e2e/organizer.spec.js](../tests/e2e/organizer.spec.js) |  |
| Organizing | TC-24 Dashboard | [e2e/organizer.spec.js](../tests/e2e/organizer.spec.js) |  |
| Organizing | TC-25 Unpublish | [e2e/organizer.spec.js](../tests/e2e/organizer.spec.js) |  |
| Organizing | TC-36 No login | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-37 Someone else's event | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-38 Bad event data | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-39 Long list | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-40 More capacity | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-41 Broken requests | [api/events.spec.js](../tests/api/events.spec.js) |  |
| Organizing | TC-46 Attendee list | [api/orders.spec.js](../tests/api/orders.spec.js) |  |
| Check-in | TC-26 Ticket works once | [e2e/checkin.spec.js](../tests/e2e/checkin.spec.js) |  |
| Check-in | TC-27 Changed code | [e2e/checkin.spec.js](../tests/e2e/checkin.spec.js) |  |
| Check-in | TC-28 Other event | [e2e/checkin.spec.js](../tests/e2e/checkin.spec.js) |  |
| Check-in | TC-29 Lost connection | [e2e/checkin.spec.js](../tests/e2e/checkin.spec.js) | [BUG-01](bugs/01-old-result-stays-green.md) |
| Check-in | TC-45 Two scanners | [api/orders.spec.js](../tests/api/orders.spec.js) |  |
| All pages | TC-47 Accessibility scan | [a11y/pages.spec.js](../tests/a11y/pages.spec.js) | [BUG-07](bugs/07-low-contrast-check-in-result.md) |
| All pages | TC-48 Hints and errors read aloud | [a11y/pages.spec.js](../tests/a11y/pages.spec.js) | [BUG-08](bugs/08-errors-not-read-aloud.md) |
| All pages | TC-49 Screenshots | [visual/pages.spec.js](../tests/visual/pages.spec.js) |  |
| All pages | TC-50 Load | [load/checkout.js](../tests/load/checkout.js) |  |
| All pages | TC-51 Postman collection | [postman/collection.json](../tests/postman/collection.json) |  |
