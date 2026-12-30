# Test cases

Priority: **1** blocks a release, **2** should be fixed before one, **3** can wait. TC numbers appear in the test names, so `npx playwright test -g TC-26` runs one case.

## Accounts

| ID | Case | Steps | Expected | Priority |
| --- | --- | --- | --- | --- |
| TC-01 | Sign up | Fill in the form with a new email | My events opens, empty | 1 |
| TC-02 | Password too short | Sign up with 7 characters | The form is not sent | 2 |
| TC-03 | Email already used | Sign up with an existing email | "An account with this email already exists" | 2 |
| TC-04 | Log in and out | Log in, log out, open /organizer | The login page | 1 |
| TC-05 | Wrong password | Log in with a wrong password | An error, and the email stays filled in | 2 |
| TC-06 | Return after login | Open a protected page, then log in | The page that was asked for | 3 |
| TC-07 | Expired session | Delete the cookie, click Dashboard, log in | Login page, then the dashboard | 1 |
| TC-08 | Logout fails | Log out without a network | An error, still logged in | 2 |
| TC-30 | Sign-up errors | Send an empty name, bad email, short password | 400 with a message for each field | 2 |
| TC-31 | Password over 72 bytes | Sign up with 40 × é | 400 | 2 |
| TC-32 | Login cookie | Log in, read the headers | HttpOnly and SameSite, no password hash in the answer | 1 |
| TC-33 | No hint which emails exist | Wrong password, then unknown email | The same 401 | 2 |
| TC-34 | Password guessing | 11 wrong logins | The 11th gets 429 with a waiting time | 1 |
| TC-35 | Logout ends the session | Log out, ask who is logged in | Nobody | 1 |

## Buying

| ID | Case | Steps | Expected | Priority |
| --- | --- | --- | --- | --- |
| TC-09 | List of events | Open the home page | Published events, soonest first, no drafts | 1 |
| TC-10 | Total and limit | Choose 3 tickets at $19.99 | $59.97, and 5 is the most you can choose | 2 |
| TC-11 | Buy 2 tickets | Fill in the form and confirm | Confirmation with 2 QR codes | 1 |
| TC-12 | Only 2 left | Open the event | "2 left", and 2 is the most you can choose | 2 |
| TC-13 | Sold out | Open a sold-out event | A message, no form | 1 |
| TC-14 | Sold while the form is open | Someone buys 2 of 3, then try to buy 3 | "Only 1 ticket left", and the form offers 1 | 2 |
| TC-15 | Event started | Open an event that has started | Sales are closed | 2 |
| TC-16 | Secret link | Open an order with a wrong token | "Order not found" | 1 |
| TC-17 | Network failure on the home page | Load without a network, then Try again | An error, then the events | 2 |
| TC-18 | Network failure while buying | Confirm without a network | An error, and the form keeps its values | 2 |
| TC-19 | Wrong address | Open unknown pages | "Page not found" or "Event not found" | 3 |
| TC-20 | Keyboard only | Buy a ticket without a mouse | Confirmation | 2 |
| TC-42 | Bad order data | Send 0, 6 or "2" tickets, no name, a bad email, a query as id | 400 naming the field | 1 |
| TC-43 | Draft event | Buy a ticket for a draft | 404 | 1 |
| TC-44 | Race for the last tickets | 20 buyers at once for 5 tickets | 5 bought, 15 told it's sold out | 1 |

## Organizing

| ID | Case | Steps | Expected | Priority |
| --- | --- | --- | --- | --- |
| TC-21 | Create and publish | Create an event, publish it | A draft first, then on the public site | 1 |
| TC-22 | Edit | Change venue and price | The public page shows it | 2 |
| TC-23 | Capacity below sales | Sell 4, set the capacity to 3 | Refused with a reason | 1 |
| TC-24 | Dashboard | Sell tickets, search an attendee | Right totals, and only the match is listed | 2 |
| TC-25 | Unpublish | Unpublish an event | Buyers get "Event not found" | 2 |
| TC-36 | No login | Call all 8 organizer endpoints | 401 | 1 |
| TC-37 | Someone else's event | Read, edit and check in as another organizer | 404 every time | 1 |
| TC-38 | Bad event data | 10 invalid values | 400 naming the field | 2 |
| TC-39 | Long list | Publish 51 events | 50 are returned, no drafts | 3 |
| TC-40 | More capacity | Raise it from 5 to 8 after selling 2 | 6 tickets available | 1 |
| TC-41 | Broken requests | Broken JSON, wrong ids, unknown address | 400 or 404, never 500 | 2 |
| TC-46 | Attendee list | Read it | No secret order links | 1 |

## Check-in

| ID | Case | Steps | Expected | Priority |
| --- | --- | --- | --- | --- |
| TC-26 | Ticket works once | Check in the same code twice | Valid, then "Already used" | 1 |
| TC-27 | Changed code | Change one character | Invalid | 1 |
| TC-28 | Other event | Use a ticket for another event | Invalid | 1 |
| TC-29 | Lost connection | Check in a valid ticket, lose the network, check in the next | An error, and no green result | 1 |
| TC-45 | Two scanners | Scan one ticket twice at the same moment | One valid, one used | 1 |

## All pages

| ID | Case | Steps | Expected | Priority |
| --- | --- | --- | --- | --- |
| TC-47 | Accessibility scan | axe on 10 pages and 3 check-in results | No serious or critical issue | 2 |
| TC-48 | Hints and errors read aloud | Read the description of a field | The hint or the error | 2 |
| TC-49 | Screenshots | 8 pages, desktop and phone | Same as the saved picture | 3 |
| TC-50 | Load | Up to 100 buyers for one minute | p95 under 500 ms, under 1% errors, nothing oversold | 1 |
| TC-51 | Postman collection | 12 requests from sign-up to check-in | All answers as expected | 2 |
