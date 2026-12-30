# Metrics

## Break It First

Measured on 2026-12-30 on a Windows 11 laptop (16 threads, 16 GB of memory, 7.7 GB of it for Docker) that was also running other projects.

| What | Command | Result |
| --- | --- | --- |
| API tests | `npm run test:api` | 38 passed in 9 s |
| Browser and accessibility tests, Chromium | `npx playwright test --project=chromium` | 41 passed in 33 s |
| The same in Firefox | `npx playwright test --project=firefox` | 41 passed in 1.2 min |
| The same in WebKit | `npx playwright test --project=webkit` | 41 passed in 1.2 min |
| Screenshots, 8 pages in 2 sizes | `npm run test:visual` | 16 passed in 9 s |
| Jest tests | `npm test` | 8 passed in 25 s |
| Postman collection | `npm run test:postman` | 12 requests, 16 checks, 0 failed |
| **All Playwright tests** | `npx playwright test --list` | **177** |
| Test cases written down | `docs/test-cases.md` | 51 |
| Bugs found and fixed | `docs/bugs` | 8, of which 2 are accessibility bugs (axe found 1 of them) |

### Load test

`npm run test:load`: up to 100 buyers for one minute, 3,000 tickets on sale.

| Measure | Result | Limit |
| --- | --- | --- |
| Purchase, p95 | 29 ms | 500 ms |
| Event page, p95 | 19 ms | 300 ms |
| Purchases that failed | 0 of 3,496 ("sold out" is a correct answer) | 1% |
| Requests per second | 114 | |
| Tickets sold | 3,000 of 3,000 | never more |

## Chaos Day (the `main` branch)

All measured on the evening of 2026-12-29 (Halifax time) on one Windows 11 laptop (16 threads, 16 GB of memory, 7.7 GB of it for Docker) that was also running other projects. Traffic is 30 buyers per second unless noted, and each buyer sends two requests: open the event page, then buy.

- **Success rate**: purchases answered with "bought" or "sold out", measured by k6 from the buyer's side.
- **Oversold**: tickets in the database beyond the event's capacity, counted in MongoDB after each run. Every event has fewer tickets than the buyers want, so each one sells out during the test.

### Final results

| Experiment | Command | Purchases | Success rate | p95 | Requests/s | Recovery | Oversold |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Kill an API pod every 30 s, 10 min, 19 pods | `node chaos/1-kill-api-pods.mjs` | 17,985 | 100% | 145 ms | 59.9 | replacement ready in 4.3 s on average, 6.7 s at worst | 0 |
| 2. Delete the MongoDB pod | `node chaos/2-kill-mongodb.mjs` | 2,676 | 100% | 2,175 ms | 59.0 | database back in 7.9 s | 0 |
| 3. Drain a worker node with 4 API pods | `node chaos/3-drain-node.mjs` | 2,700 | 100% | 44 ms | 59.8 | all pods ready again in 8.2 s | 0 |
| 4. Release a missing image, then `git revert` | `node chaos/4-bad-release.mjs` | 4,501 | 100% | 31 ms | 59.9 | rolled back 33.7 s after the revert was pushed | 0 |
| 5. Six times the traffic (15 to 90 buyers/s) | `node chaos/5-traffic-spike.mjs` | 11,811 | 100% | 291 ms | 156.8 average | 3 to 8 pods, the first new one ready 18.9 s after the spike and all of them after 35 s | 0 |
| **All five** | | **39,673** | **100%** | | | | **0** of 57,960 tickets |

In experiment 1, k6 used up to 216 buyers at once. The slowest 1% of purchases took 3 seconds or more, mostly in the first two minutes, while other software was being installed on the same laptop.

### Before the fixes

| Experiment | Command | Purchases | Failed | p95 | Slowest | Paid tickets that didn't exist | Oversold |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. One pod killed, 1 min | `node chaos/1-kill-api-pods.mjs 1` | 1,801 | 0 | 689 ms | 1.2 s | 0 | 0 |
| 2. Delete MongoDB, first run | `node chaos/2-kill-mongodb.mjs` | 2,553 | 2 | 2,870 ms | 9.7 s | **4** | 0 |
| 2. After fixing the order of writes | `node chaos/2-kill-mongodb.mjs` | 2,523 | 0 | 13,443 ms | 27.0 s | 0 | 0 |
| 2. After shortening the connect timeout | `node chaos/2-kill-mongodb.mjs` | 2,676 | 0 | 2,175 ms | 9.0 s | 0 | 0 |

### Tests

| What | Command | Result |
| --- | --- | --- |
| 20 buyers race for the last 5 tickets | `npm test -w server` | 5 bought, 15 told it's sold out |
| All tests | `npm test -w server` | 8 passed |
