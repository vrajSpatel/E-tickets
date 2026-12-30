# Test plan

## Goal

Find the bugs that would hurt on the night of an event: overselling, a ticket that works twice, someone let in by mistake, or a page a customer can't use.

## Scope

| In | Out, and why |
| --- | --- |
| Sign-up, login, logout, expired sessions | Real payments: the payment step is still a mock |
| Browsing events and buying tickets | Email delivery: it uses an outside test inbox |
| QR tickets and check-in by typed code | Scanning with a real camera: test browsers have none |
| Creating, editing and publishing events | Kubernetes and failure recovery: covered by Chaos Day on the `main` branch |
| Dashboard and attendee search | Event search and filters: the app has none |

## Levels

| Level | Tool | What it proves |
| --- | --- | --- |
| Unit and integration | Jest | Rules inside the server, such as giving tickets back after a failed purchase |
| API | Playwright `request`, Postman with Newman | Every endpoint: normal use, bad input, no login, someone else's data |
| End to end | Playwright in Chromium, Firefox and WebKit | What a person does, in a real browser |
| Accessibility | axe-core | Every page can be used with a screen reader and has enough contrast |
| Visual | Playwright screenshots | No page changes its look by accident, on desktop or phone |
| Load | k6 | It stays fast and never oversells with 100 buyers at once |

## Environment

The production build and an empty MongoDB, both in Docker. Nothing is shared between runs. Tests create their own organizers and events, so they can run in any order and at the same time.

## Start and finish

- **Start:** the app builds and `/readyz` answers.
- **Finish:** every test passes in all three browsers, no serious or critical accessibility issue, checkout p95 under 500 ms, zero oversold tickets, and every bug found has a report, a fix and a test.

## Risks

| Risk | What I do about it |
| --- | --- |
| Tests that sometimes fail for no reason | No fixed waits. Every test has its own data and its own IP address |
| Screenshots differ between computers | They are always taken in the same Docker image |
| Rate limits block the tests | Every test sends its own address, so the limits stay on and are tested too (TC-34) |
| Load results differ between computers | The limits are generous. The numbers in METRICS.md name the machine |

## Schedule

Day 1: plan, API and end-to-end tests. Day 2: accessibility, visual and load tests, CI, bug reports and fixes.
