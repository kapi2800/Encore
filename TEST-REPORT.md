# Test report

13 December 2026 · Node.js 22.17.0 · PostgreSQL 17 · macOS

## API integration tests

`npm test` passed all 15 tests in a clean checkout with no failures or skips.

`npm run coverage` reported 98.11% line, 95.10% branch and 85.71% function coverage for the six server modules loaded by the API suite. These figures exclude the frontend, seed script and server entry point.

| Scenario | Result |
| --- | --- |
| Registration, duplicate email and role assignment | Pass |
| Password verification and protected routes | Pass |
| Admin permissions, edits, seat additions and deletion | Pass |
| Duplicate event codes on create and update | Pass |
| Upcoming events and combined search filters | Pass |
| Invalid quantities, insufficient seats and past events | Pass |
| Stored prices, booking ownership and simultaneous cancellations | Pass |
| Two different accounts competing for one seat | Pass |
| Missing events and bookings | Pass |
| Exact remaining quantity followed by a sold-out request | Pass |
| Invalid event details | Pass |
| Reversed date and price ranges | Pass |
| Price change before confirmation | Pass |
| Capacity including reserved seats | Pass |
| Cancellation after the start time | Pass |

## Browser check

A temporary Playwright test ran against the local React app and Express API using an isolated PostgreSQL schema. The Chromium run passed in 16.5 seconds.

- Repeating the seed after one show expired produced nine upcoming events.
- At 375 × 812, searching for Comedy showed one matching event. Changing its price or selling out while the dialog was open blocked confirmation and refreshed the listing.
- Two tickets cost ₹998 and reduced availability from 23 to 21.
- At desktop width the confirmed booking appeared in My bookings. Cancelling it restored availability to 23.
- An admin created an event with 10 seats, added 7, changed the venue and deleted the event.

## Build

A clean local clone installed dependencies with `npm ci --offline` using the npm cache. `npm run build` passed TypeScript and produced the Vite production bundle.
