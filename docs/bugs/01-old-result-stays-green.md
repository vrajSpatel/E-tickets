# BUG-01: A lost connection leaves the last person's green result on screen

- **Severity:** High. Someone without a checked ticket can be let in
- **Where:** Check-in page, all browsers
- **Found by:** TC-29

## Steps

1. Open the check-in page of an event and check in a valid ticket. The screen turns green.
2. Disconnect the network.
3. Check in the next ticket.

**Expected:** an error, and no result.

**Actual:** a small error at the top, with the big green "Valid — checked in" of the *previous* ticket still below it. The typed code was cleared too, so it had to be typed again.

## Fix

`client/src/pages/organizer/CheckInPage.jsx`: the old result is removed as soon as a new check starts, and the code is only cleared after an answer.
