# How to run

Everything is free and runs on your own computer.

## What you need

1. [Node.js](https://nodejs.org) 22.9 or newer
2. [Docker Desktop](https://www.docker.com/products/docker-desktop/), started, with about 4 GB of memory free

## All tests, the easy way

Double-click **`break-it-first.bat`**. It installs what is missing, starts the app with an empty database, runs every test and opens the report.

The first run downloads about 5 GB (browsers and Docker images). After that, everything takes about 6 minutes.

## All tests, by hand

```bash
npm install
npx playwright install
npm run test:up         # start the app on http://localhost:4100
npx playwright test --project=api --project=chromium --project=firefox --project=webkit
npm run test:down       # stop it and delete the test database
```

## One part at a time

Start the app with `npm run test:up` first.

| Command | What it runs |
| --- | --- |
| `npm run test:api` | API tests |
| `npm run test:e2e` | Browser and accessibility tests in all three browsers |
| `npx playwright test --project=chromium -g TC-26` | One test case |
| `npx playwright test --project=chromium --ui` | Watch the tests step by step |
| `npm run test:visual` | Compare screenshots |
| `npm run test:visual -- --update-snapshots` | Save new screenshots after a wanted design change |
| `npm run test:postman` | The Postman collection |
| `npm run test:load` | 100 buyers for one minute |
| `npm test` | The Jest tests (no Docker needed) |
| `npx playwright show-report` | Open the last report |

## Just the app

Double-click `start.bat`, or see the [main branch](https://github.com/vrajSpatel/E-tickets/blob/main/HOW_TO_RUN.md). This needs MongoDB on your computer.

## Free up the space again

```bash
npm run test:down
docker image rm mcr.microsoft.com/playwright:v1.66.1-noble grafana/k6 mongo:8 break-it-first-server
npx playwright uninstall --all
```

Then delete the `node_modules` folder. It comes back with `npm install`.

## If something goes wrong

- **"Docker is not running"**: start Docker Desktop and wait for the engine.
- **"port is already allocated"**: something else uses 4100. Change it in `tests/docker-compose.yml`, `playwright.config.js` and `tests/postman/collection.json`.
- **WebKit tests time out**: the computer is out of memory. Close other apps, or add `--workers=1`.
