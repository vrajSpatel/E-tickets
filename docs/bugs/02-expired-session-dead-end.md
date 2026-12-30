# BUG-02: An expired session leaves the organizer stuck

- **Severity:** High. During an event, the door scanner stops working and nothing on screen helps
- **Where:** Every organizer page, all browsers
- **Found by:** TC-07

## Steps

1. Log in and open **My events**.
2. Let the session expire (or delete the `token` cookie).
3. Click **Dashboard**.

**Expected:** the login page, then back to the dashboard.

**Actual:** "Please log in to continue" with a "Try again" button that can't work. The menu still shows "Log out", and opening the login page from inside the app sends you back, because the browser still believes you are logged in. Only a full page reload helps.

## Fix

`client/src/api.js` and `client/src/auth/AuthContext.jsx`: a 401 answer now logs the user out in the browser too, which opens the login page and returns to the same page afterwards.
