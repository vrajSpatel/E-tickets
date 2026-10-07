# What's not finished

Known gaps and planned improvements. Kept up to date as the project is built.

## Event time zones

Event times are stored as exact instants (UTC) and shown in each **viewer's** local time zone. That's correct when the organizer, buyers and venue share a time zone, which is the case for local club events. A buyer in another country would see the start time converted to their own clock.

To do:

- Add a `timeZone` field to the Event model (an IANA name like `America/New_York`), defaulting to the organizer's browser zone (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
- Interpret the `datetime-local` input in that zone when saving, and format dates with `toLocaleString(undefined, { timeZone: event.timeZone })`.

## Currency

All prices are in one currency, set by `CURRENCY` in [client/src/utils/format.js](client/src/utils/format.js). Supporting several currencies would mean storing a currency code on each event and using each currency's number of decimal places when converting.

## Pagination

The public event list returns at most 50 upcoming events (`.limit(50)` in [server/src/routes/events.js](server/src/routes/events.js)). A larger catalog needs pagination (e.g. `?page=2`, or "load more" based on the last `startsAt`).
