# BUG-04: A different password can log in

- **Severity:** Medium. Only affects long passwords with accents, emoji or non-Latin letters
- **Where:** `POST /api/auth/register`
- **Found by:** TC-31

## Steps

1. Sign up with a password of 40 × `é`.
2. Log in with 36 × `é` followed by anything else.

**Expected:** the second password is wrong (401).

**Actual:** 200, logged in.

## Cause

bcrypt ignores everything after 72 **bytes**. The app limited passwords to 72 **characters**, and `é` takes 2 bytes.

## Fix

`server/src/routes/auth.js`: the limit now counts bytes, so a password that bcrypt would cut is refused at sign-up.
