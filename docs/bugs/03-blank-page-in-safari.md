# BUG-03: Every page is blank in Safari over plain HTTP

- **Severity:** High for local and in-house use. Sites served over HTTPS are not affected
- **Where:** The production build served by Express, WebKit only
- **Found by:** every WebKit test. Chromium and Firefox passed

## Steps

1. Run the production build on `http://localhost:4000`.
2. Open it in Safari.

**Expected:** the list of events.

**Actual:** a white page.

## Cause

Helmet's default Content Security Policy contains `upgrade-insecure-requests`, which tells the browser to load scripts over HTTPS. Chrome and Firefox make an exception for `localhost`. Safari doesn't, so it asks for the JavaScript over HTTPS from a server that only speaks HTTP.

## Fix

`server/src/app.js`: that one rule is switched off. All addresses in the app are relative, so an HTTPS site still loads everything over HTTPS.
