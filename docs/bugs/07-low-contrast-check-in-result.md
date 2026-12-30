# BUG-07: The name on a valid ticket is hard to read

- **Severity:** Medium (accessibility, WCAG 1.4.3). It has to be read quickly, often outdoors
- **Where:** Check-in result, all browsers
- **Found by:** TC-47, axe rule `color-contrast` (serious)

## Steps

1. Check in a valid ticket.
2. Run an axe scan.

**Expected:** a contrast of at least 4.5:1 for normal text.

**Actual:** the holder's name, white on green, is below that.

## Fix

`client/src/components/CheckInResult.jsx`: a darker green.
