# BUG-05: A logout that failed looks like it worked

- **Severity:** Medium. On a shared computer the next person can still use the account
- **Where:** Header, all browsers
- **Found by:** TC-08

## Steps

1. Log in, then disconnect the network.
2. Click **Log out**.
3. Reconnect and reload the page.

**Expected:** a message that logging out failed.

**Actual:** the page showed "Organizer login" as if it had worked. After the reload, the account was open again.

## Fix

`client/src/auth/AuthContext.jsx` and `client/src/components/Layout.jsx`: the browser only forgets the user after the server confirmed it. Otherwise it says "You are still logged in".
