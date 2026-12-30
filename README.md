# Break It First

A full test suite for my event ticketing app. It buys tickets, checks people in, pulls out the network cable and sends in 100 buyers at once, in three browsers. It found 8 real bugs in an app I thought was finished, and all 8 are fixed.

**[See the latest test report](https://vrajspatel.github.io/E-tickets/)** · **[Run it yourself](HOW_TO_RUN.md)** · **[Bug reports](docs/bugs)**

## In plain words

I built a website that sells event tickets. Buyers get a QR code, and staff scan it at the door.

Before a real event, someone should try to break it. Doing that by hand takes hours and has to be repeated after every change. So I wrote programs that use the website like people do: they click, type, buy, make mistakes and lose their connection. They run on every change, and they tell me what broke before a customer finds out.

The most useful thing they found: when the internet dropped at the door, the screen kept showing the **previous** guest's big green "Valid". The next person would have been waved in without a check.

## What it found

| | Bug | Severity |
| --- | --- | --- |
| [1](docs/bugs/01-old-result-stays-green.md) | A lost connection leaves the last guest's green result on screen | High |
| [2](docs/bugs/02-expired-session-dead-end.md) | An expired login leaves the organizer stuck | High |
| [3](docs/bugs/03-blank-page-in-safari.md) | Every page is blank in Safari when the site runs without HTTPS | High |
| [4](docs/bugs/04-long-password-is-cut.md) | A different password can log in, if the real one is long and has accents | Medium |
| [5](docs/bugs/05-failed-logout-looks-done.md) | A logout that failed looks like it worked | Medium |
| [6](docs/bugs/06-form-offers-sold-tickets.md) | The form keeps offering tickets that are gone | Low |
| [7](docs/bugs/07-low-contrast-check-in-result.md) | The guest's name is hard to read on the green screen | Medium |
| [8](docs/bugs/08-errors-not-read-aloud.md) | Screen readers don't read a field's error | Medium |

Bug 3 only showed up in WebKit, the engine behind Safari. Chrome and Firefox were fine, which is why the suite runs in all three.

## The test pyramid

```mermaid
flowchart TB
  L["Load: 1 script, 100 buyers (k6)"]
  V["Visual: 16 screenshots, desktop and phone"]
  E["End to end and accessibility: 41 tests x 3 browsers (Playwright, axe)"]
  A["API: 38 tests (Playwright) and 12 requests (Postman, Newman)"]
  U["Unit and integration: 8 tests (Jest)"]
  L --- V --- E --- A --- U
```

| Result | |
| --- | --- |
| Automated tests | 185 (177 Playwright, 8 Jest), plus a Postman collection |
| 100 buyers at once | 95% of purchases answered within 29 ms, no errors |
| Tickets sold when 3,000 were on sale | exactly 3,000 |

Every number, with the command that produced it, is in [METRICS.md](METRICS.md).

## How it works

- Docker starts the production build with an empty database, so tests never touch real data.
- Each test creates its own organizer and event. That is why they can run at the same time and in any order.
- **Page objects** in `tests/pages` describe each screen once. If a button is renamed, one line changes.
- There are no fixed waits. Playwright waits until a button can really be clicked.
- GitHub Actions runs every layer on each push and publishes one report, with a step-by-step recording of every failure.

```
tests/
  e2e/       what people do in the browser
  api/       every endpoint, good and bad input
  a11y/      accessibility scan of every page
  visual/    screenshots and their saved baselines
  load/      k6 script
  postman/   collection for Postman and Newman
docs/        test plan, 51 test cases, traceability, bug reports
```

The documents a QA team would ask for: [test plan](docs/test-plan.md), [test cases](docs/test-cases.md) and [traceability](docs/traceability.md).

## The app itself

React, Node.js, Express and MongoDB. Its own documentation, and the day I broke it on Kubernetes on purpose, are on the [main branch](https://github.com/vrajSpatel/E-tickets/tree/main). This branch only changes the app where a test found a bug, plus one setting so the server also serves the website in test mode.

## What I would test next

- The camera scanner, by feeding the browser a video of a QR code
- Real payments, once they replace the mock
- A slow phone connection
- Check-in while the database restarts
